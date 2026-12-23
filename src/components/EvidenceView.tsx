import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { EVIDENCE_DATABASE, getEvidenceList } from '../evidence/evidenceDb';
import { KNOWLEDGE_BASE_THRESHOLDS } from '../evidence/knowledgeBase';
import {
  filterEvidenceLibrary,
  getStudyTaxonomyTags,
  STUDY_PROCEDURE_LABELS,
  STUDY_TOPIC_LABELS,
} from '../evidence/studyLibraryFilter';
import {
  ClinicalDecisionResult,
  DecisionRuleRole,
  EvidenceSourceType,
  RuleVerificationStatus,
  StudyProcedureTag,
  StudyTopicTag,
} from '../models/clinical';

interface EvidenceViewProps {
  decision: ClinicalDecisionResult;
}

const SOURCE_TYPE_LABELS: Record<'all' | EvidenceSourceType, string> = {
  all: 'Všechny typy zdrojů',
  primary_study: 'Primární studie',
  systematic_review_meta: 'Systematický přehled / metaanalýza',
  expert_consensus: 'Expertní konsenzus / guideline',
  narrative_review: 'Přehledový článek',
};

const RULE_ROLE_LABELS: Record<'all' | DecisionRuleRole, string> = {
  all: 'Všechny role pravidel',
  diagnostic_threshold: '1. Diagnostická hranice',
  risk_factor: '2. Rizikový faktor',
  surgical_indication: '3. Operační indikace',
  safety_contraindication: 'Bezpečnostní kontraindikace',
};

const VERIFICATION_LABELS: Record<'all' | RuleVerificationStatus, string> = {
  all: 'Všechny stavy ověření',
  verified_active: 'Ověřené a aktivní',
  unverified_inactive: 'Neověřené (neaktivní)',
};

function ruleRoleLabel(role: DecisionRuleRole): { label: string; className: string } {
  switch (role) {
    case 'diagnostic_threshold':
      return { label: 'Diagnostická hranice', className: 'text-[var(--ot-accent-blue)]' };
    case 'risk_factor':
      return { label: 'Rizikový faktor', className: 'text-amber-700 dark:text-amber-300' };
    case 'surgical_indication':
      return { label: 'Operační indikace', className: 'text-[var(--ot-accent-teal-dark)]' };
    case 'safety_contraindication':
      return { label: 'Bezpečnostní kontraindikace', className: 'text-red-700 dark:text-red-400' };
  }
}

function sourceTypeColor(type: EvidenceSourceType): string {
  switch (type) {
    case 'primary_study':
      return 'text-[var(--ot-accent-blue)]';
    case 'systematic_review_meta':
      return 'text-[var(--ot-accent-teal-dark)]';
    case 'expert_consensus':
      return 'text-[var(--ot-text-primary)]';
    case 'narrative_review':
      return 'text-[var(--ot-text-muted)]';
  }
}

export const EvidenceView: React.FC<EvidenceViewProps> = ({ decision }) => {
  const allEvidence = useMemo(() => getEvidenceList(), []);
  const [ruleRoleFilter, setRuleRoleFilter] = useState<'all' | DecisionRuleRole>('all');
  const [verificationFilter, setVerificationFilter] = useState<
    'all' | RuleVerificationStatus
  >('all');
  const [onlyTriggeredRules, setOnlyTriggeredRules] = useState(false);
  const [expandedRuleIds, setExpandedRuleIds] = useState<Record<string, boolean>>({
    'PFTP-DIAG-002': true,
    'PFTP-IND-002': true,
  });

  const [topicFilter, setTopicFilter] = useState<'all' | StudyTopicTag>('all');
  const [procedureFilter, setProcedureFilter] = useState<'all' | StudyProcedureTag>('all');
  const [sourceTypeFilter, setSourceTypeFilter] = useState<'all' | EvidenceSourceType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRules = useMemo(() => {
    return decision.evaluatedRules.filter((rule) => {
      if (ruleRoleFilter !== 'all' && rule.ruleRole !== ruleRoleFilter) return false;
      if (verificationFilter !== 'all' && rule.verificationStatus !== verificationFilter)
        return false;
      if (onlyTriggeredRules && !rule.triggered) return false;
      return true;
    });
  }, [decision.evaluatedRules, ruleRoleFilter, verificationFilter, onlyTriggeredRules]);

  const toggleRuleExpand = (ruleId: string) => {
    setExpandedRuleIds((prev) => ({ ...prev, [ruleId]: !prev[ruleId] }));
  };

  const filteredEvidence = useMemo(
    () =>
      filterEvidenceLibrary(allEvidence, {
        topicFilter,
        procedureFilter,
        sourceTypeFilter,
        searchQuery,
      }),
    [allEvidence, topicFilter, procedureFilter, sourceTypeFilter, searchQuery]
  );

  const citedSet = useMemo(
    () => new Set(decision.referencedEvidenceIds),
    [decision.referencedEvidenceIds]
  );

  const verifiedRuleCount = useMemo(
    () =>
      decision.evaluatedRules.filter((r) => r.verificationStatus === 'verified_active').length,
    [decision.evaluatedRules]
  );
  const unverifiedRules = useMemo(
    () =>
      decision.evaluatedRules.filter((r) => r.verificationStatus === 'unverified_inactive'),
    [decision.evaluatedRules]
  );

  return (
    <div className="space-y-4">
      {/* 0. Governance, Unvalidated Tool Disclaimer, Unverified Rules & Verification Summary */}
      <section className="ot-card overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--ot-border-hairline)] bg-amber-50/70 dark:bg-amber-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[var(--ot-text-primary)]">
              Status validace, dokumentace pravidel a technická kontrola
            </h2>
            <span className="text-xs font-semibold text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700/70 bg-[var(--ot-surface-card)] px-2.5 py-1 rounded-[var(--ot-radius-control)]">
              Odborně nevalidovaný podpůrný nástroj
            </span>
          </div>
          <p className="text-xs text-[var(--ot-text-secondary)] mt-1.5 leading-relaxed">
            Tento software je{' '}
            <strong className="text-[var(--ot-text-primary)]">
              odborně nevalidovaný podpůrný rozhodovací nástroj
            </strong>
            . Automatické unit a integrační testy ověřují výpočty, jednotky, reprodukovatelnost a logickou konzistenci pravidel,{' '}
            <strong className="text-[var(--ot-text-primary)]">
              neprokazují však klinickou validitu ani bezpečnost v praxi
            </strong>
            .
          </p>
        </div>

        <div className="p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <div className="font-display font-semibold text-[var(--ot-text-primary)]">
              Rozsah rozhodovacích pravidel (v{decision.rulesDatabaseVersion})
            </div>
            <p className="text-[var(--ot-text-secondary)] leading-relaxed">
              Aktivní ověřená pravidla:{' '}
              <span className="font-mono-tabular font-semibold text-[var(--ot-text-primary)]">
                {verifiedRuleCount}
              </span>{' '}
              (diagnostické prahy <span className="font-mono-tabular">PFTP-DIAG-001–004</span>, rizika{' '}
              <span className="font-mono-tabular">PFTP-RISK-001–002</span>, indikace{' '}
              <span className="font-mono-tabular">PFTP-IND-001–004</span>, bezpečnostní pojistky{' '}
              <span className="font-mono-tabular">PFTP-SAFE-001–003</span>).
            </p>
            <p className="text-[var(--ot-text-muted)] leading-relaxed">
              Ochrana soukromí: Vstupní údaje pacienta existují pouze v dočasné paměti prohlížeče (bez trvalého ukládání klinických dat pacienta); volitelné AI vysvětlení se neukládá na server a neodesílá volnou poznámku; PDF export podporuje anonymizaci.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="font-display font-semibold text-red-800 dark:text-red-300">
              Seznam neověřených / neaktivních pravidel ({unverifiedRules.length})
            </div>
            <ul className="space-y-1 text-[var(--ot-text-secondary)]">
              {unverifiedRules.map((ur) => (
                <li key={ur.id} className="leading-snug">
                  <span className="font-mono-tabular font-semibold text-[var(--ot-text-primary)]">
                    {ur.id}
                  </span>
                  : {ur.titleCs}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-[var(--ot-text-muted)]">
              Všechna neověřená pravidla jsou v enginu trvale blokována a nemají vliv na doporučení.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="font-display font-semibold text-[var(--ot-text-primary)]">
              Pokrytí automatické kontroly (unit + integrační testy)
            </div>
            <p className="text-[var(--ot-text-secondary)] leading-relaxed">
              Testovací sada ověřuje minimálně{' '}
              <strong className="text-[var(--ot-text-primary)]">18 klinických scénářů</strong> (1. nekomplikovaná luxace, 1. luxace + OCF, izolované MPFL, patella alta, normální CDI + patol. SPE, izolované TT–TG, Dejour 3.0 typ 3, kombinace deformit, antetorze, valgum, otevřené fýzy, bolest bez instability, pokročilá OA, revizní MPFL, neměřitelný vs. nezadaný SA, CT vs. MRI TT–TG, hraniční hodnoty), výpočty, jednotky, reprodukovatelnost a odkazy{' '}
              <span className="font-mono-tabular">https://</span>.
            </p>
          </div>
        </div>
      </section>

      {/* 1. Versioned Medical Decision Rules Database */}
      <section className="ot-card overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--ot-border-hairline)] space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ot-text-primary)]">
                Verzovaná databáze klinických rozhodovacích pravidel
              </h2>
              <p className="text-xs text-[var(--ot-text-muted)] mt-0.5">
                Databáze v<span className="font-mono-tabular">{decision.rulesDatabaseVersion}</span>
                {' · '}Striktní oddělení diagnostické hranice, rizikového faktoru a operační indikace ·
                Neověřená pravidla jsou neaktivní · Bez smyšlených GRADE/procentuálních skórů
              </p>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[var(--ot-text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyTriggeredRules}
                onChange={(e) => setOnlyTriggeredRules(e.target.checked)}
                className="rounded border-[var(--ot-border-strong)] text-[var(--ot-accent-blue)] focus:ring-0"
              />
              <span>Pouze aktivovaná pro aktuální případ</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 ot-well p-1">
              {(Object.keys(RULE_ROLE_LABELS) as ('all' | DecisionRuleRole)[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRuleRoleFilter(role)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
                    ruleRoleFilter === role
                      ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                      : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                  }`}
                >
                  {RULE_ROLE_LABELS[role]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1 ot-well p-1">
              {(Object.keys(VERIFICATION_LABELS) as ('all' | RuleVerificationStatus)[]).map(
                (vs) => (
                  <button
                    key={vs}
                    type="button"
                    onClick={() => setVerificationFilter(vs)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
                      verificationFilter === vs
                        ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                        : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                    }`}
                  >
                    {VERIFICATION_LABELS[vs]}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        <div className="divide-y divide-[var(--ot-border-hairline)]">
          {filteredRules.length === 0 ? (
            <div className="p-5 text-xs text-[var(--ot-text-muted)]">
              Vybraným filtrům neodpovídá žádné rozhodovací pravidlo.
            </div>
          ) : (
            filteredRules.map((rule) => {
              const isExpanded = Boolean(expandedRuleIds[rule.id]);
              const roleMeta = ruleRoleLabel(rule.ruleRole);
              const isInactiveUnverified = rule.verificationStatus === 'unverified_inactive';
              return (
                <div
                  key={rule.id}
                  className={
                    isInactiveUnverified
                      ? 'bg-[var(--ot-surface-subtle)]'
                      : 'bg-[var(--ot-surface-card)]'
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggleRuleExpand(rule.id)}
                    aria-expanded={isExpanded}
                    className="w-full px-4 py-3 text-left flex flex-col lg:flex-row lg:items-center justify-between gap-2 hover:bg-[var(--ot-surface-subtle)] transition-colors cursor-pointer"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-[var(--ot-text-muted)] shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-[var(--ot-text-muted)] shrink-0" />
                        )}
                        <span className="font-mono-tabular font-semibold text-[var(--ot-text-primary)]">
                          {rule.id}
                        </span>
                        <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono-tabular text-[var(--ot-text-muted)]">
                          v{rule.version}
                        </span>
                        <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                          ·
                        </span>
                        <span className={`font-semibold ${roleMeta.className}`}>
                          {roleMeta.label}
                        </span>
                        <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={
                            isInactiveUnverified
                              ? 'font-semibold text-red-700 dark:text-red-400'
                              : rule.triggered
                              ? 'font-semibold text-[var(--ot-accent-teal-dark)]'
                              : 'text-[var(--ot-text-muted)]'
                          }
                        >
                          {isInactiveUnverified
                            ? 'Neověřené · NEAKTIVNÍ'
                            : rule.triggered
                            ? 'Ověřené · AKTIVOVÁNO pro případ'
                            : 'Ověřené · neaktivováno pro případ'}
                        </span>
                        <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono-tabular text-[var(--ot-text-muted)]">
                          Revize {rule.lastRevisedIso}
                        </span>
                      </div>
                      <div className="text-[13px] font-semibold text-[var(--ot-text-primary)] pl-5">
                        {rule.titleCs}
                      </div>
                    </div>

                    <div className="text-xs text-[var(--ot-text-secondary)] lg:max-w-md lg:text-right pl-5 lg:pl-0">
                      {rule.runtimeDetailCs}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-[var(--ot-border-hairline)] space-y-3 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Klinická oblast &amp; populace
                          </div>
                          <p className="text-[var(--ot-text-secondary)] mt-0.5">
                            {rule.clinicalDomainCs} · Populace: {rule.populationCs}
                          </p>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Vstupní parametry
                          </div>
                          <p className="text-[var(--ot-text-secondary)] mt-0.5 font-mono-tabular">
                            {rule.inputParametersCs.join(', ')}
                          </p>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Metodika měření
                          </div>
                          <p className="text-[var(--ot-text-secondary)] mt-0.5">
                            {rule.measurementMethodologyCs}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[var(--ot-border-hairline)]">
                        {(
                          [
                            {
                              key: 'diagnostic',
                              title: '1. Diagnostická evidence',
                              titleClass: 'text-[var(--ot-accent-blue)]',
                              domain: rule.evidenceDomains.diagnostic,
                            },
                            {
                              key: 'prognostic',
                              title: '2. Prognostická evidence',
                              titleClass: 'text-amber-800 dark:text-amber-300',
                              domain: rule.evidenceDomains.prognostic,
                            },
                            {
                              key: 'therapeutic',
                              title: '3. Terapeutická evidence',
                              titleClass: 'text-[var(--ot-accent-teal-dark)]',
                              domain: rule.evidenceDomains.therapeutic,
                            },
                          ] as const
                        ).map(({ key, title, titleClass, domain }) => (
                          <div
                            key={key}
                            className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] space-y-1"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className={`font-semibold ${titleClass}`}>{title}</span>
                              <span
                                className={`text-[11px] font-semibold ${
                                  !domain.applicable
                                    ? 'text-[var(--ot-text-muted)]'
                                    : domain.statusMet
                                    ? 'text-[var(--ot-accent-teal-dark)]'
                                    : 'text-[var(--ot-text-secondary)]'
                                }`}
                              >
                                {!domain.applicable
                                  ? 'Neaplikuje se'
                                  : domain.statusMet
                                  ? 'Splněno'
                                  : 'Nesplněno'}
                              </span>
                            </div>
                            <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                              {domain.summaryCs}
                            </p>
                            <div className="text-[11px] text-[var(--ot-text-muted)]">
                              <span className="font-semibold text-[var(--ot-text-primary)]">
                                Charakter dat:{' '}
                              </span>
                              {domain.evidenceBasisLabelCs}
                            </div>
                            <div className="text-[11px] text-[var(--ot-text-muted)]">
                              <span className="font-semibold text-[var(--ot-text-primary)]">
                                Kohorta:{' '}
                              </span>
                              {domain.validatedCohortLabelCs}
                            </div>
                            <div className="text-[11px] text-[var(--ot-text-muted)]">
                              <span className="font-semibold text-[var(--ot-text-primary)]">
                                Klinická priorita:{' '}
                              </span>
                              {domain.clinicalOutcomePriorityCs}
                            </div>
                            <div className="text-[11px] text-[var(--ot-text-muted)]">
                              <span className="font-semibold text-[var(--ot-text-secondary)]">
                                Omezení:{' '}
                              </span>
                              {domain.limitationCs}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[var(--ot-border-hairline)]">
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Aktivační podmínky
                          </div>
                          <p className="text-[var(--ot-text-secondary)] mt-0.5">
                            {rule.activationConditionsCs}
                          </p>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Vylučující podmínky
                          </div>
                          <ul className="text-[var(--ot-text-secondary)] mt-0.5 list-disc list-inside space-y-0.5">
                            {rule.exclusionConditionsCs.map((ex, i) => (
                              <li key={i}>{ex}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold text-red-700 dark:text-red-400">
                            Kontraindikace
                          </div>
                          <ul className="text-[var(--ot-text-secondary)] mt-0.5 list-disc list-inside space-y-0.5">
                            {rule.contraindicationsCs.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[var(--ot-border-hairline)]">
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Doporučený postup
                          </div>
                          <p className="text-[var(--ot-text-primary)] mt-0.5">
                            {rule.recommendedActionCs}
                          </p>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Klinické zdůvodnění
                          </div>
                          <p className="text-[var(--ot-text-secondary)] mt-0.5">
                            {rule.clinicalRationaleCs}
                          </p>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Alternativy
                          </div>
                          <ul className="text-[var(--ot-text-secondary)] mt-0.5 list-disc list-inside space-y-0.5">
                            {rule.alternativesCs.map((alt, i) => (
                              <li key={i}>{alt}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--ot-border-hairline)]">
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Kvalita evidence &amp; stav ověření
                          </div>
                          <p className="text-[var(--ot-text-secondary)] mt-0.5">
                            {rule.evidenceQualityCs}
                          </p>
                          <p className="text-[var(--ot-text-muted)] mt-1">
                            {rule.verificationNoteCs}
                          </p>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--ot-text-primary)]">
                            Omezení a rozporné výsledky
                          </div>
                          <p className="text-[var(--ot-text-secondary)] mt-0.5">
                            {rule.limitationsCs}
                          </p>
                          {rule.conflictingInterpretations.length > 0 && (
                            <div className="mt-2 space-y-2 pt-1.5 border-t border-[var(--ot-border-hairline)]">
                              {rule.conflictingInterpretations.map((conflict, idx) => (
                                <div key={idx} className="space-y-1">
                                  <div className="font-semibold text-amber-800 dark:text-amber-300">
                                    Rozpor v literatuře: {conflict.topicCs}
                                  </div>
                                  <p className="text-[var(--ot-text-secondary)]">
                                    <span className="font-semibold text-[var(--ot-text-primary)]">
                                      Interpretace A:{' '}
                                    </span>
                                    {conflict.interpretationACs}
                                  </p>
                                  <p className="text-[var(--ot-text-secondary)]">
                                    <span className="font-semibold text-[var(--ot-text-primary)]">
                                      Interpretace B:{' '}
                                    </span>
                                    {conflict.interpretationBCs}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--ot-border-hairline)]">
                        <div className="font-semibold text-[var(--ot-text-primary)] mb-1">
                          Odborné zdroje
                        </div>
                        <div className="space-y-1">
                          {rule.evidenceIds.map((evId) => {
                            const ev = EVIDENCE_DATABASE[evId];
                            if (!ev) return null;
                            return (
                              <div
                                key={evId}
                                className="flex flex-wrap items-center gap-1.5 text-[var(--ot-text-secondary)]"
                              >
                                <span className="font-medium text-[var(--ot-text-primary)]">
                                  {ev.authors}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">{ev.year}</span>
                                <span aria-hidden="true">·</span>
                                <span>{ev.title}</span>
                                <span aria-hidden="true">·</span>
                                <a
                                  href={ev.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-mono-tabular text-[var(--ot-accent-blue)] hover:underline"
                                >
                                  <span>{ev.pmidOrDoi ?? ev.url}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 2. Knowledge Base Threshold Synthesis Matrix */}
      <section className="ot-card overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--ot-border-hairline)]">
          <h2 className="font-display text-base font-bold text-[var(--ot-text-primary)]">
            Matice prahových hodnot a shody literatury
          </h2>
          <p className="text-xs text-[var(--ot-text-muted)] mt-0.5">
            Explicitní oddělení ověřených literárních prahů (primární studie, metaanalýzy, konsenzus) od vlastní operační logiky PFTP
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] text-[11px] font-medium text-[var(--ot-text-muted)]">
                <th className="py-2.5 px-4">Klinický parametr</th>
                <th className="py-2.5 px-3">Ověřený údaj / práh publikací</th>
                <th className="py-2.5 px-3">Typ zdroje &amp; míra shody</th>
                <th className="py-2.5 px-4">Interpretace v enginu PFTP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ot-border-hairline)] text-xs align-top">
              {KNOWLEDGE_BASE_THRESHOLDS.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--ot-surface-subtle)]">
                  <td className="py-3 px-4 font-semibold text-[var(--ot-text-primary)] min-w-[180px]">
                    {row.parameterCs}
                  </td>
                  <td className="py-3 px-3 text-[var(--ot-text-secondary)] min-w-[230px]">
                    {row.verifiedThresholdCs}
                  </td>
                  <td className="py-3 px-3 min-w-[190px]">
                    <div className="font-medium text-[var(--ot-text-primary)]">
                      {row.sourceTypeSummaryCs}
                    </div>
                    <div className="text-[11px] text-[var(--ot-text-muted)] mt-0.5">
                      {row.consensusStatusCs}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[var(--ot-text-secondary)] min-w-[240px]">
                    {row.engineRuleApplicationCs}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Verified Literature Database / Filterable Study Library */}
      <section className="ot-card overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--ot-border-hairline)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ot-text-primary)]">
                Knihovna odborných studií (filtrovatelná dle tématu a typu výkonu)
              </h2>
              <p className="text-xs text-[var(--ot-text-muted)] mt-0.5">
                Zobrazeno{' '}
                <span className="font-mono-tabular font-semibold text-[var(--ot-text-primary)]">
                  {filteredEvidence.length}
                </span>{' '}
                z <span className="font-mono-tabular">{allEvidence.length}</span> ověřených studií · Klikatelné DOI / PubMed / PMC odkazy
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Hledat autora, DOI, PMID, pojem..."
                className="w-full sm:w-72 h-9 px-3 ot-input text-xs placeholder:text-[var(--ot-text-muted)]"
              />
              {(topicFilter !== 'all' ||
                procedureFilter !== 'all' ||
                sourceTypeFilter !== 'all' ||
                searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setTopicFilter('all');
                    setProcedureFilter('all');
                    setSourceTypeFilter('all');
                    setSearchQuery('');
                  }}
                  className="h-9 px-3 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-strong)] bg-[var(--ot-surface-card)] text-xs font-medium text-[var(--ot-text-secondary)] hover:bg-[var(--ot-surface-subtle)] whitespace-nowrap cursor-pointer"
                >
                  Zrušit filtry
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ot-text-muted)]">
              Filtr podle tématu
            </div>
            <div className="flex flex-wrap gap-1 ot-well p-1">
              {(Object.keys(STUDY_TOPIC_LABELS) as ('all' | StudyTopicTag)[]).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setTopicFilter(topic)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
                    topicFilter === topic
                      ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                      : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                  }`}
                >
                  {STUDY_TOPIC_LABELS[topic]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ot-text-muted)]">
              Filtr podle typu výkonu
            </div>
            <div className="flex flex-wrap gap-1 ot-well p-1">
              {(Object.keys(STUDY_PROCEDURE_LABELS) as ('all' | StudyProcedureTag)[]).map(
                (proc) => (
                  <button
                    key={proc}
                    type="button"
                    onClick={() => setProcedureFilter(proc)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
                      procedureFilter === proc
                        ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-teal-dark)] border border-[var(--ot-accent-teal-border)] shadow-2xs'
                        : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                    }`}
                  >
                    {STUDY_PROCEDURE_LABELS[proc]}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ot-text-muted)]">
              Filtr podle typu publikace
            </div>
            <div className="flex flex-wrap gap-1 ot-well p-1">
              {(Object.keys(SOURCE_TYPE_LABELS) as ('all' | EvidenceSourceType)[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSourceTypeFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap cursor-pointer ${
                    sourceTypeFilter === st
                      ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                      : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                  }`}
                >
                  {SOURCE_TYPE_LABELS[st]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="divide-y divide-[var(--ot-border-hairline)]">
          {filteredEvidence.length === 0 ? (
            <div className="p-5 text-xs text-[var(--ot-text-muted)]">
              Kombinaci zvoleného tématu, typu výkonu a hledání neodpovídá žádná studie.
            </div>
          ) : (
            filteredEvidence.map((ev) => {
              const isCited = citedSet.has(ev.id);
              const tags = getStudyTaxonomyTags(ev);
              return (
                <article key={ev.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ot-text-muted)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`font-semibold ${sourceTypeColor(ev.sourceType)}`}>
                        {SOURCE_TYPE_LABELS[ev.sourceType]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[var(--ot-text-primary)]">
                        {ev.authors}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{ev.year}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.journal}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">LoE {ev.evidenceLevel}</span>
                      <span aria-hidden="true">·</span>
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono-tabular text-[var(--ot-accent-blue)] hover:underline"
                      >
                        <span>{ev.pmidOrDoi ?? ev.url}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    {isCited && (
                      <span className="text-[var(--ot-accent-teal-dark)] font-semibold whitespace-nowrap">
                        ● Použito u aktuálního případu
                      </span>
                    )}
                  </div>

                  <h3 className="text-[13px] font-semibold text-[var(--ot-text-primary)]">
                    {ev.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ot-text-muted)]">
                    <span>
                      <strong className="text-[var(--ot-text-secondary)]">Téma:</strong>{' '}
                      {tags.topics.map((t) => STUDY_TOPIC_LABELS[t]).join(', ')}
                    </span>
                    <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      <strong className="text-[var(--ot-text-secondary)]">Výkony:</strong>{' '}
                      {tags.procedures.map((p) => STUDY_PROCEDURE_LABELS[p]).join(', ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-1 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[var(--ot-text-primary)]">
                        Ověřené relevantní výsledky
                      </div>
                      <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                        {ev.verifiedFindingsCs}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[var(--ot-accent-blue)]">
                        Vlastní interpretace pro PFTP
                      </div>
                      <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                        {ev.engineInterpretationCs}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[var(--ot-text-secondary)]">
                        Metodologická omezení &amp; rozsah ověření
                      </div>
                      <p className="text-[var(--ot-text-muted)] leading-relaxed">
                        {ev.methodologicalNoteCs} (
                        {ev.verificationScope === 'open_access_summary'
                          ? 'Ověřen abstrakt a souhrn open-access textu'
                          : 'Ověřen abstrakt a indexovaná metadata bez plného textu'}
                        ).
                      </p>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
