import React, { useEffect, useMemo, useState } from 'react';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';
import {
  ClinicalDecisionResult,
  ProcedureCategory,
  ProcedureEvaluationItem,
  ProcedureEvaluationStatus,
} from '../models/clinical';
import { getProcedureCatalogList } from '../procedures/procedureCatalog';

interface ProceduresViewProps {
  decision: ClinicalDecisionResult;
  initialSelectedProcedureId: string | null;
}

const CATEGORY_LABELS: Record<'all' | ProcedureCategory, string> = {
  all: 'Všechny techniky',
  soft_tissue_proximal: 'MPFL, MQTFL a měkké tkáně',
  distal_realignment: 'Osteotomie TT a distální realignace',
  trochlear_contouring: 'Trochleoplastika',
  rotational_coronal_osteotomy: 'Rotační a osové osteotomie',
  cartilage_acute: 'Chrupavka a akutní OCF',
  lateral_release_lengthening: 'Laterální retinakulum',
  revision_surgery: 'Revizní výkony',
};

function statusBadgeStyle(status: ProcedureEvaluationStatus): {
  prefix: string;
  textClass: string;
  bannerClass: string;
} {
  switch (status) {
    case 'supported':
      return {
        prefix: '● Podporováno',
        textClass: 'text-[var(--ot-accent-teal-dark)]',
        bannerClass:
          'border-[var(--ot-accent-teal-border)] bg-[var(--ot-accent-teal-soft)] text-[var(--ot-text-primary)]',
      };
    case 'conditional':
      return {
        prefix: '◐ Podmíněně',
        textClass: 'text-amber-700 dark:text-amber-300',
        bannerClass:
          'border-amber-200 dark:border-amber-800/60 bg-amber-50/75 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100',
      };
    case 'alternative':
      return {
        prefix: '◇ Alternativa',
        textClass: 'text-[var(--ot-accent-blue)]',
        bannerClass:
          'border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] text-[var(--ot-text-primary)]',
      };
    case 'insufficient_data':
      return {
        prefix: '? Doplnit údaje',
        textClass: 'text-amber-800 dark:text-amber-300',
        bannerClass:
          'border-amber-300 dark:border-amber-800/70 bg-amber-50/85 dark:bg-amber-950/35 text-amber-950 dark:text-amber-100',
      };
    case 'contraindicated':
      return {
        prefix: '✖ Kontraindikováno',
        textClass: 'text-red-700 dark:text-red-400',
        bannerClass:
          'border-red-200 dark:border-red-800/70 bg-red-50/75 dark:bg-red-950/35 text-red-900 dark:text-red-200',
      };
    case 'not_supported':
      return {
        prefix: '○ Nepodpořeno',
        textClass: 'text-[var(--ot-text-muted)]',
        bannerClass:
          'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] text-[var(--ot-text-secondary)]',
      };
  }
}

export const ProceduresView: React.FC<ProceduresViewProps> = ({
  decision,
  initialSelectedProcedureId,
}) => {
  const catalog = useMemo(() => getProcedureCatalogList(), []);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProcedureCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedProcedureId && catalog.some((p) => p.id === initialSelectedProcedureId)
      ? initialSelectedProcedureId
      : catalog[0].id
  );

  useEffect(() => {
    if (
      initialSelectedProcedureId &&
      catalog.some((p) => p.id === initialSelectedProcedureId)
    ) {
      setSelectedId(initialSelectedProcedureId);
    }
  }, [initialSelectedProcedureId, catalog]);

  const evaluationMap = useMemo(() => {
    const map = new Map<string, ProcedureEvaluationItem>();
    decision.procedureEvaluations.forEach((item) => {
      map.set(item.procedureId, item);
    });
    return map;
  }, [decision.procedureEvaluations]);

  const contraindicatedMap = useMemo(() => {
    const map = new Map<string, string>();
    decision.contraindicatedProcedures.forEach((p) => {
      map.set(p.procedureId, p.rationaleCs);
    });
    return map;
  }, [decision.contraindicatedProcedures]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'all') return catalog;
    return catalog.filter((item) => item.category === categoryFilter);
  }, [catalog, categoryFilter]);

  const selected =
    catalog.find((p) => p.id === selectedId) ?? filtered[0] ?? catalog[0];

  const activeEval = evaluationMap.get(selected.id);
  const activeContraReason = contraindicatedMap.get(selected.id);
  const evalStyle = activeEval ? statusBadgeStyle(activeEval.status) : null;

  return (
    <div className="space-y-4">
      <div className="ot-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[var(--ot-text-primary)]">
            Katalog operačních technik a indikační kritéria
          </h2>
          <p className="text-xs text-[var(--ot-text-muted)] mt-0.5">
            Přehled všech 16 operačních výkonů (a historicky opuštěných postupů) s 6stupňovou klasifikací pro aktuálního pacienta
          </p>
        </div>

        <div className="flex flex-wrap gap-1 ot-well p-1">
          {(Object.keys(CATEGORY_LABELS) as ('all' | ProcedureCategory)[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                  : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 ot-card divide-y divide-[var(--ot-border-hairline)] overflow-hidden">
          {filtered.map((item) => {
            const isSelected = item.id === selected.id;
            const ev = evaluationMap.get(item.id);
            const contra = contraindicatedMap.get(item.id);
            const st = ev ? statusBadgeStyle(ev.status) : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--ot-accent-blue-soft)]'
                    : 'hover:bg-[var(--ot-surface-subtle)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[13px] font-semibold text-[var(--ot-text-primary)]">
                    {item.shortNameCs}
                  </div>
                  {st ? (
                    <span className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${st.textClass}`}>
                      {st.prefix}
                    </span>
                  ) : contra ? (
                    <span className="text-[11px] font-semibold text-red-700 dark:text-red-400 whitespace-nowrap shrink-0">
                      ✖ Kontraindikováno
                    </span>
                  ) : null}
                </div>
                <div className="text-xs text-[var(--ot-text-muted)] mt-0.5">
                  {CATEGORY_LABELS[item.category]}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 ot-card p-5 space-y-4">
          <div className="space-y-1 border-b border-[var(--ot-border-hairline)] pb-3.5">
            <div className="text-xs text-[var(--ot-text-muted)]">
              {CATEGORY_LABELS[selected.category]}
              {activeEval ? ` · ${activeEval.statusLabelCs}` : ''}
              {!activeEval && activeContraReason ? ' · Kontraindikováno u aktuálního případu' : ''}
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--ot-text-primary)]">
              {selected.nameCs}
            </h2>
          </div>

          {activeEval && evalStyle && (
            <div
              className={`p-3.5 rounded-[var(--ot-radius-control)] border text-xs space-y-2 ${evalStyle.bannerClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">{activeEval.statusLabelCs}</span>
                <span className="text-[11px] opacity-85">{activeEval.combinationRoleCs}</span>
              </div>
              <p className="leading-relaxed">{activeEval.rationaleCs}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-[var(--ot-border-hairline)] text-[11px]">
                <div>
                  <span className="font-semibold">Klinická příčina: </span>
                  <span>{activeEval.clinicalCauseCs}</span>
                </div>
                <div>
                  <span className="font-semibold">Anatomická příčina: </span>
                  <span>{activeEval.anatomicalCauseCs}</span>
                </div>
              </div>
              {activeEval.missingDataCs && (
                <div className="text-[11px] font-medium">
                  Chybějící údaje k posouzení: {activeEval.missingDataCs}
                </div>
              )}
            </div>
          )}

          {!activeEval && activeContraReason && (
            <div className="p-3 rounded-[var(--ot-radius-control)] border border-red-200 dark:border-red-800/70 bg-red-50/75 dark:bg-red-950/35 text-xs text-red-900 dark:text-red-200">
              <span className="font-semibold">Upozornění k aktuálnímu pacientovi: </span>
              {activeContraReason}
            </div>
          )}

          {(selected.expectedBenefitMechanismCs || selected.mainRisksCs || selected.alternativeSummaryCs) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] text-xs">
              {selected.expectedBenefitMechanismCs && (
                <div className="space-y-0.5">
                  <div className="text-[11px] font-semibold text-[var(--ot-text-primary)]">
                    Mechanismus očekávaného přínosu
                  </div>
                  <p className="text-[11px] text-[var(--ot-text-secondary)] leading-relaxed">
                    {selected.expectedBenefitMechanismCs}
                  </p>
                </div>
              )}
              {selected.mainRisksCs && selected.mainRisksCs.length > 0 && (
                <div className="space-y-0.5">
                  <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    Hlavní rizika
                  </div>
                  <ul className="list-disc pl-3.5 space-y-0.5 text-[11px] text-[var(--ot-text-secondary)] leading-relaxed">
                    {selected.mainRisksCs.map((risk, idx) => (
                      <li key={idx}>{risk}</li>
                    ))}
                  </ul>
                </div>
              )}
              {selected.alternativeSummaryCs && (
                <div className="space-y-0.5">
                  <div className="text-[11px] font-semibold text-[var(--ot-accent-blue)]">
                    Alternativní postupy
                  </div>
                  <p className="text-[11px] text-[var(--ot-text-secondary)] leading-relaxed">
                    {selected.alternativeSummaryCs}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[var(--ot-text-primary)]">Hlavní indikace</h3>
              <ul className="space-y-1 text-xs text-[var(--ot-text-secondary)] list-disc pl-4">
                {selected.indicationsCs.map((ind, i) => (
                  <li key={i}>{ind}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-red-700 dark:text-red-400">
                Kontraindikace a omezení
              </h3>
              <ul className="space-y-1 text-xs text-[var(--ot-text-secondary)] list-disc pl-4">
                {selected.contraindicationsCs.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-[var(--ot-border-hairline)]">
            <h3 className="text-xs font-semibold text-[var(--ot-text-primary)]">
              Klíčové technické kroky operace
            </h3>
            <ol className="space-y-1 text-xs text-[var(--ot-text-secondary)] list-decimal pl-4">
              {selected.keyStepsCs.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--ot-border-hairline)]">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-[var(--ot-text-primary)]">
                Pooperační režim a milníky
              </h3>
              <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                {selected.rehabMilestonesCs}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Nejčastější chyby a úskalí
              </h3>
              <ul className="space-y-1 text-xs text-[var(--ot-text-secondary)] list-disc pl-4">
                {selected.pitfallsCs.map((pit, i) => (
                  <li key={i}>{pit}</li>
                ))}
              </ul>
            </div>
          </div>

          {activeEval?.surgicalPlan && (
            <div className="pt-3 border-t border-[var(--ot-border-hairline)] space-y-2.5 text-xs">
              <h3 className="text-xs font-semibold text-[var(--ot-text-primary)]">
                Operační plán (varianty, fixace, rizika a omezení)
              </h3>
              {activeEval.surgicalPlan.mpflBiomechanicsCs && (
                <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] text-[11px] text-[var(--ot-text-secondary)]">
                  <span className="font-semibold text-[var(--ot-accent-blue)]">
                    Schöttleho bod, izometrie, napětí a malpozice tunelu:{' '}
                  </span>
                  {activeEval.surgicalPlan.mpflBiomechanicsCs}
                </div>
              )}
              {activeEval.surgicalPlan.ttoDirectionAndGoalCs && (
                <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-teal-border)] bg-[var(--ot-accent-teal-soft)] text-[11px] text-[var(--ot-text-secondary)]">
                  <span className="font-semibold text-[var(--ot-accent-teal-dark)]">
                    Směr korekce a biomechanický cíl TTO:{' '}
                  </span>
                  {activeEval.surgicalPlan.ttoDirectionAndGoalCs}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-[var(--ot-text-secondary)]">
                <div className="space-y-1">
                  <div className="font-semibold text-[var(--ot-text-primary)]">
                    Technické varianty &amp; fixace
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {activeEval.surgicalPlan.technicalVariantsCs.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                    {activeEval.surgicalPlan.fixationOptionsCs.map((f, i) => (
                      <li key={`fix-${i}`}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-amber-800 dark:text-amber-300">
                    Anatomická rizika &amp; komplikace
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {activeEval.surgicalPlan.anatomicalRisksCs.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                    {activeEval.surgicalPlan.mainComplicationsCs.map((c, i) => (
                      <li key={`comp-${i}`}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="text-[11px] text-[var(--ot-text-muted)] space-y-1">
                <div>
                  <span className="font-semibold text-[var(--ot-text-primary)]">
                    Nadřazenost technik:{' '}
                  </span>
                  {activeEval.surgicalPlan.techniqueSuperiorityNoteCs}
                </div>
                <div>
                  <span className="font-semibold text-[var(--ot-text-primary)]">
                    Omezení plánování:{' '}
                  </span>
                  {activeEval.surgicalPlan.planningLimitsNoteCs}
                </div>
                <div className="font-semibold text-[var(--ot-text-primary)]">
                  {activeEval.surgicalPlan.surgeonAuthorityDisclaimerCs}
                </div>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[var(--ot-border-hairline)] space-y-1">
            <h3 className="text-xs font-semibold text-[var(--ot-text-primary)]">
              Podpůrná literatura
            </h3>
            <div className="space-y-1">
              {selected.evidenceIds.map((evId) => {
                const ev = EVIDENCE_DATABASE[evId];
                if (!ev) return null;
                return (
                  <div key={evId} className="text-xs text-[var(--ot-text-muted)]">
                    <span className="font-medium text-[var(--ot-text-primary)]">
                      {ev.authors} ({ev.year})
                    </span>
                    <span> · {ev.title} · </span>
                    <span className="font-mono-tabular">LoE {ev.evidenceLevel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
