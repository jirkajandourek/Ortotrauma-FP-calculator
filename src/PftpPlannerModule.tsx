import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Moon, RotateCcw, Sun } from 'lucide-react';
import { ClinicalInputPanel } from './components/ClinicalInputPanel';
import { DecisionOutputPanel } from './components/DecisionOutputPanel';
import { DecisionTreeView } from './components/DecisionTreeView';
import { EvidenceView } from './components/EvidenceView';
import { ProceduresView } from './components/ProceduresView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ReportView } from './components/ReportView';
import { AppView, TopBar } from './components/TopBar';
import { CLINICAL_PRESETS, DEFAULT_PATIENT_CASE } from './data/presets';
import { evaluateClinicalCase } from './engine/clinicalEngine';
import { PatientCase } from './models/clinical';

export type ThemeMode = 'dark' | 'light';

export interface PftpPlannerModuleProps {
  /** Při vložení do Ortotrauma app nastavit na true: skryje vnější TopBar/patičku a použije vnořenou navigaci modulu. */
  embedded?: boolean;
  /** Výchozí záložka po otevření modulu ('assessment' nebo 'decision_tree'). */
  initialView?: AppView;
  /** Volitelné řízení motivu z nadřazené Ortotrauma app. */
  externalTheme?: ThemeMode;
  /** Volitelné tlačítko návratu do seznamu algoritmů v Ortotrauma app. */
  onBackToAlgorithms?: () => void;
  /** Endpoint pro volitelné AI vysvětlení (null = bez serverového volání). */
  aiEndpointUrl?: string | null;
}

function cloneCase(source: PatientCase): PatientCase {
  return JSON.parse(JSON.stringify(source)) as PatientCase;
}

const VIEW_CONTEXT_COPY: Record<AppView, { title: string; subtitle: string }> = {
  assessment: {
    title: 'Plánovač léčby femoropatelární dysplazie a patelární instability',
    subtitle:
      'Zadání klinických a zobrazovacích parametrů vlevo · Průběžné deterministické vyhodnocení vpravo',
  },
  decision_tree: {
    title: 'Rychlý evidence-based rozhodovací strom',
    subtitle:
      'Krokový průchod pouze prioritními parametry s dynamickým větvením a okamžitým EBM doporučením',
  },
  procedures: {
    title: 'Katalog operačních technik a indikační kritéria',
    subtitle:
      'Přehled 16 operačních výkonů s anatomickými cíli, kontraindikacemi a operačními plány',
  },
  evidence: {
    title: 'Databáze pravidel, literární prahy a knihovna studií',
    subtitle:
      'Oddělení diagnostické, prognostické a terapeutické evidence s přímými odkazy DOI / PubMed',
  },
  report: {
    title: 'Strukturovaný ambulantní report a export',
    subtitle:
      '9sekční klinický souhrn, rozbalovací zdůvodnění „Proč?“ a „Evidence“, kopírování do NIS a anonymizované PDF',
  },
};

const MODULE_TABS: { id: AppView; label: string }[] = [
  { id: 'assessment', label: 'Klinické posouzení' },
  { id: 'decision_tree', label: 'Rozhodovací strom' },
  { id: 'procedures', label: 'Operační techniky' },
  { id: 'evidence', label: 'Evidence a pravidla' },
  { id: 'report', label: 'Ambulantní report' },
];

type ThemeWindow = Window & {
  __pftpGetTheme?: () => ThemeMode;
  __pftpSetTheme?: (mode: ThemeMode) => void;
};

export const PftpPlannerModule: React.FC<PftpPlannerModuleProps> = ({
  embedded = false,
  initialView = 'assessment',
  externalTheme,
  onBackToAlgorithms,
  aiEndpointUrl = '/api/explain',
}) => {
  const [internalTheme, setInternalTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const w = window as ThemeWindow;
    return w.__pftpGetTheme?.() === 'light' ? 'light' : 'dark';
  });

  const activeTheme = externalTheme ?? internalTheme;

  const [activeView, setActiveView] = useState<AppView>(initialView);
  const [patientCase, setPatientCase] = useState<PatientCase>(() =>
    cloneCase(DEFAULT_PATIENT_CASE)
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>('first_uncomplicated');
  const [inspectedProcedureId, setInspectedProcedureId] = useState<string | null>(null);

  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (externalTheme !== undefined) return;
    const w = window as ThemeWindow;
    if (w.__pftpSetTheme) {
      w.__pftpSetTheme(internalTheme);
    } else {
      document.documentElement.classList.toggle('dark', internalTheme === 'dark');
    }
  }, [internalTheme, externalTheme]);

  const decision = useMemo(() => evaluateClinicalCase(patientCase), [patientCase]);

  const handleCaseChange = (updated: PatientCase) => {
    setPatientCase(updated);
    setSelectedPresetId('custom');
    if (aiExplanation || aiError) {
      setAiExplanation(null);
      setAiError(null);
    }
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = CLINICAL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPatientCase(cloneCase(preset.patientCase));
    setSelectedPresetId(preset.id);
    setAiExplanation(null);
    setAiError(null);
  };

  const handleResetCase = () => {
    setPatientCase(cloneCase(DEFAULT_PATIENT_CASE));
    setSelectedPresetId('first_uncomplicated');
    setAiExplanation(null);
    setAiError(null);
    setActiveView(initialView);
  };

  const handleInspectProcedure = (procedureId: string) => {
    setInspectedProcedureId(procedureId);
    setActiveView('procedures');
  };

  const handleRequestAiExplanation = async () => {
    if (!aiEndpointUrl) {
      setAiError(
        'Vysvětlení pomocí AI není v tomto nasazení aktivní. Deterministický výsledek PFTP pracuje plně samostatně.'
      );
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch(aiEndpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientCase, decision }),
      });
      const data = (await response.json()) as {
        explanation?: string;
        error?: string;
      };
      if (!response.ok || !data.explanation) {
        setAiError(
          data.error ??
            'Nepodařilo se načíst AI vysvětlení. Deterministický výsledek PFTP zůstává plně funkční.'
        );
        setAiExplanation(null);
      } else {
        setAiExplanation(data.explanation);
      }
    } catch {
      setAiError(
        'Server pro AI vysvětlení není dostupný. Deterministický klinický engine PFTP funguje i nadále bez omezení.'
      );
      setAiExplanation(null);
    } finally {
      setAiLoading(false);
    }
  };

  const viewContext = VIEW_CONTEXT_COPY[activeView];

  return (
    <div
      className={
        embedded
          ? 'w-full text-[var(--ot-text-primary)] space-y-4'
          : 'min-h-screen flex flex-col bg-[var(--ot-bg-canvas)] text-[var(--ot-text-primary)]'
      }
    >
      {!embedded && (
        <TopBar
          activeView={activeView}
          onSelectView={setActiveView}
          onResetCase={handleResetCase}
        />
      )}

      <div
        className={
          embedded
            ? 'w-full space-y-4'
            : 'flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 space-y-4'
        }
      >
        {embedded && (
          <div className="no-print ot-card px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {onBackToAlgorithms && (
                <button
                  type="button"
                  onClick={onBackToAlgorithms}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium ot-stepper-btn rounded-[var(--ot-radius-control)] mr-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Zpět na algoritmy</span>
                </button>
              )}
              {MODULE_TABS.map((tab) => {
                const isActive = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveView(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-[var(--ot-radius-control)] transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[var(--ot-accent-blue-soft)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)]'
                        : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] hover:bg-[var(--ot-surface-subtle)] border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleResetCase}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--ot-accent-blue-btn)] hover:bg-[var(--ot-accent-blue-hover)] rounded-[var(--ot-radius-control)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nový případ</span>
            </button>
          </div>
        )}

        {/* Kontextová lišta modulu, výběr klinického scénáře a přepínač motivu */}
        <div className="no-print ot-card px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-wider text-[var(--ot-accent-teal-dark)] font-medium">
              <span>ORTOTRAUMA LAB</span>
              <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--ot-text-muted)]">
                PFTP Engine v{decision.rulesDatabaseVersion}
              </span>
            </div>
            <h1 className="font-display text-sm sm:text-base font-bold text-[var(--ot-text-primary)] mt-0.5">
              {viewContext.title}
            </h1>
            <p className="text-xs text-[var(--ot-text-muted)]">{viewContext.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {activeView === 'assessment' && (
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="preset-select"
                  className="text-xs font-medium text-[var(--ot-text-secondary)] whitespace-nowrap"
                >
                  Klinický scénář:
                </label>
                <select
                  id="preset-select"
                  value={selectedPresetId}
                  onChange={(e) => handleApplyPreset(e.target.value)}
                  className="h-8 px-2.5 ot-input text-xs font-medium max-w-full sm:max-w-xs cursor-pointer"
                >
                  {selectedPresetId === 'custom' && (
                    <option value="custom">Vlastní zadání pacienta</option>
                  )}
                  {CLINICAL_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.titleCs}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {externalTheme === undefined && (
              <div
                role="group"
                aria-label="Přepínač barevného motivu"
                className="flex items-center gap-1 ot-well p-0.5 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setInternalTheme('light')}
                  aria-pressed={activeTheme === 'light'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTheme === 'light'
                      ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                      : 'text-[var(--ot-text-muted)] hover:text-[var(--ot-text-primary)] border border-transparent'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Světlý</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInternalTheme('dark')}
                  aria-pressed={activeTheme === 'dark'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTheme === 'dark'
                      ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                      : 'text-[var(--ot-text-muted)] hover:text-[var(--ot-text-primary)] border border-transparent'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Tmavý</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {activeView === 'assessment' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-6">
              <ClinicalInputPanel
                patientCase={patientCase}
                isSurgicalPlanning={
                  decision.strategy !== 'conservative_primary' &&
                  decision.strategy !== 'urgent_acute_evaluation'
                }
                onChange={handleCaseChange}
              />
            </div>

            <div className="lg:col-span-6 lg:sticky lg:top-18">
              <DecisionOutputPanel
                decision={decision}
                onInspectProcedure={handleInspectProcedure}
                onOpenReport={() => setActiveView('report')}
                aiExplanation={aiExplanation}
                aiLoading={aiLoading}
                aiError={aiError}
                onRequestAiExplanation={handleRequestAiExplanation}
              />
            </div>
          </div>
        )}

        {activeView === 'decision_tree' && (
          <DecisionTreeView
            patientCase={patientCase}
            decision={decision}
            onChangePatientCase={handleCaseChange}
            onNavigateView={setActiveView}
          />
        )}

        {activeView === 'procedures' && (
          <ProceduresView
            decision={decision}
            initialSelectedProcedureId={inspectedProcedureId}
          />
        )}

        {activeView === 'evidence' && <EvidenceView decision={decision} />}

        {activeView === 'report' && (
          <ReportView
            patientCase={patientCase}
            decision={decision}
            aiExplanation={aiExplanation}
          />
        )}
      </div>

      {!embedded && (
        <>
          <footer className="no-print border-t border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] mt-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--ot-text-muted)]">
              <span className="font-medium text-[var(--ot-text-primary)]">
                Ortotrauma LAB · Patellofemoral Treatment Planner (PFTP) · Odborně nevalidovaný podpůrný nástroj
              </span>
              <span>
                Automatické unit a integrační testy neprokazují klinickou validitu ani bezpečnost v praxi · Nenahrazuje úsudek lékaře
              </span>
            </div>
          </footer>
          <OfflineIndicator />
        </>
      )}
    </div>
  );
};

export default PftpPlannerModule;
