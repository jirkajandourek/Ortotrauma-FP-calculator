import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  GitBranch,
  Info,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import {
  buildDecisionTreePlan,
  createCleanDecisionTreeCase,
  DecisionTreeNodeId,
} from '../engine/decisionTreeSteps';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';
import {
  ActivityLevel,
  ApprehensionResult,
  ClinicalDecisionResult,
  ClinicalTestTriState,
  ContralateralStatus,
  DejourType,
  DejourV3Grade,
  DislocationPattern,
  DominantSymptom,
  ImagingModality,
  JSignSeverity,
  OsteochondralFinding,
  PassiveTiltCorrectability,
  PatientCase,
  PhysealStatus,
  PreviousStabilizationSurgery,
  RecommendationStrength,
  RehabStatus,
  TreatmentStrategy,
} from '../models/clinical';
import { AppView } from './TopBar';

interface DecisionTreeViewProps {
  patientCase: PatientCase;
  decision: ClinicalDecisionResult;
  onChangePatientCase: (updated: PatientCase) => void;
  onNavigateView: (view: AppView) => void;
}

function cloneCase(source: PatientCase): PatientCase {
  return JSON.parse(JSON.stringify(source)) as PatientCase;
}

function strategyColors(strategy: TreatmentStrategy) {
  switch (strategy) {
    case 'urgent_acute_evaluation':
    case 'surgical_urgent_osteochondral':
      return {
        box: 'bg-red-50/85 dark:bg-red-950/35 border-red-300 dark:border-red-800/75',
        accent: 'text-red-700 dark:text-red-300',
        Icon: ShieldAlert,
      };
    case 'surgical_indicated':
      return {
        box: 'bg-[var(--ot-accent-blue-soft)] border-[var(--ot-accent-blue-border)]',
        accent: 'text-[var(--ot-accent-blue)]',
        Icon: Stethoscope,
      };
    case 'surgical_consider_high_risk':
      return {
        box: 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/65',
        accent: 'text-amber-800 dark:text-amber-300',
        Icon: AlertTriangle,
      };
    case 'conservative_primary':
      return {
        box: 'bg-[var(--ot-accent-teal-soft)] border-[var(--ot-accent-teal-border)]',
        accent: 'text-[var(--ot-accent-teal-dark)]',
        Icon: CheckCircle2,
      };
  }
}

function strengthLabel(strength: RecommendationStrength): { label: string; cls: string } {
  switch (strength) {
    case 'primary':
      return { label: 'Základní výkon', cls: 'text-[var(--ot-accent-blue)]' };
    case 'adjunctive':
      return { label: 'Přídatná korekce', cls: 'text-[var(--ot-accent-teal-dark)]' };
    case 'conditional':
      return { label: 'Zvážit individuálně', cls: 'text-amber-700 dark:text-amber-300' };
    case 'contraindicated':
      return { label: 'Kontraindikováno', cls: 'text-red-700 dark:text-red-400' };
  }
}

function TreeChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-[var(--ot-text-secondary)]">{label}</div>
      <div className="flex flex-wrap gap-1.5 ot-well p-1.5">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={active}
              className={`flex-1 min-w-fit max-w-full px-3 py-2 text-left text-xs rounded-[var(--ot-radius-control)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
                active
                  ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] font-semibold shadow-2xs'
                  : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] hover:bg-[var(--ot-surface-subtle)] border border-transparent'
              }`}
            >
              <div className="whitespace-nowrap">{opt.label}</div>
              {opt.hint && (
                <div className="text-[11px] font-normal text-[var(--ot-text-muted)] mt-0.5 whitespace-normal">
                  {opt.hint}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TreeNumberField({
  label,
  value,
  unit,
  step = 1,
  min,
  max,
  placeholder,
  quickValues,
  allowEmpty = true,
  onChange,
}: {
  label: string;
  value: number | null | undefined;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
  placeholder: string;
  quickValues?: number[];
  allowEmpty?: boolean;
  onChange: (val: number | null) => void;
}) {
  const [draft, setDraft] = useState<string>(() =>
    value !== null && value !== undefined ? String(value) : ''
  );
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setDraft(value !== null && value !== undefined ? String(value) : '');
    }
  }, [value]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[var(--ot-text-secondary)]">{label}</label>
        {allowEmpty && value !== null && value !== undefined && (
          <button
            type="button"
            onClick={() => {
              setDraft('');
              onChange(null);
            }}
            className="text-[11px] text-[var(--ot-text-muted)] hover:text-[var(--ot-accent-blue)] cursor-pointer"
          >
            Vymazat
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            inputMode={step < 1 ? 'decimal' : 'numeric'}
            step={step}
            min={min}
            max={max}
            value={draft}
            placeholder={placeholder}
            onFocus={() => {
              isFocusedRef.current = true;
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              if (raw === '') {
                if (allowEmpty) onChange(null);
                return;
              }
              const num = Number(raw.replace(',', '.'));
              if (!Number.isNaN(num)) {
                const withinMin = min === undefined || num >= min;
                const withinMax = max === undefined || num <= max;
                if (allowEmpty || (withinMin && withinMax)) {
                  onChange(num);
                }
              }
            }}
            onBlur={() => {
              isFocusedRef.current = false;
              if (draft.trim() === '') {
                if (!allowEmpty) {
                  setDraft(value !== null && value !== undefined ? String(value) : '');
                }
                return;
              }
              const num = Number(draft.replace(',', '.'));
              if (Number.isNaN(num)) {
                setDraft(value !== null && value !== undefined ? String(value) : '');
                return;
              }
              if (!allowEmpty) {
                let clamped = num;
                if (min !== undefined) clamped = Math.max(min, clamped);
                if (max !== undefined) clamped = Math.min(max, clamped);
                setDraft(String(clamped));
                if (clamped !== value) onChange(clamped);
              }
            }}
            className="w-28 h-9 px-2.5 ot-input text-xs font-mono-tabular"
          />
          <span className="text-xs font-mono-tabular text-[var(--ot-text-muted)]">{unit}</span>
        </div>
        {quickValues && quickValues.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {quickValues.map((qv) => {
              const isSelected = value === qv;
              return (
                <button
                  key={qv}
                  type="button"
                  onClick={() => onChange(qv)}
                  className={`px-2 py-1 text-[11px] font-mono-tabular rounded-[var(--ot-radius-control)] border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--ot-accent-blue-soft)] text-[var(--ot-accent-blue)] border-[var(--ot-accent-blue-border)] font-semibold'
                      : 'ot-stepper-btn'
                  }`}
                >
                  {qv}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export const DecisionTreeView: React.FC<DecisionTreeViewProps> = ({
  patientCase,
  decision,
  onChangePatientCase,
  onNavigateView,
}) => {
  const [activeNodeId, setActiveNodeId] = useState<DecisionTreeNodeId>('phenotype');
  const [visitedNodeIds, setVisitedNodeIds] = useState<DecisionTreeNodeId[]>(['phenotype']);

  const plan = useMemo(
    () => buildDecisionTreePlan(patientCase, decision),
    [patientCase, decision]
  );

  // Pokud se uzel kvůli novému zadání stal přeskočeným, bezpečně přesuneme na nejbližší aktivní uzel
  const effectiveNodeId: DecisionTreeNodeId = plan.activePathIds.includes(activeNodeId)
    ? activeNodeId
    : plan.activePathIds[0] ?? 'result';

  const currentNode =
    plan.nodes.find((n) => n.id === effectiveNodeId) ?? plan.nodes[plan.nodes.length - 1];

  const activeIdx = plan.activePathIds.indexOf(effectiveNodeId);
  const prevNodeId = activeIdx > 0 ? plan.activePathIds[activeIdx - 1] : null;
  const nextNodeId =
    activeIdx >= 0 && activeIdx < plan.activePathIds.length - 1
      ? plan.activePathIds[activeIdx + 1]
      : null;

  const goToNode = (id: DecisionTreeNodeId) => {
    setActiveNodeId(id);
    setVisitedNodeIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleStartCleanWalk = () => {
    onChangePatientCase(createCleanDecisionTreeCase());
    setActiveNodeId('phenotype');
    setVisitedNodeIds(['phenotype']);
  };

  const updateCase = (mutator: (draft: PatientCase) => void) => {
    const draft = cloneCase(patientCase);
    mutator(draft);
    onChangePatientCase(draft);
  };

  const currentStepNumber = activeIdx >= 0 ? activeIdx + 1 : 1;
  const totalActiveSteps = plan.activePathIds.length;
  const progressPct = Math.round((currentStepNumber / Math.max(1, totalActiveSteps)) * 100);

  const strat = strategyColors(decision.strategy);
  const StratIcon = strat.Icon;

  return (
    <div className="space-y-4">
      {/* Horní ovládací lišta rozhodovacího stromu */}
      <div className="ot-card px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-wider text-[var(--ot-accent-teal-dark)] font-medium">
            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" />
              <span>Rychlý evidence-based rozhodovací strom</span>
            </span>
            <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
              ·
            </span>
            <span className="text-[var(--ot-text-primary)]">
              Krok {String(currentStepNumber).padStart(2, '0')} /{' '}
              {String(totalActiveSteps).padStart(2, '0')}
            </span>
          </div>
          <p className="text-xs text-[var(--ot-text-muted)] mt-0.5">
            Strom vybírá pouze parametry s prokázaným vlivem na volbu léčby a automaticky přeskakuje nerelevantní větve.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleStartCleanWalk}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ot-stepper-btn rounded-[var(--ot-radius-control)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Začít čistý průchod</span>
          </button>

          {effectiveNodeId !== 'result' && (
            <button
              type="button"
              onClick={() => goToNode('result')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--ot-accent-teal-btn)] hover:opacity-95 rounded-[var(--ot-radius-control)] transition-opacity cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Zobrazit výsledek ihned</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Levý sloupec: Interaktivní mapa větvení */}
        <aside className="lg:col-span-4 ot-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--ot-text-primary)]">
              Mapa rozhodovací větve
            </h2>
            <span className="font-mono-tabular text-[11px] text-[var(--ot-text-muted)]">
              {progressPct} % průchodu
            </span>
          </div>

          <div className="w-full h-1.5 bg-[var(--ot-surface-well)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--ot-accent-teal)] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {plan.earlyExitReasonCs && (
            <div className="p-2.5 rounded-[var(--ot-radius-control)] bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <div className="font-semibold mb-0.5">Aktivní větev stromu</div>
              <div>{plan.earlyExitReasonCs}</div>
            </div>
          )}

          <ol className="space-y-1.5">
            {plan.nodes.map((node) => {
              const isCurrent = node.id === effectiveNodeId;
              const isSkipped = node.status === 'skipped';
              const isVisited = visitedNodeIds.includes(node.id) && !isCurrent && !isSkipped;

              return (
                <li key={node.id}>
                  <button
                    type="button"
                    disabled={isSkipped}
                    onClick={() => !isSkipped && goToNode(node.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-[var(--ot-radius-control)] border transition-colors ${
                      isSkipped
                        ? 'bg-[var(--ot-surface-subtle)] border-[var(--ot-border-hairline)] opacity-55 cursor-not-allowed'
                        : isCurrent
                        ? 'bg-[var(--ot-accent-blue-soft)] border-[var(--ot-accent-blue-border)] cursor-pointer'
                        : isVisited
                        ? 'bg-[var(--ot-surface-card)] border-[var(--ot-accent-teal-border)] hover:bg-[var(--ot-surface-subtle)] cursor-pointer'
                        : 'bg-[var(--ot-surface-card)] border-[var(--ot-border-hairline)] hover:bg-[var(--ot-surface-subtle)] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono-tabular text-[11px] font-semibold shrink-0 ${
                            isCurrent
                              ? 'text-[var(--ot-accent-blue)]'
                              : isVisited
                              ? 'text-[var(--ot-accent-teal-dark)]'
                              : 'text-[var(--ot-text-muted)]'
                          }`}
                        >
                          {node.orderLabel}
                        </span>
                        <span className="text-xs font-semibold text-[var(--ot-text-primary)] truncate">
                          {node.shortTitleCs}
                        </span>
                      </div>

                      <span className="shrink-0 mt-0.5">
                        {isSkipped ? (
                          <SkipForward className="w-3.5 h-3.5 text-[var(--ot-text-muted)]" />
                        ) : isCurrent ? (
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--ot-accent-blue)]" />
                        ) : isVisited ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--ot-accent-teal-dark)]" />
                        ) : (
                          <span className="inline-block w-2 h-2 rounded-full bg-[var(--ot-border-strong)]" />
                        )}
                      </span>
                    </div>

                    <div className="mt-1 pl-6 text-[11px] text-[var(--ot-text-muted)] leading-snug">
                      {isSkipped
                        ? node.skipReasonCs
                        : node.isTriggeredExtra && node.triggerReasonCs
                        ? `Aktivní (${node.triggerReasonCs}) · ${node.summaryValueCs}`
                        : node.summaryValueCs}
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Pravý sloupec: Aktivní krok zadávání nebo Evidence-based výstup */}
        <section className="lg:col-span-8 space-y-4">
          {effectiveNodeId !== 'result' ? (
            <div className="ot-card p-5 space-y-5">
              {/* Hlavička uzlu */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-wider text-[var(--ot-accent-teal-dark)] font-semibold">
                  <span>Uzel {currentNode.orderLabel}</span>
                  <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                    ·
                  </span>
                  <span>{currentNode.shortTitleCs}</span>
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--ot-text-primary)]">
                  {currentNode.questionCs}
                </h2>
              </div>

              {/* Dynamický obsah uzlu */}
              <div className="space-y-4">
                {effectiveNodeId === 'phenotype' && (
                  <>
                    <TreeChoiceGroup<DislocationPattern>
                      label="1. Typ klinického průběhu (anamnéza stability)"
                      value={patientCase.anamnesis.dislocationPattern}
                      onChange={(pattern) =>
                        updateCase((draft) => {
                          draft.anamnesis.dislocationPattern = pattern;
                          if (pattern === 'first_time') {
                            draft.anamnesis.priorDislocationsCount = '1';
                            draft.anamnesis.dominantSymptom = 'instability';
                          } else if (
                            pattern === 'recurrent' ||
                            pattern === 'recurrent_subluxation' ||
                            pattern === 'habitual_or_fixed'
                          ) {
                            if (
                              draft.anamnesis.priorDislocationsCount === '0' ||
                              draft.anamnesis.priorDislocationsCount === '1'
                            ) {
                              draft.anamnesis.priorDislocationsCount = '2_3';
                            }
                            draft.anamnesis.dominantSymptom = 'instability';
                          } else if (pattern === 'pain_without_instability') {
                            draft.anamnesis.priorDislocationsCount = '0';
                            draft.anamnesis.dominantSymptom = 'anterior_pain';
                          }
                        })
                      }
                      options={[
                        {
                          value: 'first_time',
                          label: 'První luxace pately',
                          hint: 'Akutní / subakutní první epizoda',
                        },
                        {
                          value: 'recurrent',
                          label: 'Recidivující luxace',
                          hint: '≥ 2 epizody (OPI)',
                        },
                        {
                          value: 'recurrent_subluxation',
                          label: 'Recidivující subluxace',
                          hint: 'Opakované uhnutí pately',
                        },
                        {
                          value: 'habitual_or_fixed',
                          label: 'Habituelní / obligátní',
                          hint: 'Luxace při každé flexi/extenzi',
                        },
                        {
                          value: 'subjective_instability',
                          label: 'Subjektivní instabilita',
                          hint: 'Nejistota bez dokumentované luxace',
                        },
                        {
                          value: 'pain_without_instability',
                          label: 'Bolest bez instability',
                          hint: 'Izolovaná přední bolest (PPS)',
                        },
                      ]}
                    />

                    <TreeChoiceGroup<ApprehensionResult>
                      label="2. Klinický Apprehension test (objektivní známka instability)"
                      value={patientCase.clinical.apprehensionTest}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.clinical.apprehensionTest = val;
                        })
                      }
                      options={[
                        {
                          value: 'positive',
                          label: 'Pozitivní',
                          hint: 'Obranný stah při lateralizaci pately (OPI)',
                        },
                        {
                          value: 'negative',
                          label: 'Negativní',
                          hint: 'Bez obrany — u bolesti svědčí proti OPI',
                        },
                        { value: 'not_examined', label: 'Nevyšetřeno' },
                      ]}
                    />

                    <TreeChoiceGroup<PreviousStabilizationSurgery>
                      label="3. Předchozí stabilizační operace na tomto koleni"
                      value={patientCase.anamnesis.previousStabilizationSurgery ?? 'none'}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.anamnesis.previousStabilizationSurgery = val;
                        })
                      }
                      options={[
                        { value: 'none', label: 'Žádná (primární případ)' },
                        { value: 'mpfl', label: 'Po izolované MPFLR' },
                        { value: 'tto_or_bony', label: 'Po TTO / kostní korekci' },
                        { value: 'combined_or_other', label: 'Kombinovaný výkon' },
                      ]}
                    />

                    <TreeChoiceGroup<DominantSymptom>
                      label="4. Dominantní obtíž pacienta"
                      value={patientCase.anamnesis.dominantSymptom}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.anamnesis.dominantSymptom = val;
                        })
                      }
                      options={[
                        { value: 'instability', label: 'Instabilita / luxace' },
                        { value: 'mixed', label: 'Kombinace instability a bolesti' },
                        { value: 'anterior_pain', label: 'Přední bolest kolene' },
                      ]}
                    />
                  </>
                )}

                {effectiveNodeId === 'osteochondral_cartilage' && (
                  <>
                    <TreeChoiceGroup<OsteochondralFinding>
                      label="1. Osteochondrální fragment (OCF) na RTG / MRI"
                      value={patientCase.imaging.osteochondralFracture}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.imaging.osteochondralFracture = val;
                          if (val === 'displaced_fragment' && !draft.imaging.ocfSizeMm) {
                            draft.imaging.ocfSizeMm = 12;
                            draft.imaging.ocfSeverity = 'displaced_loose';
                          }
                        })
                      }
                      options={[
                        { value: 'none', label: 'Bez OCF' },
                        {
                          value: 'small_avulsion',
                          label: 'Malá kostní avulze',
                          hint: 'Bez volného intraartikulárního fragmentu',
                        },
                        {
                          value: 'displaced_fragment',
                          label: 'Dislokovaný OCF fragment',
                          hint: 'Urgentní/časná refixace nebo záchrana chrupavky',
                        },
                      ]}
                    />

                    {patientCase.imaging.osteochondralFracture === 'displaced_fragment' && (
                      <TreeNumberField
                        label="Velikost dislokovaného fragmentu"
                        value={patientCase.imaging.ocfSizeMm}
                        unit="mm"
                        min={2}
                        max={40}
                        placeholder="např. 12"
                        quickValues={[8, 10, 15, 20]}
                        onChange={(val) =>
                          updateCase((draft) => {
                            draft.imaging.ocfSizeMm = val;
                          })
                        }
                      />
                    )}

                    <TreeChoiceGroup<'absent' | 'icrs_1_2' | 'icrs_3_4'>
                      label="2. Fokální defekt chrupavky (mimo akutní OCF)"
                      value={
                        patientCase.imaging.chondralLesionStatus === 'present'
                          ? patientCase.imaging.chondralSeverity === 'icrs_3' ||
                            patientCase.imaging.chondralSeverity === 'icrs_4'
                            ? 'icrs_3_4'
                            : 'icrs_1_2'
                          : 'absent'
                      }
                      onChange={(val) =>
                        updateCase((draft) => {
                          if (val === 'absent') {
                            draft.imaging.chondralLesionStatus = 'absent';
                            draft.imaging.chondralSizeCm2 = null;
                            if (draft.imaging.cartilageStatus !== 'advanced_pf_oa') {
                              draft.imaging.cartilageStatus = 'normal';
                            }
                          } else if (val === 'icrs_1_2') {
                            draft.imaging.chondralLesionStatus = 'present';
                            draft.imaging.chondralSeverity = 'icrs_1_2';
                            if (draft.imaging.cartilageStatus !== 'advanced_pf_oa') {
                              draft.imaging.cartilageStatus = 'focal_partial';
                            }
                          } else {
                            draft.imaging.chondralLesionStatus = 'present';
                            draft.imaging.chondralSeverity = 'icrs_4';
                            draft.imaging.chondralLocation =
                              draft.imaging.chondralLocation ?? 'patella_medial_odd';
                            draft.imaging.chondralSizeCm2 = draft.imaging.chondralSizeCm2 ?? 1.2;
                            if (draft.imaging.cartilageStatus !== 'advanced_pf_oa') {
                              draft.imaging.cartilageStatus = 'focal_full_thickness';
                            }
                          }
                        })
                      }
                      options={[
                        { value: 'absent', label: 'Bez fokálního defektu' },
                        { value: 'icrs_1_2', label: 'Povrchová chondropatie ICRS I–II' },
                        {
                          value: 'icrs_3_4',
                          label: 'Hluboký defekt ICRS III–IV (kontaktní zóna)',
                          hint: 'Při ploše ≥ 1 cm² doporučuje ESSKA 2024 reparační výkon',
                        },
                      ]}
                    />

                    {patientCase.imaging.chondralLesionStatus === 'present' &&
                      (patientCase.imaging.chondralSeverity === 'icrs_3' ||
                        patientCase.imaging.chondralSeverity === 'icrs_4') && (
                        <TreeNumberField
                          label="Plocha hlubokého chondrálního defektu"
                          value={patientCase.imaging.chondralSizeCm2}
                          unit="cm²"
                          step={0.1}
                          min={0.1}
                          max={10}
                          placeholder="např. 1.2"
                          quickValues={[0.6, 1.0, 1.5, 2.5]}
                          onChange={(val) =>
                            updateCase((draft) => {
                              draft.imaging.chondralSizeCm2 = val;
                            })
                          }
                        />
                      )}

                    <TreeChoiceGroup<'absent' | 'present'>
                      label="3. Pokročilá femoropatelární artróza (Iwano III–IV)"
                      value={
                        patientCase.imaging.cartilageStatus === 'advanced_pf_oa' ||
                        patientCase.imaging.pfOsteoarthritisStatus === 'present'
                          ? 'present'
                          : 'absent'
                      }
                      onChange={(val) =>
                        updateCase((draft) => {
                          if (val === 'present') {
                            draft.imaging.pfOsteoarthritisStatus = 'present';
                            draft.imaging.pfOaSeverity = 'iwano_3';
                            draft.imaging.cartilageStatus = 'advanced_pf_oa';
                          } else {
                            draft.imaging.pfOsteoarthritisStatus = 'absent';
                            if (draft.imaging.cartilageStatus === 'advanced_pf_oa') {
                              draft.imaging.cartilageStatus = 'normal';
                            }
                          }
                        })
                      }
                      options={[
                        { value: 'absent', label: 'Bez pokročilé PF artrózy' },
                        {
                          value: 'present',
                          label: 'Pokročilá PF artróza (Iwano III–IV)',
                          hint: 'Kontraindikuje prohlubující trochleoplastiku',
                        },
                      ]}
                    />
                  </>
                )}

                {effectiveNodeId === 'skeletal_maturity' && (
                  <>
                    <TreeChoiceGroup<PhysealStatus>
                      label="1. Stav růstových plotének (distální femur / proximální tibie)"
                      value={patientCase.anamnesis.physealStatus}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.anamnesis.physealStatus = val;
                        })
                      }
                      options={[
                        {
                          value: 'open',
                          label: 'Otevřené fýzy',
                          hint: 'Kontraindikují TTO, trochleoplastiku i klasickou DFO',
                        },
                        {
                          value: 'closing',
                          label: 'Zavírající se fýzy',
                          hint: 'Hraniční zralost — nutná opatrnost u kostních výkonů',
                        },
                        {
                          value: 'closed',
                          label: 'Uzavřené fýzy',
                          hint: 'Skeletálně zralý pacient',
                        },
                        { value: 'unknown', label: 'Neznámé / neověřeno' },
                      ]}
                    />

                    <TreeNumberField
                      label="2. Věk pacienta"
                      value={patientCase.anamnesis.age}
                      unit="let"
                      min={6}
                      max={75}
                      placeholder="20"
                      allowEmpty={false}
                      quickValues={[12, 14, 16, 20, 26, 35]}
                      onChange={(val) =>
                        updateCase((draft) => {
                          if (val !== null) draft.anamnesis.age = val;
                        })
                      }
                    />
                  </>
                )}

                {effectiveNodeId === 'first_time_profile' && (
                  <>
                    <TreeChoiceGroup<ContralateralStatus>
                      label="1. Instabilita / luxace druhostranné pately"
                      value={patientCase.anamnesis.contralateralStatus ?? 'no'}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.anamnesis.contralateralStatus = val;
                          draft.anamnesis.contralateralInstability = val === 'yes';
                        })
                      }
                      options={[
                        { value: 'no', label: 'Ne' },
                        { value: 'yes', label: 'Ano (bilaterální)' },
                        { value: 'unknown', label: 'Neznámo' },
                      ]}
                    />

                    <TreeChoiceGroup<ActivityLevel>
                      label="2. Požadovaná pohybová a sportovní zátěž"
                      value={patientCase.anamnesis.activityLevel}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.anamnesis.activityLevel = val;
                        })
                      }
                      options={[
                        {
                          value: 'pivoting_competitive',
                          label: 'Pivoting / soutěžní sport',
                          hint: 'Basketbal, fotbal, házená, lyžování',
                        },
                        { value: 'recreational', label: 'Rekreační aktivita' },
                        { value: 'sedentary', label: 'Nízká / sedavá zátěž' },
                      ]}
                    />

                    <TreeChoiceGroup<RehabStatus>
                      label="3. Dosavadní cílená fyzioterapie"
                      value={patientCase.anamnesis.rehabStatus ?? 'not_done'}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.anamnesis.rehabStatus = val;
                          draft.anamnesis.rehabCompleted =
                            val === 'completed_effective' || val === 'completed_ineffective';
                        })
                      }
                      options={[
                        { value: 'not_done', label: 'Nezahájena (čerstvá 1. luxace)' },
                        { value: 'in_progress', label: 'Právě probíhá' },
                        { value: 'completed_ineffective', label: 'Dokončena – přetrvává nejistota' },
                        { value: 'completed_effective', label: 'Dokončena – stabilní' },
                      ]}
                    />
                  </>
                )}

                {effectiveNodeId === 'dynamic_maltracking' && (
                  <>
                    <TreeChoiceGroup<JSignSeverity>
                      label="1. Preoperační J-sign (nezávislý prediktor selhání izolované MPFLR, OR 3,04)"
                      value={patientCase.clinical.jSign}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.clinical.jSign = val;
                        })
                      }
                      options={[
                        { value: 'absent', label: 'Nepřítomen' },
                        { value: 'mild', label: 'Mírný (1 kvadrant)' },
                        {
                          value: 'marked',
                          label: 'Výrazný (≥ 2 kvadranty)',
                          hint: 'Nutno posoudit kostní driver (dysplazie / alta / torze)',
                        },
                        { value: 'not_examined', label: 'Nevyšetřeno' },
                      ]}
                    />

                    <TreeChoiceGroup<PassiveTiltCorrectability>
                      label="2. Pasivní korigovatelnost laterálního patelárního tiltu (rozhoduje o LR)"
                      value={patientCase.clinical.passiveTiltCorrectability ?? 'not_examined'}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.clinical.passiveTiltCorrectability = val;
                          draft.clinical.lateralRetinaculumTightness = val === 'not_correctable';
                        })
                      }
                      options={[
                        {
                          value: 'correctable',
                          label: 'Pasivně korigovatelný',
                          hint: 'Bez kontraktury LR — prodloužení LR neindikovat',
                        },
                        {
                          value: 'not_correctable',
                          label: 'Nekorigovatelný (kontraktura LR)',
                          hint: 'Podmínka pro selektivní prodloužení LR k MPFLR',
                        },
                        { value: 'not_examined', label: 'Nevyšetřeno' },
                      ]}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <TreeChoiceGroup<ClinicalTestTriState>
                        label="3a. Klinický valgus (genua valga)"
                        value={patientCase.clinical.clinicalValgusStatus ?? 'not_examined'}
                        onChange={(val) =>
                          updateCase((draft) => {
                            draft.clinical.clinicalValgusStatus = val;
                            draft.clinical.suspectedValgus = val === 'positive';
                          })
                        }
                        options={[
                          { value: 'negative', label: 'Negativní' },
                          { value: 'positive', label: 'Pozitivní' },
                          { value: 'not_examined', label: 'Nevyšetřeno' },
                        ]}
                      />

                      <TreeChoiceGroup<ClinicalTestTriState>
                        label="3b. Klinické podezření na torzi (squinting patellae / rotace)"
                        value={patientCase.clinical.suspectedTorsionStatus ?? 'not_examined'}
                        onChange={(val) =>
                          updateCase((draft) => {
                            draft.clinical.suspectedTorsionStatus = val;
                            draft.clinical.suspectedTorsion = val === 'positive';
                          })
                        }
                        options={[
                          { value: 'negative', label: 'Negativní' },
                          { value: 'positive', label: 'Pozitivní' },
                          { value: 'not_examined', label: 'Nevyšetřeno' },
                        ]}
                      />
                    </div>

                    <TreeChoiceGroup<RehabStatus>
                      label="4. Stav cílené fyzioterapie"
                      value={patientCase.anamnesis.rehabStatus ?? 'not_done'}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.anamnesis.rehabStatus = val;
                          draft.anamnesis.rehabCompleted =
                            val === 'completed_effective' || val === 'completed_ineffective';
                        })
                      }
                      options={[
                        { value: 'completed_ineffective', label: 'Dokončena – selhala' },
                        { value: 'in_progress', label: 'Probíhá' },
                        { value: 'not_done', label: 'Nezahájena' },
                        { value: 'completed_effective', label: 'Účinná' },
                      ]}
                    />
                  </>
                )}

                {effectiveNodeId === 'trochlea_patella_height' && (
                  <>
                    <TreeChoiceGroup<DejourType>
                      label="1. Kvalitativní klasifikace trochleární dysplazie (Dejour A–D)"
                      value={patientCase.imaging.trochlearDysplasia}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.imaging.trochlearDysplasia = val;
                        })
                      }
                      options={[
                        { value: 'none', label: 'Normální trochlea' },
                        { value: 'dejour_A', label: 'Dejour A' },
                        { value: 'dejour_B', label: 'Dejour B (plochá + bump)' },
                        { value: 'dejour_C', label: 'Dejour C' },
                        { value: 'dejour_D', label: 'Dejour D (útes + bump)' },
                      ]}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <TreeNumberField
                        label="2a. Centrální trochleární bump (prominence)"
                        value={patientCase.imaging.trochlearBumpMm}
                        unit="mm"
                        step={0.5}
                        min={0}
                        max={15}
                        placeholder="např. 6"
                        quickValues={[2, 4, 5, 7]}
                        onChange={(val) =>
                          updateCase((draft) => {
                            draft.imaging.trochlearBumpMm = val;
                          })
                        }
                      />

                      <TreeChoiceGroup<DejourV3Grade>
                        label="2b. Kvantitativní MRI Dejour 3.0 (diagnostika)"
                        value={patientCase.imaging.dejourV3Direct ?? 'none'}
                        onChange={(val) =>
                          updateCase((draft) => {
                            draft.imaging.dejourV3Direct = val;
                          })
                        }
                        options={[
                          { value: 'none', label: 'Nezadáno' },
                          { value: 'grade_0', label: 'Typ 0' },
                          { value: 'grade_1', label: 'Typ 1' },
                          { value: 'grade_2', label: 'Typ 2' },
                          { value: 'grade_3', label: 'Typ 3' },
                        ]}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <TreeNumberField
                        label="3. Caton–Deschampsův index (CDI)"
                        value={patientCase.imaging.catonDeschampsIndex}
                        unit="poměr"
                        step={0.05}
                        min={0.5}
                        max={2.2}
                        placeholder="např. 1.15"
                        quickValues={[1.05, 1.22, 1.32, 1.4]}
                        onChange={(val) =>
                          updateCase((draft) => {
                            draft.imaging.catonDeschampsIndex = val;
                          })
                        }
                      />

                      <TreeNumberField
                        label="4. SPE — Sagittal PF engagement (cíleně)"
                        value={patientCase.imaging.speRatio}
                        unit="poměr"
                        step={0.05}
                        min={0}
                        max={1.2}
                        placeholder="např. 0.42"
                        quickValues={[0.35, 0.44, 0.55]}
                        onChange={(val) =>
                          updateCase((draft) => {
                            draft.imaging.speRatio = val;
                          })
                        }
                      />
                    </div>
                  </>
                )}

                {effectiveNodeId === 'tt_tg_lateralization' && (
                  <>
                    <TreeChoiceGroup<'ct' | 'mri' | 'unspecified'>
                      label="1. Zobrazovací modalita měření TT–TG (CT a MRI mají odlišné prahy)"
                      value={patientCase.imaging.ttTgModality ?? 'unspecified'}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.imaging.ttTgModality =
                            val === 'unspecified' ? null : (val as ImagingModality);
                        })
                      }
                      options={[
                        {
                          value: 'ct',
                          label: 'CT (práh ≥ 20 mm)',
                          hint: 'Kostní orientační body',
                        },
                        {
                          value: 'mri',
                          label: 'MRI (práh ≥ 15 mm)',
                          hint: 'Chrupavčité body bývají o 3–5 mm nižší než na CT',
                        },
                        { value: 'unspecified', label: 'Modalita neuvedena' },
                      ]}
                    />

                    <TreeNumberField
                      label="2. Naměřená vzdálenost TT–TG"
                      value={patientCase.imaging.ttTgMm}
                      unit="mm"
                      step={1}
                      min={0}
                      max={40}
                      placeholder="např. 16"
                      quickValues={[12, 16, 20, 23]}
                      onChange={(val) =>
                        updateCase((draft) => {
                          draft.imaging.ttTgMm = val;
                        })
                      }
                    />
                  </>
                )}

                {effectiveNodeId === 'targeted_workup' && (
                  <div className="space-y-4">
                    {plan.targetedTriggers.highTtTgWorkup && (
                      <div className="ot-card-subtle p-3.5 space-y-3">
                        <div className="text-xs font-semibold text-[var(--ot-accent-blue)]">
                          Spouštěč: Zvýšené TT–TG — odlišení pravé lateralizace TT od rotace
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <TreeNumberField
                            label="TT–PCL vzdálenost (práh ≥ 24 mm)"
                            value={patientCase.imaging.ttPclMm}
                            unit="mm"
                            min={5}
                            max={40}
                            placeholder="např. 21"
                            quickValues={[19, 24, 27]}
                            onChange={(val) =>
                              updateCase((draft) => {
                                draft.imaging.ttPclMm = val;
                              })
                            }
                          />

                          <TreeNumberField
                            label="Tibiofemorální rotace (> 10°)"
                            value={patientCase.imaging.tibiofemoralRotationDeg}
                            unit="°"
                            min={-10}
                            max={30}
                            placeholder="např. 6"
                            quickValues={[4, 11, 15]}
                            onChange={(val) =>
                              updateCase((draft) => {
                                draft.imaging.tibiofemoralRotationDeg = val;
                              })
                            }
                          />
                        </div>
                        <TreeChoiceGroup<'not_assessed' | 'absent' | 'present'>
                          label="Medializace trochleárního žlábku na CT/MRI"
                          value={patientCase.imaging.trochlearGrooveMedialization ?? 'not_assessed'}
                          onChange={(val) =>
                            updateCase((draft) => {
                              draft.imaging.trochlearGrooveMedialization = val;
                            })
                          }
                          options={[
                            { value: 'absent', label: 'Nepřítomna' },
                            {
                              value: 'present',
                              label: 'Přítomna (pseudo-elevace TT–TG)',
                              hint: 'TT–TG je zvýšené posunem žlábku, nikoli TT',
                            },
                            { value: 'not_assessed', label: 'Nehodnoceno' },
                          ]}
                        />
                      </div>
                    )}

                    {plan.targetedTriggers.torsionOrValgusWorkup && (
                      <div className="ot-card-subtle p-3.5 space-y-3">
                        <div className="text-xs font-semibold text-[var(--ot-accent-teal-dark)]">
                          Spouštěč: Klinické podezření na torzi nebo osovou vadu
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <TreeNumberField
                            label="Antetorze femuru"
                            value={patientCase.imaging.femoralAnteversionDeg}
                            unit="°"
                            min={0}
                            max={60}
                            placeholder="např. 28"
                            quickValues={[15, 26, 34]}
                            onChange={(val) =>
                              updateCase((draft) => {
                                draft.imaging.femoralAnteversionDeg = val;
                              })
                            }
                          />

                          <TreeNumberField
                            label="Zevní torze tibie"
                            value={patientCase.imaging.externalTibialTorsionDeg}
                            unit="°"
                            min={0}
                            max={60}
                            placeholder="např. 35"
                            quickValues={[24, 32, 42]}
                            onChange={(val) =>
                              updateCase((draft) => {
                                draft.imaging.externalTibialTorsionDeg = val;
                              })
                            }
                          />

                          <TreeNumberField
                            label="Mechanický valgus (HKA)"
                            value={patientCase.imaging.mechanicalValgusDeg}
                            unit="°"
                            min={0}
                            max={25}
                            placeholder="např. 6"
                            quickValues={[2, 5, 8]}
                            onChange={(val) =>
                              updateCase((draft) => {
                                draft.imaging.mechanicalValgusDeg = val;
                              })
                            }
                          />
                        </div>
                      </div>
                    )}

                    {plan.targetedTriggers.revisionWorkup && (
                      <div className="ot-card-subtle p-3.5 space-y-3">
                        <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                          Spouštěč: Revizní instabilita po předchozí stabilizaci
                        </div>
                        <TreeChoiceGroup<
                          'not_evaluated' | 'anatomical_schottle' | 'malpositioned_anterior_proximal' | 'widened_osteolysis'
                        >
                          label="Poloha femorálního tunelu (Schöttleho bod)"
                          value={
                            patientCase.revisionDiagnostics?.femoralTunnelPosition ?? 'not_evaluated'
                          }
                          onChange={(val) =>
                            updateCase((draft) => {
                              draft.revisionDiagnostics = draft.revisionDiagnostics ?? {};
                              draft.revisionDiagnostics.femoralTunnelPosition = val;
                            })
                          }
                          options={[
                            { value: 'anatomical_schottle', label: 'Anatomická (Schöttle)' },
                            {
                              value: 'malpositioned_anterior_proximal',
                              label: 'Malpozice (příliš přední / proximální)',
                            },
                            { value: 'widened_osteolysis', label: 'Rozšířený tunel / osteolýza' },
                            { value: 'not_evaluated', label: 'Nehodnoceno' },
                          ]}
                        />

                        <TreeChoiceGroup<
                          'not_evaluated' | 'intact_functional' | 'elongated_insufficient' | 'ruptured_absent'
                        >
                          label="Stav původního MPFL štěpu na MRI"
                          value={patientCase.revisionDiagnostics?.graftStatus ?? 'not_evaluated'}
                          onChange={(val) =>
                            updateCase((draft) => {
                              draft.revisionDiagnostics = draft.revisionDiagnostics ?? {};
                              draft.revisionDiagnostics.graftStatus = val;
                            })
                          }
                          options={[
                            { value: 'intact_functional', label: 'Kontinuální' },
                            { value: 'elongated_insufficient', label: 'Protažený / insuficientní' },
                            { value: 'ruptured_absent', label: 'Rupturovaný / chybějící' },
                            { value: 'not_evaluated', label: 'Nehodnoceno' },
                          ]}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Box: Proč je tento parametr prioritní + odkazy na studie */}
              <div className="ot-card-subtle p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ot-text-primary)]">
                  <Info className="w-3.5 h-3.5 text-[var(--ot-accent-teal-dark)]" />
                  <span>Proč tento krok rozhoduje o léčbě (EBM zdůvodnění)</span>
                </div>
                <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                  {currentNode.whyPriorityCs}
                </p>
                {currentNode.evidenceRefs.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                    {currentNode.evidenceRefs.map((ref) => {
                      const entry = EVIDENCE_DATABASE[ref.evidenceId];
                      if (!entry) return null;
                      return (
                        <a
                          key={ref.evidenceId}
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--ot-accent-blue)] hover:underline font-medium"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{ref.shortLabelCs}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Navigace mezi uzly */}
              <div className="pt-2 border-t border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={!prevNodeId}
                  onClick={() => prevNodeId && goToNode(prevNodeId)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[var(--ot-radius-control)] transition-colors ${
                    prevNodeId
                      ? 'ot-stepper-btn cursor-pointer'
                      : 'opacity-40 cursor-not-allowed bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)] text-[var(--ot-text-muted)]'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Zpět</span>
                </button>

                <button
                  type="button"
                  onClick={() => nextNodeId && goToNode(nextNodeId)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--ot-accent-blue-btn)] hover:bg-[var(--ot-accent-blue-hover)] rounded-[var(--ot-radius-control)] transition-colors cursor-pointer"
                >
                  <span>
                    {nextNodeId === 'result' ? 'Vyhodnotit doporučení' : 'Další krok'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            /* Finální výsledek rozhodovacího stromu */
            <div className="space-y-4">
              {/* Souhrnná strategie */}
              <div className={`p-5 rounded-[var(--ot-radius-card)] border ${strat.box} space-y-2`}>
                <div className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${strat.accent}`}>
                  <StratIcon className="w-4 h-4 shrink-0" />
                  <span>{decision.phenotype.labelCs}</span>
                  <span aria-hidden="true">·</span>
                  <span>{decision.urgencyLabelCs}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[var(--ot-text-primary)]">
                  {decision.strategyLabelCs}
                </h2>
                <p className="text-xs sm:text-[13px] text-[var(--ot-text-secondary)] leading-relaxed">
                  {decision.summaryCs}
                </p>
                {decision.phenotype.morphologyOnlyWarningCs && (
                  <p className="text-xs font-medium text-amber-800 dark:text-amber-300 pt-1">
                    {decision.phenotype.morphologyOnlyWarningCs}
                  </p>
                )}
              </div>

              {/* Doporučené a podmíněně zvažované výkony */}
              <div className="ot-card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--ot-text-primary)]">
                    Výstup rozhodovacího stromu: Doporučený postup
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-[var(--ot-text-muted)]">
                    Deterministický engine v{decision.rulesDatabaseVersion}
                  </span>
                </div>

                {decision.recommendedProcedures.length === 0 ? (
                  <div className="ot-card-subtle p-3.5 text-xs text-[var(--ot-text-secondary)] space-y-1">
                    <div className="font-semibold text-[var(--ot-accent-teal-dark)]">
                      Operační stabilizace není primárně indikována
                    </div>
                    <p>{decision.conservativeProtocol.prehabOrRehabTitleCs}</p>
                    <p className="text-[var(--ot-text-muted)]">
                      {decision.conservativeProtocol.immobilizationCs}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {decision.recommendedProcedures.map((proc) => {
                      const sLabel = strengthLabel(proc.strength);
                      return (
                        <div
                          key={proc.procedureId}
                          className="ot-card-subtle p-3.5 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-xs sm:text-[13px] font-bold text-[var(--ot-text-primary)]">
                              {proc.nameCs}
                            </span>
                            <span className={`text-[11px] font-semibold ${sLabel.cls}`}>
                              {sLabel.label}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                            {proc.rationaleCs}
                          </p>
                          {proc.isBonyCorrection && proc.bonyCorrectionEvidenceLabelCs && (
                            <div className="text-[11px] text-[var(--ot-text-muted)] pt-0.5">
                              Síla evidence kostní korekce:{' '}
                              <span className="font-medium text-[var(--ot-text-primary)]">
                                {proc.bonyCorrectionEvidenceLabelCs}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {decision.contraindicatedProcedures.length > 0 && (
                  <div className="pt-2 border-t border-[var(--ot-border-hairline)] space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Kontraindikované nebo nevhodné výkony v této větvi</span>
                    </div>
                    <ul className="space-y-1 text-xs text-[var(--ot-text-secondary)]">
                      {decision.contraindicatedProcedures.map((proc) => (
                        <li key={proc.procedureId}>
                          <span className="font-semibold text-[var(--ot-text-primary)]">
                            {proc.shortNameCs}:
                          </span>{' '}
                          {proc.rationaleCs}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Varování z prognostických kohort, kombinovaných deformit a chybějících dat */}
              {(decision.riskStratification.prognosticStudyContext
                ?.isolatedMpflNeedsThoroughCombinedReview ||
                decision.combinedDeformityAssessment.hasCombinedDeformities ||
                decision.clinicalAlertsCs.length > 0 ||
                decision.diagnosticWorkupGapsCs.length > 0) && (
                <div className="ot-card p-4 space-y-3">
                  <h3 className="font-display text-sm font-bold text-[var(--ot-text-primary)]">
                    Klinická upozornění, kombinované deformity a chybějící data
                  </h3>

                  {decision.riskStratification.prognosticStudyContext
                    ?.isolatedMpflNeedsThoroughCombinedReview && (
                    <div className="p-3 rounded-[var(--ot-radius-control)] bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                      <div className="font-semibold mb-0.5">
                        Zvýšené riziko selhání izolované MPFLR (nutné posouzení kostního driveru)
                      </div>
                      <div>
                        {
                          decision.riskStratification.prognosticStudyContext
                            .isolatedMpflReviewSummaryCs
                        }
                      </div>
                    </div>
                  )}

                  {decision.combinedDeformityAssessment.hasCombinedDeformities && (
                    <div className="ot-card-subtle p-3 text-xs text-[var(--ot-text-secondary)] space-y-1">
                      <div className="font-semibold text-[var(--ot-text-primary)]">
                        Interakce více anatomických odchylek (zákaz mechanického skládání)
                      </div>
                      <p>{decision.combinedDeformityAssessment.summaryCs}</p>
                    </div>
                  )}

                  {decision.clinicalAlertsCs.length > 0 && (
                    <ul className="space-y-1 text-xs text-[var(--ot-text-secondary)] list-disc pl-4">
                      {decision.clinicalAlertsCs.slice(0, 4).map((alert, i) => (
                        <li key={i}>{alert}</li>
                      ))}
                    </ul>
                  )}

                  {decision.diagnosticWorkupGapsCs.length > 0 && (
                    <div className="p-3 rounded-[var(--ot-radius-control)] bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)] space-y-1">
                      <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                        Chybějící nebo neúplná prioritní data ({decision.diagnosticWorkupGapsCs.length})
                      </div>
                      <ul className="space-y-0.5 text-xs text-[var(--ot-text-muted)] list-disc pl-4">
                        {decision.diagnosticWorkupGapsCs.map((gap, i) => (
                          <li key={i}>{gap}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Přehled zadaných uzlů s rychlým návratem k úpravě */}
              <div className="ot-card p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--ot-text-primary)]">
                    Shrnutí vstupů stromu (kliknutím upravíte)
                  </h3>
                  <button
                    type="button"
                    onClick={() => prevNodeId && goToNode(prevNodeId)}
                    className="text-xs text-[var(--ot-accent-blue)] hover:underline cursor-pointer"
                  >
                    ← Zpět na poslední krok
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {plan.nodes
                    .filter((n) => n.id !== 'result' && n.status === 'applicable')
                    .map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => goToNode(node.id)}
                        className="text-left p-2.5 rounded-[var(--ot-radius-control)] bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)] hover:border-[var(--ot-accent-blue-border)] transition-colors cursor-pointer"
                      >
                        <div className="text-[11px] font-mono-tabular text-[var(--ot-accent-teal-dark)]">
                          {node.orderLabel} · {node.shortTitleCs}
                        </div>
                        <div className="text-xs font-medium text-[var(--ot-text-primary)] mt-0.5">
                          {node.summaryValueCs}
                        </div>
                      </button>
                    ))}
                </div>
              </div>

              {/* Klíčové citace a navazující akce */}
              <div className="ot-card p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ot-text-primary)]">
                  <BookOpen className="w-3.5 h-3.5 text-[var(--ot-accent-teal-dark)]" />
                  <span>Podpůrná literatura použitá pro tuto větev</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                  {decision.referencedEvidenceIds.slice(0, 6).map((id) => {
                    const entry = EVIDENCE_DATABASE[id];
                    if (!entry) return null;
                    return (
                      <a
                        key={id}
                        href={entry.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--ot-accent-blue)] hover:underline"
                      >
                        <span>
                          {entry.authors.split(',')[0]} ({entry.year})
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateView('assessment')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium ot-stepper-btn rounded-[var(--ot-radius-control)] cursor-pointer"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Otevřít v kompletním posouzení</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateView('report')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--ot-accent-blue-btn)] hover:bg-[var(--ot-accent-blue-hover)] rounded-[var(--ot-radius-control)] cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    <span>Vygenerovat ambulantní report</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
