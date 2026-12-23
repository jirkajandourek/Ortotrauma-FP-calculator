import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  GitBranch,
  Info,
  Layers,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';
import {
  ClinicalDecisionResult,
  ProcedureEvaluationStatus,
  RecommendationStrength,
  TherapeuticTrackStatus,
  TreatmentStrategy,
} from '../models/clinical';

interface DecisionOutputPanelProps {
  decision: ClinicalDecisionResult;
  onInspectProcedure: (procedureId: string) => void;
  onOpenReport: () => void;
  aiExplanation: string | null;
  aiLoading: boolean;
  aiError: string | null;
  onRequestAiExplanation: () => void;
}

function strategyTheme(strategy: TreatmentStrategy) {
  switch (strategy) {
    case 'urgent_acute_evaluation':
    case 'surgical_urgent_osteochondral':
      return {
        container:
          'bg-red-50/85 dark:bg-red-950/35 border-red-300 dark:border-red-800/75',
        urgencyText: 'text-red-800 dark:text-red-300',
        titleText: 'text-red-950 dark:text-red-100',
        icon: ShieldAlert,
      };
    case 'surgical_indicated':
      return {
        container: 'bg-[var(--ot-accent-blue-soft)] border-[var(--ot-accent-blue-border)]',
        urgencyText: 'text-[var(--ot-accent-blue)]',
        titleText: 'text-[var(--ot-text-primary)]',
        icon: Stethoscope,
      };
    case 'surgical_consider_high_risk':
      return {
        container:
          'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/65',
        urgencyText: 'text-amber-800 dark:text-amber-300',
        titleText: 'text-[var(--ot-text-primary)]',
        icon: AlertTriangle,
      };
    case 'conservative_primary':
      return {
        container: 'bg-[var(--ot-accent-teal-soft)] border-[var(--ot-accent-teal-border)]',
        urgencyText: 'text-[var(--ot-accent-teal-dark)]',
        titleText: 'text-[var(--ot-text-primary)]',
        icon: CheckCircle2,
      };
  }
}

function strengthLabel(strength: RecommendationStrength): {
  label: string;
  color: string;
} {
  switch (strength) {
    case 'primary':
      return { label: 'Základní výkon', color: 'text-[var(--ot-accent-blue)]' };
    case 'adjunctive':
      return { label: 'Přídatná korekce', color: 'text-[var(--ot-accent-teal-dark)]' };
    case 'conditional':
      return {
        label: 'Zvážit individuálně',
        color: 'text-amber-700 dark:text-amber-300',
      };
    case 'contraindicated':
      return { label: 'Kontraindikováno', color: 'text-red-700 dark:text-red-400' };
  }
}

function factorStatusDisplay(
  status: 'normal' | 'borderline' | 'pathologic' | 'missing' | 'out_of_range' | 'unclassifiable'
) {
  switch (status) {
    case 'pathologic':
      return { label: 'Patologický', color: 'text-red-700 dark:text-red-400' };
    case 'out_of_range':
      return { label: 'Mimo rozsah', color: 'text-red-700 dark:text-red-400' };
    case 'unclassifiable':
      return { label: 'Neklasifikovatelné', color: 'text-amber-700 dark:text-amber-300' };
    case 'borderline':
      return { label: 'Hraniční', color: 'text-amber-700 dark:text-amber-300' };
    case 'normal':
      return { label: 'Norma', color: 'text-[var(--ot-accent-teal-dark)]' };
    case 'missing':
      return { label: 'Nezadáno', color: 'text-[var(--ot-text-muted)]' };
  }
}

function trackStatusStyle(status: TherapeuticTrackStatus): {
  rowClass: string;
  labelClass: string;
} {
  switch (status) {
    case 'primary_recommended':
      return {
        rowClass: 'bg-sky-50/50 dark:bg-sky-950/20',
        labelClass: 'text-[var(--ot-accent-blue)]',
      };
    case 'conditional_option':
      return {
        rowClass: 'bg-amber-50/35 dark:bg-amber-950/20',
        labelClass: 'text-amber-800 dark:text-amber-300',
      };
    case 'required_workup':
      return {
        rowClass: 'bg-teal-50/40 dark:bg-teal-950/20',
        labelClass: 'text-[var(--ot-accent-teal-dark)]',
      };
    case 'interrupted_urgent':
      return {
        rowClass: 'bg-red-50/45 dark:bg-red-950/25',
        labelClass: 'text-red-700 dark:text-red-400',
      };
    case 'not_indicated':
      return {
        rowClass: 'bg-[var(--ot-surface-card)]',
        labelClass: 'text-[var(--ot-text-muted)]',
      };
  }
}

function formatEvidenceCitations(evidenceIds: string[]): string {
  return evidenceIds
    .map((id) => EVIDENCE_DATABASE[id])
    .filter(Boolean)
    .map((ev) => {
      const shortAuthor = ev.authors.split(',')[0]?.trim() || ev.authors;
      const ref = ev.doi ? `DOI ${ev.doi}` : ev.pmcid ? ev.pmcid : ev.pmid ? `PMID ${ev.pmid}` : '';
      return `${shortAuthor} (${ev.year}${ref ? `, ${ref}` : ''})`;
    })
    .join(' · ');
}

function procedureEvalStyle(status: ProcedureEvaluationStatus): {
  rowClass: string;
  labelClass: string;
} {
  switch (status) {
    case 'supported':
      return {
        rowClass: 'bg-teal-50/35 dark:bg-teal-950/20',
        labelClass: 'text-[var(--ot-accent-teal-dark)]',
      };
    case 'conditional':
      return {
        rowClass: 'bg-amber-50/35 dark:bg-amber-950/20',
        labelClass: 'text-amber-800 dark:text-amber-300',
      };
    case 'alternative':
      return {
        rowClass: 'bg-sky-50/45 dark:bg-sky-950/20',
        labelClass: 'text-[var(--ot-accent-blue)]',
      };
    case 'insufficient_data':
      return {
        rowClass: 'bg-amber-50/60 dark:bg-amber-950/25',
        labelClass: 'text-amber-900 dark:text-amber-300',
      };
    case 'contraindicated':
      return {
        rowClass: 'bg-red-50/45 dark:bg-red-950/25',
        labelClass: 'text-red-700 dark:text-red-400',
      };
    case 'not_supported':
      return {
        rowClass: 'bg-[var(--ot-surface-card)]',
        labelClass: 'text-[var(--ot-text-muted)]',
      };
  }
}

export const DecisionOutputPanel: React.FC<DecisionOutputPanelProps> = ({
  decision,
  onInspectProcedure,
  onOpenReport,
  aiExplanation,
  aiLoading,
  aiError,
  onRequestAiExplanation,
}) => {
  const [matrixFilter, setMatrixFilter] = useState<'relevant' | 'all'>('relevant');
  const [expandedProcIds, setExpandedProcIds] = useState<Record<string, boolean>>({});
  const [expandedPlanIds, setExpandedPlanIds] = useState<Record<string, boolean>>({});

  const toggleExpandedProc = (id: string) => {
    setExpandedProcIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleExpandedPlan = (id: string) => {
    setExpandedPlanIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const theme = strategyTheme(decision.strategy);
  const StrategyIcon = theme.icon;
  const {
    riskStratification,
    urgentTriage,
    phenotype,
    therapeuticPlan,
    procedureEvaluations,
    combinedDeformityAssessment,
  } = decision;
  const presentRiskCount = riskStratification.mainRecurrenceRiskFactors.filter(
    (f) => f.status === 'present'
  ).length;

  const relevantProcedures = procedureEvaluations.filter((p) => p.status !== 'not_supported');
  const displayedProcedures =
    matrixFilter === 'all' || relevantProcedures.length === 0
      ? procedureEvaluations
      : relevantProcedures;

  const statusCounts = procedureEvaluations.reduce(
    (acc, item) => {
      acc[item.status] += 1;
      return acc;
    },
    {
      supported: 0,
      conditional: 0,
      alternative: 0,
      insufficient_data: 0,
      contraindicated: 0,
      not_supported: 0,
    } as Record<ProcedureEvaluationStatus, number>
  );

  return (
    <div className="space-y-4">
      {/* Urgent Interruption Banner (Rendered before any elective recommendation) */}
      {urgentTriage.isUrgent && (
        <div className="p-4 rounded-[var(--ot-radius-card)] border border-red-400 dark:border-red-800/80 bg-red-50 dark:bg-red-950/40 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wide text-red-900 dark:text-red-200">
                {urgentTriage.bannerTitleCs}
              </div>
              <p className="text-xs text-red-900 dark:text-red-200/90 leading-relaxed">
                {urgentTriage.bannerSummaryCs}
              </p>
            </div>
          </div>
          <div className="divide-y divide-red-200/80 dark:divide-red-800/60 border-t border-red-200 dark:border-red-800/60 pt-1.5">
            {urgentTriage.detectedConditions.map((cond) => (
              <div key={cond.id} className="py-1.5 text-xs space-y-0.5">
                <div className="font-semibold text-red-950 dark:text-red-100">{cond.labelCs}</div>
                <div className="text-red-900 dark:text-red-200/90">{cond.clinicalReasonCs}</div>
                <div className="font-medium text-red-950 dark:text-red-100">
                  Akutní postup: {cond.immediateActionCs}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stage 1 Clinical Phenotype Classification */}
      <div className="ot-card p-3.5 sm:p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-medium text-[var(--ot-text-muted)]">
            1. Krok – Klasifikace klinického fenotypu (Dejour 2025 / ESSKA 2024)
          </div>
          <span className="text-xs font-semibold text-[var(--ot-accent-blue)]">
            {phenotype.shortBadgeCs}
          </span>
        </div>
        <div className="font-display text-sm font-bold text-[var(--ot-text-primary)]">
          {phenotype.labelCs}
        </div>
        <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
          {phenotype.rationaleCs}
        </p>
        {phenotype.morphologyOnlyWarningCs && (
          <div className="flex items-start gap-2 rounded-[var(--ot-radius-control)] border border-amber-200 dark:border-amber-800/60 bg-amber-50/75 dark:bg-amber-950/30 px-2.5 py-2 text-xs text-amber-950 dark:text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>{phenotype.morphologyOnlyWarningCs}</span>
          </div>
        )}
      </div>

      {/* Primary Strategy Summary */}
      <div className={`p-4 sm:p-5 rounded-[var(--ot-radius-card)] border ${theme.container}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className={`text-xs font-semibold flex items-center gap-1.5 ${theme.urgencyText}`}>
              <StrategyIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{decision.urgencyLabelCs}</span>
            </div>
            <h2 className={`font-display text-lg font-bold leading-snug ${theme.titleText}`}>
              {decision.strategyLabelCs}
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--ot-surface-card)] border border-[var(--ot-border-strong)] text-[var(--ot-text-primary)] rounded-[var(--ot-radius-control)] hover:bg-[var(--ot-surface-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[var(--ot-accent-blue)]" />
            <span>Ambulantní report</span>
          </button>
        </div>

        <p className="mt-2.5 text-[13px] text-[var(--ot-text-secondary)] leading-relaxed">
          {decision.summaryCs}
        </p>

        <div className="mt-3.5 pt-3 border-t border-[var(--ot-border-hairline)] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <div className="text-[11px] text-[var(--ot-text-muted)]">
              {riskStratification.pissApplicable
                ? 'Validované PISS (1. luxace)'
                : 'Skóre PISS (Balcarek 2014)'}
            </div>
            {riskStratification.pissApplicable && riskStratification.pissEnabled ? (
              <div className="font-mono-tabular text-sm font-semibold text-[var(--ot-text-primary)] mt-0.5">
                {riskStratification.pissScore} / {riskStratification.pissMaxScore} bodů
              </div>
            ) : (
              <div className="text-xs font-semibold text-[var(--ot-text-secondary)] mt-0.5">
                {riskStratification.pissApplicable ? 'Neaktivováno' : 'Neaplikuje se'}
              </div>
            )}
          </div>
          <div>
            <div className="text-[11px] text-[var(--ot-text-muted)]">Hlavní rizikové faktory</div>
            <div className="font-mono-tabular text-sm font-semibold text-[var(--ot-text-primary)] mt-0.5">
              {presentRiskCount} / {riskStratification.mainRecurrenceRiskFactors.length} přítomny
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--ot-text-muted)]">
              Klinická kohorta &amp; stratifikace
            </div>
            <div className="text-xs font-semibold text-[var(--ot-text-primary)] mt-0.5">
              {riskStratification.pissApplicable && riskStratification.pissEnabled
                ? riskStratification.riskTier === 'high'
                  ? 'Vyšší riziko recidivy (PISS ≥ 4)'
                  : riskStratification.riskTier === 'moderate'
                  ? 'Střední riziko (PISS 2–3)'
                  : 'Nízké riziko (PISS 0–1)'
                : phenotype.phenotypeId === 'first_time_dislocation'
                ? 'Kohorta 1. luxace (kvalitativní posouzení)'
                : phenotype.phenotypeId === 'painful_patellar_syndrome' ||
                  phenotype.phenotypeId === 'potential_patellar_instability'
                ? 'Bez prokázané objektivní instability'
                : 'Recidivující / revizní OPI (mimo PISS kohortu)'}
            </div>
          </div>
        </div>
        {riskStratification.pissInapplicabilityReasonCs && (
          <p className="mt-2 text-[11px] text-[var(--ot-text-muted)]">
            {riskStratification.pissInapplicabilityReasonCs}
          </p>
        )}
      </div>

      {/* 5-Category Therapeutic Algorithm Output (ESSKA 2024 + Dejour Menu à la carte) */}
      <div className="ot-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[var(--ot-accent-blue)] shrink-0" />
            <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              Terapeutický algoritmus (5 větví rozhodování)
            </h3>
          </div>
          <span className="text-[11px] text-[var(--ot-text-muted)]">
            ESSKA 2024 · Dejour menu à la carte · preference pacienta
          </span>
        </div>

        <div className="divide-y divide-[var(--ot-border-hairline)]">
          {therapeuticPlan.tracks.map((track) => {
            const st = trackStatusStyle(track.status);
            const citations = formatEvidenceCitations(track.evidenceIds);
            const showDetails = track.status !== 'not_indicated';
            return (
              <div key={track.id} className={`px-4 py-3 space-y-1.5 ${st.rowClass}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-xs font-semibold text-[var(--ot-text-primary)]">
                    {track.titleCs}
                  </h4>
                  <span className={`text-[11px] font-semibold whitespace-nowrap ${st.labelClass}`}>
                    {track.statusLabelCs}
                  </span>
                </div>
                <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                  {track.summaryCs}
                </p>
                {showDetails && (
                  <>
                    <p className="text-[11px] text-[var(--ot-text-muted)] leading-relaxed">
                      <span className="font-medium text-[var(--ot-text-secondary)]">
                        Zdůvodnění:{' '}
                      </span>
                      {track.rationaleCs}
                    </p>
                    {track.actionItemsCs.length > 0 && (
                      <ul className="space-y-0.5 text-[11px] text-[var(--ot-text-secondary)] list-disc pl-4">
                        {track.actionItemsCs.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                    {citations && (
                      <div className="flex items-start gap-1.5 pt-0.5 text-[11px] text-[var(--ot-text-muted)]">
                        <BookOpen className="w-3 h-3 shrink-0 mt-0.5 opacity-75" />
                        <span>Zdroje: {citations}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {therapeuticPlan.sharedDecisionNotesCs.length > 0 && (
          <div className="border-t border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] px-4 py-2.5 space-y-1">
            {therapeuticPlan.sharedDecisionNotesCs.map((note, idx) => (
              <div key={idx} className="text-[11px] text-[var(--ot-text-secondary)]">
                {note}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dual Osteochondral / Cartilage Lesion Assessment */}
      {therapeuticPlan.osteochondralAssessment.hasLesion && (
        <div className="ot-card p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--ot-accent-teal)] shrink-0" />
              <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
                Posouzení osteochondrální / chondrální léze
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-[var(--ot-accent-blue)]">
              {therapeuticPlan.osteochondralAssessment.strategyCs}
            </span>
          </div>
          <p className="text-xs font-medium text-[var(--ot-text-primary)]">
            {therapeuticPlan.osteochondralAssessment.lesionSummaryCs}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
            <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] space-y-1">
              <div className="text-[11px] font-semibold text-[var(--ot-text-primary)]">
                1. Samostatné ošetření chrupavky / fragmentu
              </div>
              <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                {therapeuticPlan.osteochondralAssessment.isolatedTreatmentNeedCs}
              </p>
            </div>
            <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] space-y-1">
              <div className="text-[11px] font-semibold text-[var(--ot-text-primary)]">
                2. Souběžná stabilizace pately (MPFL / alignment)
              </div>
              <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                {therapeuticPlan.osteochondralAssessment.concurrentStabilizationNeedCs}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-[var(--ot-text-muted)] leading-relaxed">
            {therapeuticPlan.osteochondralAssessment.rationaleCs}
          </p>
          <div className="flex items-start gap-1.5 text-[11px] text-[var(--ot-text-muted)]">
            <BookOpen className="w-3 h-3 shrink-0 mt-0.5 opacity-75" />
            <span>
              Zdroje: {formatEvidenceCitations(therapeuticPlan.osteochondralAssessment.evidenceIds)}
            </span>
          </div>
        </div>
      )}

      {/* Ambiguous / Conflicting Evidence Alternatives */}
      {therapeuticPlan.ambiguousEvidenceAlternatives.length > 0 && (
        <div className="ot-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              Alternativy při nejednoznačné nebo hraniční evidenci
            </h3>
            <span className="text-[11px] text-[var(--ot-text-muted)]">
              Sdílené rozhodnutí bez umělého vynucení jediné volby
            </span>
          </div>
          <div className="divide-y divide-[var(--ot-border-hairline)]">
            {therapeuticPlan.ambiguousEvidenceAlternatives.map((alt) => (
              <div key={alt.id} className="p-3.5 space-y-2 text-xs">
                <div className="font-semibold text-[var(--ot-text-primary)]">{alt.topicCs}</div>
                <p className="text-[11px] text-[var(--ot-text-muted)] leading-relaxed">
                  {alt.clinicalContextCs}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-2 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]">
                    <div className="text-[11px] font-semibold text-[var(--ot-accent-teal-dark)]">
                      Možnost A
                    </div>
                    <div className="text-xs text-[var(--ot-text-secondary)] mt-0.5">
                      {alt.optionACs}
                    </div>
                  </div>
                  <div className="p-2 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]">
                    <div className="text-[11px] font-semibold text-[var(--ot-accent-blue)]">
                      Možnost B
                    </div>
                    <div className="text-xs text-[var(--ot-text-secondary)] mt-0.5">
                      {alt.optionBCs}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-1.5 text-[11px] text-[var(--ot-text-muted)]">
                  <BookOpen className="w-3 h-3 shrink-0 mt-0.5 opacity-75" />
                  <span>Zdroje: {formatEvidenceCitations(alt.evidenceIds)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main 7 Recurrence Risk Factors Evaluation */}
      <div className="ot-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
            Hlavní rizikové faktory recidivy (7 domén)
          </h3>
          <span className="text-[11px] text-[var(--ot-text-muted)]">
            Kvalitativní stratifikace bez nevalidovaných % odhadů
          </span>
        </div>
        <div className="divide-y divide-[var(--ot-border-hairline)]">
          {riskStratification.mainRecurrenceRiskFactors.map((rf) => {
            const rfStatusText =
              rf.status === 'present'
                ? 'Přítomen'
                : rf.status === 'borderline'
                ? 'Hraniční'
                : rf.status === 'unknown'
                ? 'Neznámo / chybí'
                : 'Nepřítomen';
            const rfStatusColor =
              rf.status === 'present'
                ? 'text-red-700 dark:text-red-400'
                : rf.status === 'borderline'
                ? 'text-amber-700 dark:text-amber-300'
                : rf.status === 'unknown'
                ? 'text-[var(--ot-text-muted)]'
                : 'text-[var(--ot-accent-teal-dark)]';
            return (
              <div key={rf.id} className="px-4 py-2.5 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-medium text-[var(--ot-text-primary)]">
                    {rf.labelCs}{' '}
                    <span className="font-mono-tabular font-normal text-[var(--ot-text-muted)]">
                      ({rf.valueSummaryCs})
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--ot-text-secondary)]">
                    {rf.clinicalImpactCs}
                  </div>
                  <div className="text-[11px] text-[var(--ot-text-muted)]">
                    {rf.cohortApplicabilityNoteCs}
                  </div>
                </div>
                <span className={`font-semibold whitespace-nowrap shrink-0 ${rfStatusColor}`}>
                  {rfStatusText}
                </span>
              </div>
            );
          })}
        </div>
        {riskStratification.prognosticStudyContext && (
          <div className="border-t border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] px-4 py-3 space-y-2 text-[11px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] space-y-1">
                <div className="font-semibold text-[var(--ot-text-primary)]">
                  Recidiva po 1. luxaci (Huntington 2020)
                </div>
                <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                  {riskStratification.prognosticStudyContext.firstTimeDislocationMetaCs}
                </p>
              </div>
              <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] space-y-1">
                <div className="font-semibold text-[var(--ot-text-primary)]">
                  Vhodnost izolované MPFL (Dandu 2025 &amp; PMID 33954219)
                </div>
                <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                  {riskStratification.prognosticStudyContext.isolatedMpflPredictorsCs}
                </p>
              </div>
            </div>
            <div
              className={`p-2 rounded-[var(--ot-radius-control)] border ${
                riskStratification.prognosticStudyContext.isolatedMpflNeedsThoroughCombinedReview
                  ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                  : 'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] text-[var(--ot-text-secondary)]'
              }`}
            >
              <span className="font-semibold">Posouzení izolované MPFL: </span>
              {riskStratification.prognosticStudyContext.isolatedMpflReviewSummaryCs}
            </div>
            <p className="text-[var(--ot-text-muted)] leading-relaxed">
              {riskStratification.prognosticStudyContext.oddsRatioStatisticalGuardrailCs}
            </p>
          </div>
        )}
      </div>

      {/* 3-Cohort Clinical Outcome Separation */}
      <div className="ot-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--ot-accent-blue)] shrink-0" />
            <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              Oddělení výsledků podle populace a typu důkazů
            </h3>
          </div>
          <span className="text-[11px] text-[var(--ot-text-muted)]">
            Klinické výsledky před radiologickou normalizací · bez přenosu mezi kohortami
          </span>
        </div>
        <div className="divide-y divide-[var(--ot-border-hairline)]">
          {decision.populationOutcomes.map((pop) => (
            <div
              key={pop.cohortId}
              className={`px-4 py-3 space-y-1.5 text-xs ${
                pop.relevanceForCurrentCase === 'primary_applicable'
                  ? 'bg-sky-50/40 dark:bg-sky-950/20'
                  : 'bg-[var(--ot-surface-card)]'
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-[var(--ot-text-primary)]">{pop.titleCs}</span>
                <span
                  className={`text-[11px] font-semibold ${
                    pop.relevanceForCurrentCase === 'primary_applicable'
                      ? 'text-[var(--ot-accent-teal-dark)]'
                      : 'text-[var(--ot-text-muted)]'
                  }`}
                >
                  {pop.relevanceLabelCs}
                </span>
              </div>
              <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                {pop.clinicalOutcomesSummaryCs}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="text-[var(--ot-text-muted)]">
                  <span className="font-semibold text-[var(--ot-text-primary)]">
                    Rizikové faktory kohorty:{' '}
                  </span>
                  {pop.applicableRiskFactorsCs.join(' · ')}
                </div>
                <div className="text-[var(--ot-text-muted)]">
                  <span className="font-semibold text-[var(--ot-text-primary)]">
                    Původ důkazů:{' '}
                  </span>
                  {pop.evidenceBasisLabelCs}
                </div>
              </div>
              <div className="text-[11px] text-amber-800 dark:text-amber-300">
                <span className="font-semibold">Zákaz přenosu: </span>
                {pop.nonTransferWarningCs}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Clinical Alerts & Workup Gaps */}
      {(decision.clinicalAlertsCs.length > 0 ||
        decision.diagnosticWorkupGapsCs.length > 0) && (
        <div className="ot-card p-3.5 space-y-2.5">
          {decision.clinicalAlertsCs.map((alert, idx) => (
            <div
              key={`alert-${idx}`}
              className="flex items-start gap-2 text-xs text-red-900 dark:text-red-200"
            >
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <span>{alert}</span>
            </div>
          ))}
          {decision.diagnosticWorkupGapsCs.map((gap, idx) => (
            <div
              key={`gap-${idx}`}
              className="flex items-start gap-2 text-xs text-[var(--ot-text-secondary)]"
            >
              <Info className="w-4 h-4 text-[var(--ot-accent-blue)] shrink-0 mt-0.5" />
              <span>{gap}</span>
            </div>
          ))}
        </div>
      )}

      {/* Combined Deformity Biomechanical Interaction Assessment */}
      {combinedDeformityAssessment.hasCombinedDeformities && (
        <div className="ot-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[var(--ot-accent-teal-dark)] shrink-0" />
              <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
                Posouzení kombinovaných deformit a interakcí výkonů
              </h3>
            </div>
            <span className="text-[11px] font-medium text-[var(--ot-text-muted)]">
              {combinedDeformityAssessment.activeDriversCount} odchylky · bez mechanického sčítání
            </span>
          </div>

          <div className="p-4 space-y-3">
            <p className="text-xs font-medium text-[var(--ot-text-primary)] leading-relaxed">
              {combinedDeformityAssessment.summaryCs}
            </p>
            <p className="text-[11px] text-[var(--ot-text-muted)] leading-relaxed">
              {combinedDeformityAssessment.noMechanicalStackingPrincipleCs}
            </p>

            {combinedDeformityAssessment.overlappingCorrectionWarningsCs.length > 0 && (
              <div className="rounded-[var(--ot-radius-control)] border border-amber-300 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/35 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                  <span>Upozornění na překrývající se mechanismus a riziko nadbytečné korekce</span>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
                  {combinedDeformityAssessment.overlappingCorrectionWarningsCs.map((warn, idx) => (
                    <li key={idx}>{warn}</li>
                  ))}
                </ul>
              </div>
            )}

            {combinedDeformityAssessment.interactions.length > 0 && (
              <div className="divide-y divide-[var(--ot-border-hairline)] border border-[var(--ot-border-hairline)] rounded-[var(--ot-radius-control)] overflow-hidden">
                {combinedDeformityAssessment.interactions.map((inter) => {
                  const citations = formatEvidenceCitations(inter.evidenceIds);
                  return (
                    <div
                      key={inter.id}
                      className="p-3 space-y-1.5 text-xs bg-[var(--ot-surface-subtle)]"
                    >
                      <div className="font-semibold text-[var(--ot-text-primary)]">
                        {inter.mechanismCs}
                      </div>
                      <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                        {inter.interactionExplanationCs}
                      </p>
                      <p className="text-[11px] text-amber-900 dark:text-amber-300 leading-relaxed">
                        <span className="font-semibold">Riziko nadbytečné korekce: </span>
                        {inter.overcorrectionRiskCs}
                      </p>
                      <p className="text-[11px] text-[var(--ot-accent-blue)] leading-relaxed">
                        <span className="font-semibold">Doporučený postup: </span>
                        {inter.sequencingRecommendationCs}
                      </p>
                      {citations && (
                        <div className="flex items-start gap-1.5 text-[11px] text-[var(--ot-text-muted)]">
                          <BookOpen className="w-3 h-3 shrink-0 mt-0.5 opacity-75" />
                          <span>Zdroje: {citations}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="text-[11px] text-[var(--ot-text-muted)] pt-1 border-t border-[var(--ot-border-hairline)]">
              {combinedDeformityAssessment.surgeonDecisionDisclaimerCs}
            </div>
          </div>
        </div>
      )}

      {/* Recommended Surgical Procedures */}
      <div className="ot-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)] flex items-center justify-between gap-4">
          <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
            Doporučené operační výkony
          </h3>
          <span className="font-mono-tabular text-xs text-[var(--ot-text-muted)]">
            {decision.recommendedProcedures.length}{' '}
            {decision.recommendedProcedures.length === 1
              ? 'výkon'
              : decision.recommendedProcedures.length >= 2 &&
                decision.recommendedProcedures.length <= 4
              ? 'výkony'
              : 'výkonů'}
          </span>
        </div>

        {decision.recommendedProcedures.length === 0 ? (
          decision.strategy === 'urgent_acute_evaluation' ? (
            <div className="p-4 flex items-start gap-2.5 text-xs text-red-900 dark:text-red-200 bg-red-50/40 dark:bg-red-950/25">
              <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-red-950 dark:text-red-100">
                  Elektivní operační algoritmus je přerušen akutním stavem
                </div>
                <p className="text-red-900 dark:text-red-200/90 mt-0.5">
                  Nejprve je nutné akutní ortopedické vyšetření a vyřešení urgentní traumatické
                  komplikace; teprve poté lze plánovat elektivní stabilizaci pately.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 flex items-start gap-2.5 text-xs text-[var(--ot-text-secondary)]">
              <CheckCircle2 className="w-4 h-4 text-[var(--ot-accent-teal)] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[var(--ot-text-primary)]">
                  Operační výkon není v tuto chvíli primárně indikován
                </div>
                <p className="text-[var(--ot-text-muted)] mt-0.5">
                  Doporučen strukturovaný konzervativní postup s klinickou kontrolou za 6–12 týdnů.
                </p>
              </div>
            </div>
          )
        ) : (
          <div className="divide-y divide-[var(--ot-border-hairline)]">
            {decision.recommendedProcedures.map((proc) => {
              const s = strengthLabel(proc.strength);
              const citations = formatEvidenceCitations(proc.evidenceIds);
              const plan = proc.surgicalPlan;
              const isPlanExpanded = Boolean(expandedPlanIds[proc.procedureId]);
              return (
                <div key={proc.procedureId} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className={`text-[11px] font-semibold ${s.color}`}>{s.label}</div>
                      <h4 className="text-[13px] font-semibold text-[var(--ot-text-primary)]">
                        {proc.nameCs}
                      </h4>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {plan && (
                        <button
                          type="button"
                          onClick={() => toggleExpandedPlan(proc.procedureId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] text-[var(--ot-accent-blue)] rounded-[var(--ot-radius-control)] hover:opacity-85 transition-opacity cursor-pointer"
                        >
                          <span>{isPlanExpanded ? 'Skrýt operační plán' : 'Operační plán'}</span>
                          {isPlanExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onInspectProcedure(proc.procedureId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ot-accent-blue)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Detail techniky</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                    {proc.rationaleCs}
                  </p>
                  {proc.isBonyCorrection &&
                    proc.bonyCorrectionEvidenceLabelCs &&
                    proc.bonyCorrectionJustificationCs && (
                      <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] px-2.5 py-2 text-[11px] text-[var(--ot-text-secondary)] space-y-0.5">
                        <div className="font-semibold text-[var(--ot-text-primary)]">
                          {proc.bonyCorrectionEvidenceLabelCs}
                        </div>
                        <p className="leading-relaxed">
                          <span className="font-medium text-[var(--ot-text-primary)]">
                            Samostatné zdůvodnění kostní korekce:{' '}
                          </span>
                          {proc.bonyCorrectionJustificationCs}
                        </p>
                      </div>
                    )}
                  <p className="text-[11px] text-[var(--ot-text-muted)]">
                    Technická poznámka: {proc.technicalNotesCs}
                  </p>
                  {citations && (
                    <div className="flex items-start gap-1.5 text-[11px] text-[var(--ot-text-muted)]">
                      <BookOpen className="w-3 h-3 shrink-0 mt-0.5 opacity-75" />
                      <span>Zdroje: {citations}</span>
                    </div>
                  )}

                  {plan && isPlanExpanded && (
                    <div className="mt-2 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] p-3.5 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ot-border-hairline)] pb-2">
                        <span className="font-display text-xs font-bold text-[var(--ot-text-primary)]">
                          Strukturovaný operační plán – {proc.shortNameCs}
                        </span>
                        <span className="text-[11px] text-[var(--ot-text-muted)]">
                          Plánovací rámec bez paušálních mm/° výpočtů
                        </span>
                      </div>

                      {plan.mpflBiomechanicsCs && (
                        <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] p-2.5 text-[11px] text-[var(--ot-text-secondary)] leading-relaxed">
                          <span className="font-semibold text-[var(--ot-accent-blue)]">
                            Schöttleho bod, izometrie, napětí a riziko malpozice tunelu:{' '}
                          </span>
                          {plan.mpflBiomechanicsCs}
                        </div>
                      )}

                      {plan.ttoDirectionAndGoalCs && (
                        <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-teal-border)] bg-[var(--ot-accent-teal-soft)] p-2.5 text-[11px] text-[var(--ot-text-secondary)] leading-relaxed">
                          <span className="font-semibold text-[var(--ot-accent-teal-dark)]">
                            Směr korekce a biomechanický cíl TTO:{' '}
                          </span>
                          {plan.ttoDirectionAndGoalCs}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-[var(--ot-text-secondary)]">
                        <div className="space-y-2">
                          <div>
                            <div className="font-semibold text-[var(--ot-text-primary)]">
                              1. Vhodné technické varianty
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                              {plan.technicalVariantsCs.map((v, i) => (
                                <li key={i}>{v}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-[var(--ot-text-primary)]">
                              2. Anatomický cíl
                            </div>
                            <p className="mt-0.5 leading-relaxed">{plan.anatomicalTargetCs}</p>
                          </div>
                          <div>
                            <div className="font-semibold text-[var(--ot-text-primary)]">
                              3. Princip provedení
                            </div>
                            <p className="mt-0.5 leading-relaxed">{plan.executionPrincipleCs}</p>
                          </div>
                          <div>
                            <div className="font-semibold text-[var(--ot-text-primary)]">
                              4. Možnosti fixace
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                              {plan.fixationOptionsCs.map((f, i) => (
                                <li key={i}>{f}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div>
                            <div className="font-semibold text-amber-800 dark:text-amber-300">
                              5. Důležitá anatomická rizika
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                              {plan.anatomicalRisksCs.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-red-700 dark:text-red-400">
                              6. Kontraindikace
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                              {plan.contraindicationsCs.map((c, i) => (
                                <li key={i}>{c}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-amber-800 dark:text-amber-300">
                              7. Hlavní komplikace
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                              {plan.mainComplicationsCs.map((comp, i) => (
                                <li key={i}>{comp}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-[var(--ot-accent-blue)]">
                              8. Alternativy
                            </div>
                            <p className="mt-0.5 leading-relaxed">{plan.alternativesCs}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 border-t border-[var(--ot-border-hairline)] pt-2 text-[11px] text-[var(--ot-text-muted)]">
                        <div>
                          <span className="font-semibold text-[var(--ot-text-primary)]">
                            Porovnání technik / evidence:{' '}
                          </span>
                          {plan.techniqueSuperiorityNoteCs}
                        </div>
                        <div>
                          <span className="font-semibold text-[var(--ot-text-primary)]">
                            Omezení plánování:{' '}
                          </span>
                          {plan.planningLimitsNoteCs}
                        </div>
                        <div className="font-semibold text-[var(--ot-text-primary)]">
                          {plan.surgeonAuthorityDisclaimerCs}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {decision.contraindicatedProcedures.length > 0 && (
          <div className="border-t border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] px-4 py-3 space-y-2">
            <div className="text-[11px] font-semibold text-red-700 dark:text-red-400">
              Kontraindikované nebo nevhodné postupy
            </div>
            <div className="space-y-1.5">
              {decision.contraindicatedProcedures.map((proc) => (
                <div
                  key={proc.procedureId}
                  className="flex items-start gap-2 text-xs text-[var(--ot-text-secondary)]"
                >
                  <XCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-[var(--ot-text-primary)]">
                      {proc.shortNameCs}:{' '}
                    </span>
                    <span>{proc.rationaleCs}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 16-Procedure 6-State Cause-Based Surgical Matrix */}
      <div className="ot-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              Výběr a posouzení chirurgických výkonů (16 technik)
            </h3>
            <p className="text-[11px] text-[var(--ot-text-muted)] mt-0.5">
              Samostatně i v kombinacích dle konkrétní klinické a anatomické příčiny (číselný práh sám o sobě operaci neindikuje)
            </p>
          </div>
          <div className="flex items-center gap-1 ot-well p-0.5">
            <button
              type="button"
              onClick={() => setMatrixFilter('relevant')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-[5px] transition-colors cursor-pointer ${
                matrixFilter === 'relevant'
                  ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                  : 'text-[var(--ot-text-muted)] hover:text-[var(--ot-text-primary)] border border-transparent'
              }`}
            >
              Aktivní &amp; kontraindikované ({relevantProcedures.length})
            </button>
            <button
              type="button"
              onClick={() => setMatrixFilter('all')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-[5px] transition-colors cursor-pointer ${
                matrixFilter === 'all'
                  ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                  : 'text-[var(--ot-text-muted)] hover:text-[var(--ot-text-primary)] border border-transparent'
              }`}
            >
              Všech 16 výkonů
            </button>
          </div>
        </div>

        <div className="px-4 py-2 bg-[var(--ot-surface-subtle)] border-b border-[var(--ot-border-hairline)] flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono-tabular text-[var(--ot-text-muted)]">
          <span className="text-[var(--ot-accent-teal-dark)]">
            Podporováno: {statusCounts.supported}
          </span>
          <span className="text-amber-800 dark:text-amber-300">
            Podmíněně: {statusCounts.conditional}
          </span>
          <span className="text-[var(--ot-accent-blue)]">
            Alternativní: {statusCounts.alternative}
          </span>
          <span className="text-amber-900 dark:text-amber-200">
            Doplnit údaje: {statusCounts.insufficient_data}
          </span>
          <span className="text-red-700 dark:text-red-400">
            Kontraindikováno: {statusCounts.contraindicated}
          </span>
          <span className="text-[var(--ot-text-muted)]">
            Nepodpořeno: {statusCounts.not_supported}
          </span>
        </div>

        <div className="divide-y divide-[var(--ot-border-hairline)]">
          {displayedProcedures.map((item) => {
            const st = procedureEvalStyle(item.status);
            const showFull =
              item.status !== 'not_supported' || Boolean(expandedProcIds[item.procedureId]);
            return (
              <div key={item.procedureId} className={`px-4 py-3 space-y-2 ${st.rowClass}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h4 className="text-[13px] font-semibold text-[var(--ot-text-primary)]">
                        {item.nameCs}
                      </h4>
                      <span className={`text-[11px] font-semibold whitespace-nowrap ${st.labelClass}`}>
                        {item.statusLabelCs}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ot-text-muted)]">
                      <span className="font-medium text-[var(--ot-text-secondary)]">
                        Klinická příčina:{' '}
                      </span>
                      {item.clinicalCauseCs}
                      <span className="mx-1.5 text-[var(--ot-border-strong)]">|</span>
                      <span className="font-medium text-[var(--ot-text-secondary)]">
                        Anatomická příčina:{' '}
                      </span>
                      {item.anatomicalCauseCs}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {item.status === 'not_supported' && (
                      <button
                        type="button"
                        onClick={() => toggleExpandedProc(item.procedureId)}
                        className="text-[11px] font-medium text-[var(--ot-text-muted)] hover:text-[var(--ot-text-primary)] cursor-pointer"
                      >
                        {showFull ? 'Skrýt detail' : 'Zobrazit detail'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectProcedure(item.procedureId)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer"
                    >
                      <span>Katalog</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
                  {item.rationaleCs}
                </p>

                {item.isBonyCorrection &&
                  item.bonyCorrectionEvidenceLabelCs &&
                  item.bonyCorrectionJustificationCs &&
                  (item.status === 'supported' ||
                    item.status === 'conditional' ||
                    item.status === 'alternative' ||
                    showFull) && (
                    <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] px-2.5 py-1.5 text-[11px] text-[var(--ot-text-secondary)] space-y-0.5">
                      <div className="font-semibold text-[var(--ot-text-primary)]">
                        {item.bonyCorrectionEvidenceLabelCs}
                      </div>
                      <p className="leading-relaxed">
                        <span className="font-medium text-[var(--ot-text-primary)]">
                          Zdůvodnění kostní korekce:{' '}
                        </span>
                        {item.bonyCorrectionJustificationCs}
                      </p>
                    </div>
                  )}

                {item.missingDataCs && (
                  <div className="text-[11px] font-medium text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 rounded-[var(--ot-radius-control)] px-2.5 py-1.5">
                    Chybějící údaje nutné k posouzení: {item.missingDataCs}
                  </div>
                )}

                {showFull && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px] text-[var(--ot-text-secondary)]">
                    <div className="p-2 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] space-y-1">
                      <div>
                        <span className="font-semibold text-[var(--ot-text-primary)]">
                          Role / kombinace:{' '}
                        </span>
                        {item.combinationRoleCs}
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--ot-text-primary)]">
                          Mechanismus přínosu:{' '}
                        </span>
                        {item.expectedBenefitMechanismCs}
                      </div>
                    </div>
                    <div className="p-2 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] space-y-1">
                      <div>
                        <span className="font-semibold text-amber-800 dark:text-amber-300">
                          Hlavní rizika:{' '}
                        </span>
                        {item.mainRisksCs.join('; ')}
                      </div>
                      <div>
                        <span className="font-semibold text-red-700 dark:text-red-400">
                          Kontraindikace:{' '}
                        </span>
                        {item.contraindicationsCs.join('; ')}
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--ot-accent-blue)]">
                          Alternativa:{' '}
                        </span>
                        {item.alternativeCs}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Anatomical Biomechanical Matrix */}
      <div className="ot-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--ot-border-hairline)]">
          <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
            Anatomický profil pacienta
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] text-[11px] font-medium text-[var(--ot-text-muted)]">
                <th className="py-2 px-4">Parametr</th>
                <th className="py-2 px-3">Hodnota</th>
                <th className="py-2 px-4 text-right">Stav</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ot-border-hairline)] text-xs">
              {decision.anatomicalFactors.map((factor) => {
                const st = factorStatusDisplay(factor.status);
                return (
                  <tr key={factor.id} className="hover:bg-[var(--ot-surface-subtle)]">
                    <td className="py-2 px-4">
                      <div className="font-medium text-[var(--ot-text-primary)]">
                        {factor.labelCs}
                      </div>
                      <div className="text-[11px] text-[var(--ot-text-muted)]">
                        {factor.driverSummaryCs}
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono-tabular text-[var(--ot-text-secondary)] whitespace-nowrap align-top">
                      {factor.measuredValueCs}
                    </td>
                    <td
                      className={`py-2 px-4 text-right font-medium whitespace-nowrap align-top ${st.color}`}
                    >
                      {st.label}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Structured Conservative / Rehabilitation Protocol */}
      <div className="ot-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
            {decision.conservativeProtocol.prehabOrRehabTitleCs}
          </h3>
          <span className="text-[11px] font-medium text-[var(--ot-accent-teal-dark)]">
            {decision.conservativeProtocol.indicatedAsPrimary
              ? 'Primární léčebný plán'
              : 'Doplňkový / předoperační rámec'}
          </span>
        </div>

        <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed">
          {decision.conservativeProtocol.immobilizationCs}
        </p>

        {/* Main Goals */}
        <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] space-y-1">
          <div className="text-[11px] font-semibold text-[var(--ot-text-primary)]">
            Hlavní cíle rehabilitace
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-xs text-[var(--ot-text-secondary)]">
            {decision.conservativeProtocol.mainGoalsCs.map((goal, idx) => (
              <li key={idx}>{goal}</li>
            ))}
          </ul>
        </div>

        {/* Phases with Goals & Progression Criteria */}
        <div className="divide-y divide-[var(--ot-border-hairline)] border-t border-[var(--ot-border-hairline)] pt-1">
          {decision.conservativeProtocol.phasesCs.map((phase) => (
            <div key={phase.phase} className="py-2 space-y-1">
              <div className="text-xs font-semibold text-[var(--ot-text-primary)]">
                {phase.phase}
              </div>
              <div className="text-[11px] text-[var(--ot-text-secondary)]">
                <span className="font-medium text-[var(--ot-text-primary)]">Cíl: </span>
                {phase.goalsCs}
              </div>
              <div className="text-xs text-[var(--ot-text-muted)]">{phase.exercisesCs}</div>
              <div className="text-[11px] text-[var(--ot-accent-teal-dark)]">
                <span className="font-semibold">Kritérium progrese: </span>
                {phase.progressionCriteriaCs}
              </div>
            </div>
          ))}
        </div>

        {/* Overall Progression & Reassessment Triggers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] space-y-1">
            <div className="text-[11px] font-semibold text-[var(--ot-text-primary)]">
              Kritéria pro progresi a návrat ke sportu
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[var(--ot-text-secondary)]">
              {decision.conservativeProtocol.progressionCriteriaCs.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
              {decision.conservativeProtocol.returnToSportCriteriaCs.map((item, idx) => (
                <li key={`rts-${idx}`}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/30 space-y-1">
            <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-300">
              Důvody přehodnocení léčby
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-950 dark:text-amber-100">
              {decision.conservativeProtocol.reassessmentReasonsCs.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex items-start gap-1.5 text-[11px] text-[var(--ot-text-muted)]">
          <BookOpen className="w-3 h-3 shrink-0 mt-0.5 opacity-75" />
          <span>Zdroje: {formatEvidenceCitations(decision.conservativeProtocol.evidenceIds)}</span>
        </div>
      </div>

      {/* Optional AI Explanation Layer */}
      <div className="ot-card p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              Konzultativní komentář (AI)
            </h3>
            <p className="text-[11px] text-[var(--ot-text-muted)] mt-0.5">
              Vysvětluje deterministický výstup PFTP; nevytváří vlastní indikace ani nemění pravidla.
            </p>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={onRequestAiExplanation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--ot-accent-teal-btn)] rounded-[var(--ot-radius-control)] hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Generuji vysvětlení...' : 'Vysvětlit klinickou rozvahu'}</span>
          </button>
        </div>

        {aiError && (
          <div className="p-3 rounded-[var(--ot-radius-control)] bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)] text-xs text-[var(--ot-text-secondary)]">
            {aiError}
          </div>
        )}

        {aiExplanation && (
          <div className="p-3.5 rounded-[var(--ot-radius-control)] bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)] text-xs text-[var(--ot-text-primary)] leading-relaxed whitespace-pre-line">
            {aiExplanation}
          </div>
        )}
      </div>
    </div>
  );
};
