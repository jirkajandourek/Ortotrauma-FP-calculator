import { validateImagingMeasurements } from '../data/measurementMethodologies';
import { computeAutoDejourV3, formatDejourV3GradeCs } from '../engine/dejourV3';
import {
  resolveContralateralPositive,
  resolveHyperlaxityStatus,
  resolvePassiveTiltStatus,
  resolveRehabStatus,
  resolveTorsionStatus,
  resolveValgusStatus,
} from '../engine/clinicalEngine';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';
import {
  ClinicalDecisionResult,
  EvaluatedDecisionRule,
  EvidenceEntry,
  PatientCase,
  ReportActivatedRuleSummary,
  ReportConflictItem,
  ReportEvidenceCitation,
  ReportEvidenceDetails,
  ReportItemEntry,
  ReportSemanticColor,
  ReportWhyDetails,
  StructuredClinicalReport,
  StructuredReportSection,
} from '../models/clinical';

export interface ReportGenerationOptions {
  anonymized?: boolean;
}

const SOURCE_TYPE_SHORT_CS: Record<EvidenceEntry['sourceType'], string> = {
  primary_study: 'Primární studie',
  systematic_review_meta: 'Systematický přehled / metaanalýza',
  expert_consensus: 'Expertní konsenzus',
  narrative_review: 'Přehledový článek',
};

function getCitationUrl(ev: EvidenceEntry): string {
  if (ev.url && ev.url.startsWith('https://')) return ev.url;
  if (ev.doi) return `https://doi.org/${ev.doi}`;
  if (ev.pmid) return `https://pubmed.ncbi.nlm.nih.gov/${ev.pmid}/`;
  if (ev.pmcid) return `https://pmc.ncbi.nlm.nih.gov/articles/${ev.pmcid}/`;
  return 'https://pubmed.ncbi.nlm.nih.gov/';
}

function buildCitationObject(ev: EvidenceEntry): ReportEvidenceCitation {
  const shortAuthor = ev.authors.split(',')[0]?.trim() || ev.authors;
  return {
    id: ev.id,
    shortLabelCs: `${shortAuthor} (${ev.year})`,
    title: ev.title,
    authors: ev.authors,
    year: ev.year,
    sourceTypeLabelCs: SOURCE_TYPE_SHORT_CS[ev.sourceType],
    evidenceLevel: ev.evidenceLevel,
    identifierLabel: ev.pmidOrDoi ?? (ev.doi ? `DOI: ${ev.doi}` : ev.url),
    url: getCitationUrl(ev),
  };
}

function buildCaseInputSummaryTokens(patientCase: PatientCase): Record<string, string> {
  const { anamnesis, clinical, imaging } = patientCase;
  const val = validateImagingMeasurements(imaging);
  const autoV3 = computeAutoDejourV3(imaging);
  const rehab = resolveRehabStatus(anamnesis);

  const tokens: Record<string, string> = {
    age_physis: `Věk ${anamnesis.age} let, fýzy: ${
      anamnesis.physealStatus === 'open'
        ? 'otevřené'
        : anamnesis.physealStatus === 'closing'
        ? 'uzavírající se'
        : anamnesis.physealStatus === 'unknown'
        ? 'neznámé'
        : 'uzavřené'
    }`,
    pattern: `Typ potíží: ${
      anamnesis.dislocationPattern === 'first_time'
        ? 'první luxace'
        : anamnesis.dislocationPattern === 'recurrent'
        ? 'recidivující luxace'
        : anamnesis.dislocationPattern === 'habitual_or_fixed'
        ? 'habituelní/obligátní luxace'
        : anamnesis.dislocationPattern === 'pain_without_instability'
        ? 'bolest bez objektivní instability'
        : 'recidivující subluxace'
    }`,
    rehab: `Rehabilitace: ${
      rehab === 'completed_ineffective'
        ? 'absolvována bez dostatečného efektu'
        : rehab === 'completed_effective'
        ? 'absolvována s efektem'
        : rehab === 'in_progress'
        ? 'probíhá'
        : 'neabsolvována'
    }`,
    apprehension: `Apprehension test: ${
      clinical.apprehensionTest === 'positive'
        ? 'pozitivní'
        : clinical.apprehensionTest === 'negative'
        ? 'negativní'
        : 'nevyšetřeno'
    }`,
    jSign: `J-sign: ${
      clinical.jSign === 'marked'
        ? 'výrazný'
        : clinical.jSign === 'mild'
        ? 'mírný'
        : clinical.jSign === 'not_examined'
        ? 'nevyšetřeno'
        : 'negativní'
    }`,
    passiveTilt: `Pasivní tilt: ${
      resolvePassiveTiltStatus(clinical) === 'not_correctable'
        ? 'nekorigovatelný'
        : resolvePassiveTiltStatus(clinical) === 'not_examined'
        ? 'nevyšetřeno'
        : 'korigovatelný'
    }`,
    cdi: `CDI: ${
      val.cdiState === 'valid' && imaging.catonDeschampsIndex !== null
        ? imaging.catonDeschampsIndex.toFixed(2)
        : val.cdiState === 'out_of_range'
        ? 'mimo rozsah'
        : 'nezadáno'
    }`,
    spe: `SPE: ${
      val.speState === 'valid' && imaging.speRatio !== null && imaging.speRatio !== undefined
        ? imaging.speRatio.toFixed(2)
        : val.speState === 'out_of_range'
        ? 'mimo rozsah'
        : 'nezadáno'
    }`,
    ttTg: `TT–TG: ${
      val.ttTgState === 'valid' && imaging.ttTgMm !== null
        ? `${imaging.ttTgMm} mm (${imaging.ttTgModality ? imaging.ttTgModality.toUpperCase() : 'modalita nezvolena'})`
        : val.ttTgState === 'out_of_range'
        ? 'mimo rozsah'
        : 'nezadáno'
    }`,
    ttPcl: `TT–PCL: ${imaging.ttPclMm !== null ? `${imaging.ttPclMm} mm` : 'nezadáno'}`,
    trochlea: [
      imaging.trochlearDysplasia !== 'none'
        ? `Dejour ${imaging.trochlearDysplasia.replace('dejour_', '')}`
        : null,
      imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none'
        ? `Dejour 3.0 přímé: ${formatDejourV3GradeCs(imaging.dejourV3Direct)}`
        : autoV3.hasAnyMetric
        ? `Dejour 3.0 auto: ${autoV3.shortLabelCs}`
        : null,
      imaging.sulcusAngleUnmeasurable
        ? 'SA neměřitelný'
        : imaging.sulcusAngleDeg !== null && imaging.sulcusAngleDeg !== undefined
        ? `SA ${imaging.sulcusAngleDeg}°`
        : null,
      imaging.ltiUnmeasurable
        ? 'LTI neměřitelná'
        : imaging.lateralTrochlearInclinationDeg !== null &&
          imaging.lateralTrochlearInclinationDeg !== undefined
        ? `LTI ${imaging.lateralTrochlearInclinationDeg}°`
        : null,
      imaging.trochlearBumpMm !== null && imaging.trochlearBumpMm !== undefined
        ? `bump ${imaging.trochlearBumpMm} mm`
        : null,
    ]
      .filter(Boolean)
      .join(', ') || 'Trochlea: nezadáno',
    torsionAxis: [
      imaging.femoralAnteversionDeg !== null
        ? `Anteverze femuru ${imaging.femoralAnteversionDeg}°`
        : null,
      imaging.externalTibialTorsionDeg !== null
        ? `Zevní torze tibie ${imaging.externalTibialTorsionDeg}°`
        : null,
      imaging.mechanicalValgusDeg !== null
        ? `HKA valgus ${imaging.mechanicalValgusDeg}°`
        : null,
      imaging.mldfaDeg !== null && imaging.mldfaDeg !== undefined
        ? `mLDFA ${imaging.mldfaDeg}°`
        : null,
      imaging.mptaDeg !== null && imaging.mptaDeg !== undefined
        ? `MPTA ${imaging.mptaDeg}°`
        : null,
    ]
      .filter(Boolean)
      .join(', ') || 'Osa/torze: bez CT/RTG měření',
    mpflCartilage: [
      `MPFL (MRI): ${imaging.mpflStatus ?? 'not_evaluated'}`,
      `OCF: ${imaging.osteochondralFracture}`,
      `Chondrální léze: ${imaging.chondralLesionStatus ?? 'not_evaluated'}`,
      `PF artróza: ${
        imaging.pfOsteoarthritisStatus === 'present'
          ? `přítomna (${imaging.pfOaSeverity ?? 'neurčeno'})`
          : imaging.cartilageStatus === 'advanced_pf_oa'
          ? 'pokročilá'
          : imaging.pfOsteoarthritisStatus ?? 'not_evaluated'
      }`,
    ].join(', '),
  };

  return tokens;
}

function collectRulePayload(
  decision: ClinicalDecisionResult,
  preferredRuleIds: string[],
  evidenceIds: string[],
  inputValuesCs: string[],
  clinicalBiomechanicalRationaleCs: string,
  fallbackLimitationsCs?: string
): { whyDetails: ReportWhyDetails; evidenceDetails: ReportEvidenceDetails } {
  const matchedRules: EvaluatedDecisionRule[] = [];
  const seenRuleIds = new Set<string>();

  for (const rId of preferredRuleIds) {
    const found = decision.evaluatedRules.find((r) => r.id === rId);
    if (found && !seenRuleIds.has(found.id)) {
      matchedRules.push(found);
      seenRuleIds.add(found.id);
    }
  }

  // Add active triggered rules sharing any of the evidenceIds if none matched explicitly
  if (matchedRules.length === 0 && evidenceIds.length > 0) {
    for (const rule of decision.evaluatedRules) {
      if (
        rule.activeInEngine &&
        rule.triggered &&
        rule.evidenceIds.some((evId) => evidenceIds.includes(evId))
      ) {
        matchedRules.push(rule);
        seenRuleIds.add(rule.id);
      }
    }
  }

  const activatedRules: ReportActivatedRuleSummary[] = matchedRules.map((r) => ({
    ruleId: `${r.id} (v${r.version})`,
    titleCs: r.titleCs,
    runtimeDetailCs: r.runtimeDetailCs,
  }));

  // Also check top-level decision.ruleTrace if preferredRuleIds contains R0..R5
  for (const traceId of preferredRuleIds) {
    const trace = decision.ruleTrace.find((t) => t.ruleId === traceId);
    if (trace && !seenRuleIds.has(trace.ruleId)) {
      activatedRules.push({
        ruleId: trace.ruleId,
        titleCs: trace.titleCs,
        runtimeDetailCs: trace.outcomeCs,
      });
      seenRuleIds.add(trace.ruleId);
    }
  }

  const mergedEvidenceIds = new Set<string>(evidenceIds);
  matchedRules.forEach((r) => r.evidenceIds.forEach((id) => mergedEvidenceIds.add(id)));

  const citations: ReportEvidenceCitation[] = Array.from(mergedEvidenceIds)
    .map((id) => EVIDENCE_DATABASE[id])
    .filter((ev): ev is EvidenceEntry => Boolean(ev))
    .map(buildCitationObject);

  const conflictingStudies: ReportConflictItem[] = [];
  const seenConflicts = new Set<string>();
  for (const rule of matchedRules) {
    for (const c of rule.conflictingInterpretations) {
      if (seenConflicts.has(c.topicCs)) continue;
      seenConflicts.add(c.topicCs);
      const srcA = EVIDENCE_DATABASE[c.sourceAId];
      const srcB = EVIDENCE_DATABASE[c.sourceBId];
      if (!srcA || !srcB) continue;
      conflictingStudies.push({
        topicCs: c.topicCs,
        interpretationACs: c.interpretationACs,
        sourceALabel: `${srcA.authors.split(',')[0]} (${srcA.year})`,
        sourceAUrl: getCitationUrl(srcA),
        interpretationBCs: c.interpretationBCs,
        sourceBLabel: `${srcB.authors.split(',')[0]} (${srcB.year})`,
        sourceBUrl: getCitationUrl(srcB),
      });
    }
  }

  const strengthParts = matchedRules.map((r) => r.evidenceQualityCs);
  const evidenceStrengthCs =
    strengthParts.length > 0
      ? Array.from(new Set(strengthParts)).join(' ')
      : citations.length > 0
      ? `Doloženo ${citations
          .map((c) => `${c.shortLabelCs} – ${c.sourceTypeLabelCs}, LoE ${c.evidenceLevel}`)
          .join('; ')}.`
      : 'Klinická heuristika PFTP bez samostatné primární studie.';

  const limitParts = matchedRules.map((r) => r.limitationsCs);
  const entryMethodNotes = Array.from(mergedEvidenceIds)
    .map((id) => EVIDENCE_DATABASE[id]?.methodologicalNoteCs)
    .filter((n): n is string => Boolean(n));
  const evidenceLimitationsCs =
    limitParts.length > 0
      ? Array.from(new Set(limitParts)).join(' ')
      : fallbackLimitationsCs ??
        (entryMethodNotes[0] ||
          'Individuální anatomické poměry a klinický nález mohou přesahovat obecné populační prahy.');

  const diagDomains = matchedRules
    .filter((r) => r.evidenceDomains.diagnostic.applicable)
    .map(
      (r) =>
        `${r.id} (${r.evidenceDomains.diagnostic.statusMet ? 'splněno' : 'nesplněno'}): ${r.evidenceDomains.diagnostic.summaryCs} [${r.evidenceDomains.diagnostic.evidenceBasisLabelCs}]`
    );
  const progDomains = matchedRules
    .filter((r) => r.evidenceDomains.prognostic.applicable)
    .map(
      (r) =>
        `${r.id} (${r.evidenceDomains.prognostic.statusMet ? 'splněno' : 'nesplněno'}): ${r.evidenceDomains.prognostic.summaryCs} [${r.evidenceDomains.prognostic.validatedCohortLabelCs}]`
    );
  const therDomains = matchedRules.map(
    (r) =>
      `${r.id} (${r.evidenceDomains.therapeutic.statusMet ? 'splněno' : 'neprokazuje indikaci'}): ${r.evidenceDomains.therapeutic.summaryCs} (${r.evidenceDomains.therapeutic.evidenceBasisLabelCs})`
  );

  const threeDomainSummaryCs = {
    diagnosticCs:
      diagDomains[0] ??
      'Samotné radiologické či anatomické měření definuje morfologickou odchylku, nikoli operační indikaci.',
    prognosticCs:
      progDomains[0] ??
      'Prognostické asociace se posuzují odděleně podle populace (1. luxace vs. izolovaný MPFL vs. kombinované výkony) bez automatického přenosu.',
    therapeuticCs:
      therDomains[0] ??
      'Terapeutická rozhodnutí vycházejí z observačních sérií (Level III–IV) a expertního konsenzu (Level V) s prioritou klinických výsledků před normalizací radiologických čísel.',
  };

  return {
    whyDetails: {
      activatedRules,
      inputValuesCs,
      clinicalBiomechanicalRationaleCs,
    },
    evidenceDetails: {
      evidenceStrengthCs,
      evidenceLimitationsCs,
      threeDomainSummaryCs,
      conflictingStudies,
      citations,
    },
  };
}

function getRulesForProcedure(procedureId: string): string[] {
  switch (procedureId) {
    case 'mpfl_reconstruction':
    case 'mpfl_physeal_sparing':
    case 'mqtfl_reconstruction':
      return ['PFTP-IND-002', 'PFTP-IND-003', 'PFTP-SAFE-001', 'PFTP-SAFE-003'];
    case 'tto_elmslie_trillat':
    case 'tto_fulkerson':
    case 'tto_combined_medial_distal':
      return ['PFTP-DIAG-002', 'PFTP-IND-004', 'PFTP-SAFE-001'];
    case 'tto_distalization':
      return ['PFTP-DIAG-003', 'PFTP-IND-004', 'PFTP-SAFE-001', 'PFTP-SAFE-002'];
    case 'trochleoplasty_bereiter_dejour':
      return ['PFTP-DIAG-001', 'PFTP-IND-004', 'PFTP-SAFE-001', 'PFTP-SAFE-002'];
    case 'derotation_dfo':
    case 'derotation_tibial':
    case 'varus_dfo':
    case 'guided_growth_valgus':
      return ['PFTP-DIAG-004', 'PFTP-IND-004', 'PFTP-SAFE-001'];
    case 'lateral_lengthening':
    case 'isolated_lateral_release':
      return ['PFTP-SAFE-004', 'PFTP-IND-002'];
    case 'ocf_fixation':
    case 'cartilage_restoration':
      return ['PFTP-IND-001', 'PFTP-SAFE-002'];
    case 'revision_stabilization':
      return ['PFTP-IND-002', 'PFTP-IND-004', 'PFTP-SAFE-002'];
    default:
      return ['PFTP-IND-002'];
  }
}

export function buildStructuredClinicalReport(
  patientCase: PatientCase,
  decision: ClinicalDecisionResult,
  options: ReportGenerationOptions = {}
): StructuredClinicalReport {
  const anonymized = Boolean(options.anonymized);
  const now = new Date();
  const tokens = buildCaseInputSummaryTokens(patientCase);
  const { anamnesis, clinical, imaging } = patientCase;
  const val = validateImagingMeasurements(imaging);
  const autoV3 = computeAutoDejourV3(imaging);

  const sideLabel =
    patientCase.side === 'right' ? 'Pravé koleno (l. dx.)' : 'Levé koleno (l. sin.)';
  const physisLabel =
    anamnesis.physealStatus === 'open'
      ? 'otevřené růstové ploténky'
      : anamnesis.physealStatus === 'closing'
      ? 'uzavírající se růstové ploténky'
      : anamnesis.physealStatus === 'unknown'
      ? 'neznámý stav růstových plotének'
      : 'uzavřené růstové ploténky';

  // =========================================================================
  // 1. KLINICKÝ TYP PATOLOGIE
  // =========================================================================
  const phenotypeColor: ReportSemanticColor = decision.urgentTriage.isUrgent
    ? 'red'
    : decision.phenotype.phenotypeId === 'painful_patellar_syndrome' ||
      decision.phenotype.phenotypeId === 'potential_patellar_instability'
    ? 'orange'
    : decision.phenotype.phenotypeId === 'first_time_dislocation'
    ? 'orange'
    : 'red';

  const phenotypeEvidence = collectRulePayload(
    decision,
    ['R0_URGENT_ACUTE_TRIAGE', 'R2_RECURRENT_INSTABILITY', 'R4_SUBJECTIVE_INSTABILITY'],
    decision.phenotype.sourceEvidenceIds,
    [tokens.pattern, tokens.apprehension, tokens.age_physis, tokens.rehab],
    decision.phenotype.rationaleCs +
      (decision.phenotype.morphologyOnlyWarningCs
        ? ` ${decision.phenotype.morphologyOnlyWarningCs}`
        : '')
  );

  const section1: StructuredReportSection = {
    order: 1,
    id: 'clinical_pathology_type',
    headingCs: '1. Klinický typ patologie',
    conciseSummaryCs: decision.phenotype.labelCs,
    items: [
      {
        id: 'phenotype-primary',
        titleCs: decision.phenotype.labelCs,
        valueOrStatusCs: decision.urgentTriage.isUrgent
          ? `Urgentní priorita (${decision.urgentTriage.detectedConditions.map((c) => c.labelCs).join(', ')})`
          : decision.phenotype.shortBadgeCs,
        summaryCs: decision.phenotype.rationaleCs,
        semanticColor: phenotypeColor,
        semanticLabelCs:
          phenotypeColor === 'red'
            ? decision.urgentTriage.isUrgent
              ? 'Patologický / urgentní nález'
              : 'Objektivní / recidivující patologie'
            : 'Klinický stav vyžadující rozvahu',
        semanticKind: 'clinical_state',
        ...phenotypeEvidence,
      },
    ],
  };

  // =========================================================================
  // 2. DOMINANTNÍ PŘÍČINA INSTABILITY
  // =========================================================================
  let dominantTitleCs = 'Zatím neurčený dominantní faktor';
  let dominantSummaryCs = '';
  let dominantColor: ReportSemanticColor = 'orange';
  let dominantRuleIds: string[] = ['PFTP-DIAG-001'];
  let dominantEvIds: string[] = ['dejour_2025_current'];
  let dominantInputs: string[] = [tokens.pattern, tokens.apprehension];

  const validBump = val.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const validCdi = val.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const validSpe = val.speState === 'valid' ? imaging.speRatio ?? null : null;
  const validTtTg = val.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgPatho = imaging.ttTgModality === 'mri' ? 15 : 20;
  const effectiveV3 =
    imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none'
      ? imaging.dejourV3Direct
      : autoV3.computedGrade;

  if (decision.urgentTriage.isUrgent) {
    dominantTitleCs = decision.urgentTriage.detectedConditions.map((c) => c.labelCs).join(' + ');
    dominantSummaryCs = decision.urgentTriage.bannerSummaryCs;
    dominantColor = 'red';
    dominantRuleIds = ['R0_URGENT_ACUTE_TRIAGE', 'PFTP-IND-001'];
    dominantEvIds = ['esska_2024_part1', 'esska_2024_part2'];
    dominantInputs = [tokens.mpflCartilage, tokens.pattern];
  } else if (
    decision.phenotype.phenotypeId === 'painful_patellar_syndrome' ||
    decision.phenotype.phenotypeId === 'potential_patellar_instability'
  ) {
    dominantTitleCs =
      decision.phenotype.phenotypeId === 'potential_patellar_instability'
        ? 'Bolestivý patelofemorální syndrom s anatomickou predispozicí bez prokázané luxace (PPI)'
        : 'Přední bolest kolene bez objektivní patelární instability (PPS)';
    dominantSummaryCs =
      'Dominuje patelofemorální bolest či přetížení; objektivní instabilita (luxace / pozitivní apprehension) není prokázána, proto MPFL rekonstrukce není primárním řešením.';
    dominantColor = 'orange';
    dominantRuleIds = ['R4_SUBJECTIVE_INSTABILITY', 'PFTP-SAFE-003'];
    dominantEvIds = ['dejour_2025_current', 'fulkerson_1990_amz'];
    dominantInputs = [tokens.pattern, tokens.apprehension, tokens.trochlea];
  } else if (
    anamnesis.previousStabilizationSurgery &&
    anamnesis.previousStabilizationSurgery !== 'none' &&
    (patientCase.revisionDiagnostics?.femoralTunnelPosition === 'malpositioned_anterior_proximal' ||
      patientCase.revisionDiagnostics?.graftStatus === 'ruptured_absent' ||
      patientCase.revisionDiagnostics?.graftStatus === 'elongated_insufficient')
  ) {
    dominantTitleCs = 'Selhání primární stabilizace / revizní instabilita';
    dominantSummaryCs =
      'Klinickou příčinou je selhání či malpozice předchozí stabilizace (femorální tunel MPFL / štěp) často v kombinaci s přehlédnutým kostním driverem.';
    dominantColor = 'red';
    dominantRuleIds = ['PFTP-IND-002', 'PFTP-IND-004'];
    dominantEvIds = ['dandu_2025_mpfl_failure', 'dejour_2021_guidelines'];
    dominantInputs = [tokens.pattern, tokens.trochlea, tokens.cdi, tokens.ttTg];
  } else if (
    imaging.trochlearDysplasia === 'dejour_B' ||
    imaging.trochlearDysplasia === 'dejour_D' ||
    effectiveV3 === 'grade_3' ||
    (validBump !== null && validBump >= 5)
  ) {
    dominantTitleCs = 'Těžká trochleární dysplazie s centrální prominencí (bump)';
    dominantSummaryCs =
      'Ztráta kostěného vedení v proximálním sulku vytlačuje patelu laterálně v časné flexi (0–30°) a zvyšuje riziko selhání izolované MPFL rekonstrukce.';
    dominantColor = 'red';
    dominantRuleIds = ['PFTP-DIAG-001', 'PFTP-IND-004'];
    dominantEvIds = ['dejour_2025_mri_v3', 'dandu_2025_mpfl_failure', 'aljadaan_2025_trochleoplasty'];
    dominantInputs = [tokens.trochlea, tokens.jSign, tokens.apprehension];
  } else if (
    (imaging.femoralAnteversionDeg !== null && imaging.femoralAnteversionDeg > 28) ||
    (imaging.externalTibialTorsionDeg !== null && imaging.externalTibialTorsionDeg > 35) ||
    (imaging.mechanicalValgusDeg !== null && imaging.mechanicalValgusDeg > 5)
  ) {
    dominantTitleCs = 'Výrazná rotační či frontální osová deformita dolní končetiny';
    dominantSummaryCs =
      'Patologická torze femuru/tibie nebo genu valgum vytváří trvalý dynamický laterální vektor tahu extenzorového aparátu.';
    dominantColor = 'red';
    dominantRuleIds = ['PFTP-DIAG-004', 'PFTP-IND-004'];
    dominantEvIds = ['klasan_2024_dfo', 'dickschas_2017_torsion'];
    dominantInputs = [tokens.torsionAxis, tokens.ttTg, tokens.jSign];
  } else if (
    imaging.ttTgModality &&
    validTtTg !== null &&
    validTtTg >= ttTgPatho &&
    (imaging.ttPclMm === null || imaging.ttPclMm >= 21) &&
    imaging.trochlearGrooveMedialization !== 'present'
  ) {
    dominantTitleCs = `Lateralizace úponu lig. patellae (zvýšené ${imaging.ttTgModality.toUpperCase()} TT–TG)`;
    dominantSummaryCs =
      'Zvýšená lateralizace tuberositas tibiae zvětšuje Q-úhel a laterální tah na patelu během extenze a časné flexe.';
    dominantColor = 'red';
    dominantRuleIds = ['PFTP-DIAG-002', 'PFTP-IND-004'];
    dominantEvIds = ['dejour_2021_guidelines', 'seitlinger_2012_ttpcl'];
    dominantInputs = [tokens.ttTg, tokens.ttPcl];
  } else if ((validCdi !== null && validCdi >= 1.3) || (validSpe !== null && validSpe < 0.45)) {
    dominantTitleCs = 'Patella alta / opožděný sagitální engagement (CDI / SPE)';
    dominantSummaryCs =
      'Vysoké postavení pately oddaluje její zanoření do trochleárního žlábku v časné flexi, kdy je stabilita závislá pouze na MPFL.';
    dominantColor = 'red';
    dominantRuleIds = ['PFTP-DIAG-003', 'PFTP-IND-004'];
    dominantEvIds = ['dandu_2025_mpfl_failure', 'dejour_2021_guidelines'];
    dominantInputs = [tokens.cdi, tokens.spe, tokens.jSign];
  } else if (
    imaging.mpflStatus === 'complete_tear' ||
    imaging.mpflStatus === 'attenuated_chronic' ||
    clinical.apprehensionTest === 'positive'
  ) {
    dominantTitleCs = 'Insuficience či ruptura mediálního patelofemorálního ligamenta (MPFL)';
    dominantSummaryCs =
      'Primární selhání hlavního pasivního mediálního stabilizátoru (MPFL) bez dominující závažné kostní deformity.';
    dominantColor = 'red';
    dominantRuleIds = ['PFTP-IND-002', 'PFTP-IND-003'];
    dominantEvIds = ['esska_2024_part2', 'dejour_2025_current'];
    dominantInputs = [tokens.mpflCartilage, tokens.apprehension, tokens.cdi, tokens.ttTg];
  } else {
    dominantTitleCs = 'Multifaktoriální či neúplně specifikovaná příčina instability';
    dominantSummaryCs =
      'Z dostupných údajů není identifikován jeden izolovaný kostní driver; pro definitivní určení je nutná kontrola chybějících měření.';
    dominantColor = 'gray';
    dominantRuleIds = ['PFTP-DIAG-001', 'PFTP-DIAG-002'];
    dominantEvIds = ['esska_2024_part1'];
    dominantInputs = [tokens.trochlea, tokens.cdi, tokens.ttTg];
  }

  const dominantEvidence = collectRulePayload(
    decision,
    dominantRuleIds,
    dominantEvIds,
    dominantInputs,
    dominantSummaryCs
  );

  const section2: StructuredReportSection = {
    order: 2,
    id: 'dominant_instability_cause',
    headingCs: '2. Dominantní příčina instability',
    conciseSummaryCs: dominantTitleCs,
    items: [
      {
        id: 'dominant-driver',
        titleCs: dominantTitleCs,
        valueOrStatusCs:
          dominantColor === 'red'
            ? 'Hlavní patologický driver'
            : dominantColor === 'orange'
            ? 'Hraniční / funkční příčina'
            : 'Vyžaduje doplnění údajů',
        summaryCs: dominantSummaryCs,
        semanticColor: dominantColor,
        semanticLabelCs:
          dominantColor === 'red'
            ? 'Patologický nález'
            : dominantColor === 'orange'
            ? 'Hraniční nález'
            : 'Nedostatek údajů',
        semanticKind: 'clinical_state',
        ...dominantEvidence,
      },
    ],
  };

  // =========================================================================
  // 3. SEKUNDÁRNÍ RIZIKOVÉ FAKTORY
  // =========================================================================
  const riskItems: ReportItemEntry[] = decision.riskStratification.mainRecurrenceRiskFactors.map(
    (rf) => {
      const color: ReportSemanticColor =
        rf.status === 'present'
          ? 'red'
          : rf.status === 'borderline'
          ? 'orange'
          : rf.status === 'unknown'
          ? 'gray'
          : 'green';
      const labelCs =
        rf.status === 'present'
          ? 'Patologický / přítomný rizikový faktor'
          : rf.status === 'borderline'
          ? 'Hraniční nález'
          : rf.status === 'unknown'
          ? 'Nedostatek údajů'
          : 'Referenční / bez rizikového faktoru';
      const ruleMap: Record<string, string[]> = {
        young_age_immaturity: ['PFTP-RISK-001', 'PFTP-SAFE-001'],
        prior_and_contralateral_dislocation: ['PFTP-RISK-001', 'R2_RECURRENT_INSTABILITY'],
        trochlear_dysplasia: ['PFTP-DIAG-001', 'PFTP-RISK-002'],
        patella_alta: ['PFTP-DIAG-003', 'PFTP-RISK-002'],
        elevated_tt_tg: ['PFTP-DIAG-002', 'PFTP-RISK-001'],
        hyperlaxity: ['PFTP-RISK-001'],
        axial_torsional_deformities: ['PFTP-DIAG-004'],
      };
      const evPayload = collectRulePayload(
        decision,
        ruleMap[rf.id] ?? ['PFTP-RISK-001'],
        [
          'huntington_2020_recurrence',
          'balcarek_2014_piss',
          'dandu_2025_mpfl_failure',
          'pmid_33954219_jsign',
        ],
        [rf.valueSummaryCs, tokens.age_physis],
        rf.clinicalImpactCs
      );
      return {
        id: `risk-${rf.id}`,
        titleCs: rf.labelCs,
        valueOrStatusCs: rf.valueSummaryCs,
        summaryCs: rf.clinicalImpactCs,
        semanticColor: color,
        semanticLabelCs: labelCs,
        semanticKind: 'parameter',
        ...evPayload,
      };
    }
  );

  // Add isolated MPFL prognostic review & OR non-aggregation item
  if (decision.riskStratification.prognosticStudyContext) {
    const pCtx = decision.riskStratification.prognosticStudyContext;
    const mpflReviewEv = collectRulePayload(
      decision,
      ['PFTP-RISK-001', 'PFTP-RISK-002'],
      [
        'huntington_2020_recurrence',
        'dandu_2025_mpfl_failure',
        'pmid_33954219_jsign',
      ],
      [tokens.trochlea, tokens.cdi, tokens.ttTg, tokens.jSign],
      `${pCtx.isolatedMpflReviewSummaryCs} ${pCtx.oddsRatioStatisticalGuardrailCs}`
    );
    riskItems.push({
      id: 'risk-mpfl-prognostic-predictors',
      titleCs: 'Prediktory selhání izolované MPFL & interpretace OR (Dandu 2025 / PMID 33954219)',
      valueOrStatusCs: pCtx.isolatedMpflNeedsThoroughCombinedReview
        ? 'Nutné důkladnější posouzení kombinace'
        : 'Bez hlavních prediktorů selhání izolované MPFL',
      summaryCs: `${pCtx.isolatedMpflReviewSummaryCs} ${pCtx.oddsRatioStatisticalGuardrailCs}`,
      semanticColor: pCtx.isolatedMpflNeedsThoroughCombinedReview ? 'orange' : 'green',
      semanticLabelCs: pCtx.isolatedMpflNeedsThoroughCombinedReview
        ? 'Hraniční / vyžaduje posouzení kombinované korekce'
        : 'Referenční / bez přítomných prediktorů selhání MPFL',
      semanticKind: 'clinical_state',
      ...mpflReviewEv,
    });
  }

  // Add combined deformity warning item if combined deformities exist
  if (decision.combinedDeformityAssessment.hasCombinedDeformities) {
    const combEv = collectRulePayload(
      decision,
      ['PFTP-IND-004'],
      Array.from(
        new Set(
          decision.combinedDeformityAssessment.interactions.flatMap((i) => i.evidenceIds)
        )
      ),
      [tokens.trochlea, tokens.ttTg, tokens.cdi, tokens.torsionAxis],
      `${decision.combinedDeformityAssessment.summaryCs} ${decision.combinedDeformityAssessment.noMechanicalStackingPrincipleCs}`
    );
    riskItems.push({
      id: 'risk-combined-deformities',
      titleCs: 'Kombinace více deformit (riziko nadbytečné korekce)',
      valueOrStatusCs: `${decision.combinedDeformityAssessment.activeDriversCount} odchylky`,
      summaryCs: decision.combinedDeformityAssessment.summaryCs,
      semanticColor: 'orange',
      semanticLabelCs: 'Podmíněná / kombinovaná souhra',
      semanticKind: 'clinical_state',
      ...combEv,
    });
  }

  const presentRiskCount = decision.riskStratification.mainRecurrenceRiskFactors.filter(
    (r) => r.status === 'present'
  ).length;
  const borderlineRiskCount = decision.riskStratification.mainRecurrenceRiskFactors.filter(
    (r) => r.status === 'borderline'
  ).length;

  const section3: StructuredReportSection = {
    order: 3,
    id: 'secondary_risk_factors',
    headingCs: '3. Sekundární rizikové faktory',
    conciseSummaryCs: `${presentRiskCount} přítomných · ${borderlineRiskCount} hraničních · ${
      decision.riskStratification.pissApplicable && decision.riskStratification.pissEnabled
        ? `PISS ${decision.riskStratification.pissScore}/${decision.riskStratification.pissMaxScore} b.`
        : 'PISS neaplikováno'
    }`,
    items: riskItems,
  };

  // =========================================================================
  // 4. PŘEHLED NEJDŮLEŽITĚJŠÍCH MĚŘENÍ (strict parameter kind)
  // =========================================================================
  const measurementItems: ReportItemEntry[] = [];

  // 4.1 CDI
  const cdiFactor = decision.anatomicalFactors.find((f) => f.id === 'patellar_height');
  const cdiColor: ReportSemanticColor =
    cdiFactor?.status === 'pathologic' || cdiFactor?.status === 'out_of_range'
      ? 'red'
      : cdiFactor?.status === 'borderline'
      ? 'orange'
      : cdiFactor?.status === 'normal'
      ? 'green'
      : 'gray';
  measurementItems.push({
    id: 'meas-cdi',
    titleCs: '1. Caton–Deschampsův index (CDI)',
    valueOrStatusCs: cdiFactor?.measuredValueCs ?? 'Nezadáno',
    summaryCs: `${cdiFactor?.referenceRangeCs ?? 'Norma: 0,80–1,20'} · ${
      cdiFactor?.driverSummaryCs ?? ''
    }`,
    semanticColor: cdiColor,
    semanticLabelCs:
      cdiColor === 'red'
        ? cdiFactor?.status === 'out_of_range'
          ? 'Parametr mimo validní rozsah'
          : 'Patologický parametr'
        : cdiColor === 'orange'
        ? 'Hraniční parametr'
        : cdiColor === 'green'
        ? 'Referenční hodnota'
        : 'Nedostatek údajů',
    semanticKind: 'parameter',
    ...collectRulePayload(
      decision,
      ['PFTP-DIAG-003'],
      ['dejour_2021_guidelines', 'white_2021_radiologic', 'dandu_2025_mpfl_failure', 'pintore_2026_spe_distalization'],
      [tokens.cdi, tokens.spe],
      cdiFactor?.driverSummaryCs ?? 'CDI hodnotí anatomickou výšku pately na bočném snímku.'
    ),
  });

  // 4.2 TT-TG (CT/MRI)
  const ttTgFactor = decision.anatomicalFactors.find((f) => f.id === 'tt_tg');
  const ttTgColor: ReportSemanticColor =
    ttTgFactor?.status === 'pathologic' || ttTgFactor?.status === 'out_of_range'
      ? 'red'
      : ttTgFactor?.status === 'borderline'
      ? 'orange'
      : ttTgFactor?.status === 'normal'
      ? 'green'
      : 'gray';
  measurementItems.push({
    id: 'meas-tttg',
    titleCs: '2. TT–TG vzdálenost (s modalitou)',
    valueOrStatusCs: ttTgFactor?.measuredValueCs ?? 'Nezadáno',
    summaryCs: `${ttTgFactor?.referenceRangeCs ?? ''} · ${ttTgFactor?.driverSummaryCs ?? ''}`,
    semanticColor: ttTgColor,
    semanticLabelCs:
      ttTgColor === 'red'
        ? ttTgFactor?.status === 'out_of_range'
          ? 'Parametr mimo validní rozsah'
          : 'Patologický parametr'
        : ttTgColor === 'orange'
        ? 'Hraniční parametr'
        : ttTgColor === 'green'
        ? 'Referenční hodnota'
        : 'Nedostatek údajů',
    semanticKind: 'parameter',
    ...collectRulePayload(
      decision,
      ['PFTP-DIAG-002'],
      [
        'dejour_1994',
        'dejour_2021_guidelines',
        'seitlinger_2012_ttpcl',
        'white_2021_radiologic',
        'huntington_2020_recurrence',
        'dandu_2025_mpfl_failure',
        'guevel_2023_tto_mpfl',
      ],
      [tokens.ttTg, tokens.ttPcl],
      ttTgFactor?.driverSummaryCs ??
        'TT–TG měří laterální posun tuberositas tibiae vůči trochleárnímu žlábku.'
    ),
  });

  // 4.3 Sulcus angle (SA)
  const saColor: ReportSemanticColor = imaging.sulcusAngleUnmeasurable
    ? 'red'
    : val.saState === 'out_of_range'
    ? 'red'
    : val.saState === 'valid' &&
      imaging.sulcusAngleDeg !== null &&
      imaging.sulcusAngleDeg !== undefined
    ? imaging.sulcusAngleDeg >= 157
      ? 'red'
      : 'green'
    : 'gray';
  measurementItems.push({
    id: 'meas-sa',
    titleCs: '3. Sulcus angle (SA)',
    valueOrStatusCs: imaging.sulcusAngleUnmeasurable
      ? 'Anatomicky neměřitelný (konvexní trochlea)'
      : imaging.sulcusAngleDeg !== null && imaging.sulcusAngleDeg !== undefined
      ? `${imaging.sulcusAngleDeg}°${val.saState === 'out_of_range' ? ' (mimo rozsah)' : ''}`
      : 'Nezadáno',
    summaryCs: 'Dejour 3.0 MRI práh: < 157° referenční · ≥ 157° patologický (mělký sulkus).',
    semanticColor: saColor,
    semanticLabelCs:
      saColor === 'red'
        ? val.saState === 'out_of_range'
          ? 'Parametr mimo validní rozsah'
          : 'Patologický parametr'
        : saColor === 'green'
        ? 'Referenční hodnota'
        : 'Nedostatek údajů',
    semanticKind: 'parameter',
    ...collectRulePayload(
      decision,
      ['PFTP-DIAG-001'],
      ['dejour_2025_mri_v3'],
      [tokens.trochlea],
      'Úhel sulku (SA ≥ 157° na MPR MRI) kvantifikuje oploštění trochleárního žlábku dle Dejour 3.0 (DOI 10.1002/ksa.12539).'
    ),
  });

  // 4.4 Lateral trochlear inclination (LTI)
  const ltiColor: ReportSemanticColor = imaging.ltiUnmeasurable
    ? 'red'
    : val.ltiState === 'out_of_range'
    ? 'red'
    : val.ltiState === 'valid' &&
      imaging.lateralTrochlearInclinationDeg !== null &&
      imaging.lateralTrochlearInclinationDeg !== undefined
    ? imaging.lateralTrochlearInclinationDeg < 11
      ? 'red'
      : imaging.lateralTrochlearInclinationDeg < 14
      ? 'orange'
      : 'green'
    : 'gray';
  measurementItems.push({
    id: 'meas-lti',
    titleCs: '4. Lateral trochlear inclination (LTI)',
    valueOrStatusCs: imaging.ltiUnmeasurable
      ? 'Anatomicky neměřitelná (konvexní trochlea)'
      : imaging.lateralTrochlearInclinationDeg !== null &&
        imaging.lateralTrochlearInclinationDeg !== undefined
      ? `${imaging.lateralTrochlearInclinationDeg}°${
          val.ltiState === 'out_of_range' ? ' (mimo rozsah)' : ''
        }`
      : 'Nezadáno',
    summaryCs:
      'Dejour 3.0 MRI práh: ≥ 14° referenční · < 14° patologický sklon laterální facety (Barbosa < 11°).',
    semanticColor: ltiColor,
    semanticLabelCs:
      ltiColor === 'red'
        ? val.ltiState === 'out_of_range'
          ? 'Parametr mimo validní rozsah'
          : 'Patologický parametr'
        : ltiColor === 'orange'
        ? 'Hraniční / mírně snížený parametr'
        : ltiColor === 'green'
        ? 'Referenční hodnota'
        : 'Nedostatek údajů',
    semanticKind: 'parameter',
    ...collectRulePayload(
      decision,
      ['PFTP-DIAG-001'],
      ['dejour_2025_mri_v3', 'barbosa_2023_imaging'],
      [tokens.trochlea],
      'LTI hodnotí sklon laterální facety trochley proti kostní opoře proti lateralizaci pately.'
    ),
  });

  // 4.5 Central trochlear bump + Dejour classification
  const bumpColor: ReportSemanticColor =
    val.bumpState === 'out_of_range'
      ? 'red'
      : val.bumpState === 'valid' &&
        imaging.trochlearBumpMm !== null &&
        imaging.trochlearBumpMm !== undefined
      ? imaging.trochlearBumpMm >= 5
        ? 'red'
        : imaging.trochlearBumpMm >= 3
        ? 'orange'
        : 'green'
      : 'gray';
  measurementItems.push({
    id: 'meas-bump',
    titleCs: '5. Central trochlear bump & klasifikace Dejour',
    valueOrStatusCs: `${
      imaging.trochlearBumpMm !== null && imaging.trochlearBumpMm !== undefined
        ? `${imaging.trochlearBumpMm} mm${val.bumpState === 'out_of_range' ? ' (mimo rozsah)' : ''}`
        : 'Bump nezadán'
    }${
      imaging.trochlearDysplasia !== 'none'
        ? ` · Dejour ${imaging.trochlearDysplasia.replace('dejour_', '')}`
        : ''
    }${
      imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none'
        ? ` · Dejour 3.0: ${formatDejourV3GradeCs(imaging.dejourV3Direct)}`
        : autoV3.hasAnyMetric
        ? ` · Auto Dejour 3.0: ${autoV3.shortLabelCs}`
        : ''
    }`,
    summaryCs:
      'Dejour 3.0 práh centrálního bumpu: < 5 mm referenční · ≥ 5 mm významná prominence (riziko selhání izolovaného MPFL).',
    semanticColor: bumpColor,
    semanticLabelCs:
      bumpColor === 'red'
        ? val.bumpState === 'out_of_range'
          ? 'Parametr mimo validní rozsah'
          : 'Patologický parametr'
        : bumpColor === 'orange'
        ? 'Hraniční parametr'
        : bumpColor === 'green'
        ? 'Referenční hodnota'
        : 'Nedostatek údajů',
    semanticKind: 'parameter',
    ...collectRulePayload(
      decision,
      ['PFTP-DIAG-001'],
      ['dejour_2025_mri_v3', 'dandu_2025_mpfl_failure'],
      [tokens.trochlea],
      'Centrální trochleární bump ≥ 5 mm definuje Dejour 3.0 typ 3 a významně predikuje reluxaci po izolovaném MPFL (Dandu 2025).'
    ),
  });

  // 4.6 Conditional SPE if measured
  const speFactor = decision.anatomicalFactors.find((f) => f.id === 'spe');
  if (speFactor) {
    const speColor: ReportSemanticColor =
      speFactor.status === 'pathologic' || speFactor.status === 'out_of_range'
        ? 'red'
        : speFactor.status === 'normal'
        ? 'green'
        : 'gray';
    measurementItems.push({
      id: 'meas-spe',
      titleCs: 'Doplňkové SPE (Sagittal patellofemoral engagement)',
      valueOrStatusCs: speFactor.measuredValueCs,
      summaryCs: `${speFactor.referenceRangeCs} · ${speFactor.driverSummaryCs}`,
      semanticColor: speColor,
      semanticLabelCs:
        speColor === 'red'
          ? 'Patologický parametr'
          : speColor === 'green'
          ? 'Referenční hodnota'
          : 'Nedostatek údajů',
      semanticKind: 'parameter',
      ...collectRulePayload(
        decision,
        ['PFTP-DIAG-003'],
        ['dejour_2021_guidelines', 'pintore_2026_spe_distalization'],
        [tokens.spe, tokens.cdi],
        speFactor.driverSummaryCs
      ),
    });
  }

  // 4.7 Conditional Axial/Torsional + MRI MPFL/Cartilage overview
  const torsionFactor = decision.anatomicalFactors.find((f) => f.id === 'torsion_axis');
  if (torsionFactor) {
    const tColor: ReportSemanticColor =
      torsionFactor.status === 'pathologic'
        ? 'red'
        : torsionFactor.status === 'borderline'
        ? 'orange'
        : torsionFactor.status === 'normal'
        ? 'green'
        : 'gray';
    measurementItems.push({
      id: 'meas-torsion-axis',
      titleCs: 'Osa a torze DK (anteverze / torze tibie / HKA)',
      valueOrStatusCs: torsionFactor.measuredValueCs,
      summaryCs: torsionFactor.driverSummaryCs,
      semanticColor: tColor,
      semanticLabelCs:
        tColor === 'red'
          ? 'Patologický parametr'
          : tColor === 'orange'
          ? 'Klinické podezření / hraniční'
          : tColor === 'green'
          ? 'Referenční / bez suspekce'
          : 'Nedostatek údajů',
      semanticKind: 'parameter',
      ...collectRulePayload(
        decision,
        ['PFTP-DIAG-004'],
        ['klasan_2024_dfo', 'dickschas_2017_torsion'],
        [tokens.torsionAxis],
        torsionFactor.driverSummaryCs
      ),
    });
  }

  const mpflFactor = decision.anatomicalFactors.find((f) => f.id === 'mpfl');
  if (mpflFactor) {
    const mColor: ReportSemanticColor =
      mpflFactor.status === 'pathologic'
        ? 'red'
        : mpflFactor.status === 'borderline'
        ? 'orange'
        : mpflFactor.status === 'normal'
        ? 'green'
        : 'gray';
    measurementItems.push({
      id: 'meas-mpfl-mri',
      titleCs: 'MRI stav MPFL a chrupavky / OCF',
      valueOrStatusCs: `${mpflFactor.measuredValueCs} · ${
        decision.anatomicalFactors.find((f) => f.id === 'cartilage')?.measuredValueCs ?? ''
      }`,
      summaryCs: `${mpflFactor.driverSummaryCs} ${
        decision.anatomicalFactors.find((f) => f.id === 'cartilage')?.driverSummaryCs ?? ''
      }`,
      semanticColor: mColor,
      semanticLabelCs:
        mColor === 'red'
          ? 'Patologický parametr'
          : mColor === 'orange'
          ? 'Hraniční parametr'
          : mColor === 'green'
          ? 'Referenční hodnota'
          : 'Nedostatek údajů',
      semanticKind: 'parameter',
      ...collectRulePayload(
        decision,
        ['PFTP-IND-001', 'PFTP-SAFE-002'],
        ['esska_2024_part1', 'esska_2024_part2'],
        [tokens.mpflCartilage],
        mpflFactor.driverSummaryCs
      ),
    });
  }

  const section4: StructuredReportSection = {
    order: 4,
    id: 'key_measurements',
    headingCs: '4. Přehled nejdůležitějších měření',
    conciseSummaryCs: `${measurementItems.filter((m) => m.semanticColor === 'red').length} patologických · ${
      measurementItems.filter((m) => m.semanticColor === 'orange').length
    } hraničních · ${measurementItems.filter((m) => m.semanticColor === 'gray').length} chybějících`,
    items: measurementItems,
  };

  // =========================================================================
  // 5. NAVRHOVANÝ LÉČEBNÝ POSTUP (NO fabricated % confidence)
  // =========================================================================
  const strategyColor: ReportSemanticColor =
    decision.strategy === 'urgent_acute_evaluation' ||
    decision.strategy === 'surgical_urgent_osteochondral'
      ? 'red'
      : decision.strategy === 'surgical_consider_high_risk'
      ? 'orange'
      : 'green';

  const primaryTrack = decision.therapeuticPlan.tracks.find(
    (t) => t.status === 'primary_recommended'
  );
  const treatmentEvidence = collectRulePayload(
    decision,
    [
      'R0_URGENT_ACUTE_TRIAGE',
      'R1_URGENT_OCF',
      'R2_RECURRENT_INSTABILITY',
      'R3_FIRST_TIME_PISS',
      'R4_SUBJECTIVE_INSTABILITY',
      'PFTP-IND-002',
    ],
    primaryTrack?.evidenceIds ?? ['esska_2024_part2', 'dejour_2021_guidelines'],
    [tokens.pattern, tokens.apprehension, tokens.rehab, tokens.age_physis],
    decision.summaryCs
  );

  const treatmentItems: ReportItemEntry[] = [
    {
      id: 'treatment-primary-strategy',
      titleCs: decision.strategyLabelCs,
      valueOrStatusCs: decision.urgencyLabelCs,
      summaryCs: decision.summaryCs,
      semanticColor: strategyColor,
      semanticLabelCs:
        strategyColor === 'red'
          ? 'Urgentní priorita'
          : strategyColor === 'orange'
          ? 'Podmíněná / individuální možnost'
          : 'Podporovaný léčebný postup',
      semanticKind: 'clinical_state',
      ...treatmentEvidence,
    },
  ];

  // Include conservative / rehab structure when primary or prehab
  if (decision.strategy !== 'urgent_acute_evaluation') {
    treatmentItems.push({
      id: 'treatment-rehab-frame',
      titleCs: decision.conservativeProtocol.prehabOrRehabTitleCs,
      valueOrStatusCs: decision.conservativeProtocol.indicatedAsPrimary
        ? 'Hlavní léčebný plán'
        : 'Předoperační / pooperační součást',
      summaryCs: `${decision.conservativeProtocol.immobilizationCs} Hlavní cíle: ${decision.conservativeProtocol.mainGoalsCs
        .slice(0, 2)
        .join('; ')}.`,
      semanticColor: 'green',
      semanticLabelCs: 'Podporovaný postup',
      semanticKind: 'clinical_state',
      ...collectRulePayload(
        decision,
        ['R3_FIRST_TIME_PISS', 'PFTP-IND-003'],
        decision.conservativeProtocol.evidenceIds,
        [tokens.rehab, tokens.pattern],
        `Kritéria progrese: ${decision.conservativeProtocol.progressionCriteriaCs.join(' · ')} | Důvody přehodnocení: ${decision.conservativeProtocol.reassessmentReasonsCs.join(' · ')}`
      ),
    });
  }

  const section5: StructuredReportSection = {
    order: 5,
    id: 'proposed_treatment',
    headingCs: '5. Navrhovaný léčebný postup',
    conciseSummaryCs: decision.strategyLabelCs,
    items: treatmentItems,
  };

  // =========================================================================
  // 6. ZVAŽOVANÉ OPERAČNÍ VÝKONY (supported -> green, conditional -> orange)
  // =========================================================================
  const consideredEvals = decision.procedureEvaluations.filter(
    (pe) => pe.status === 'supported' || pe.status === 'conditional'
  );

  const consideredItems: ReportItemEntry[] = consideredEvals.map((pe) => {
    const isSupported = pe.status === 'supported';
    const selectedMatch = decision.recommendedProcedures.find(
      (rp) => rp.procedureId === pe.procedureId
    );
    const ruleIds = getRulesForProcedure(pe.procedureId);
    const evPayload = collectRulePayload(
      decision,
      ruleIds,
      pe.evidenceIds,
      [tokens.pattern, tokens.age_physis, tokens.trochlea, tokens.cdi, tokens.ttTg, tokens.torsionAxis],
      `${pe.rationaleCs} ${pe.expectedBenefitMechanismCs}${
        pe.isBonyCorrection && pe.bonyCorrectionEvidenceLabelCs && pe.bonyCorrectionJustificationCs
          ? ` ${pe.bonyCorrectionEvidenceLabelCs}: ${pe.bonyCorrectionJustificationCs}`
          : ''
      }${
        selectedMatch?.surgicalPlan?.mpflBiomechanicsCs
          ? ` ${selectedMatch.surgicalPlan.mpflBiomechanicsCs}`
          : ''
      }${
        selectedMatch?.surgicalPlan?.ttoDirectionAndGoalCs
          ? ` ${selectedMatch.surgicalPlan.ttoDirectionAndGoalCs}`
          : ''
      }`
    );

    return {
      id: `proc-considered-${pe.procedureId}`,
      titleCs: pe.nameCs,
      valueOrStatusCs:
        pe.isBonyCorrection && pe.bonyCorrectionEvidenceLabelCs
          ? `${pe.combinationRoleCs} · ${pe.bonyCorrectionEvidenceLabelCs}`
          : pe.combinationRoleCs,
      summaryCs: `${pe.rationaleCs}${
        pe.isBonyCorrection && pe.bonyCorrectionJustificationCs
          ? ` [${pe.bonyCorrectionEvidenceLabelCs ?? 'Kostní korekce'}: ${
              pe.bonyCorrectionJustificationCs
            }]`
          : ''
      } (Klinická příčina: ${pe.clinicalCauseCs}; anatomický driver: ${pe.anatomicalCauseCs})`,
      semanticColor: isSupported ? 'green' : 'orange',
      semanticLabelCs: isSupported ? 'Podporovaná možnost' : 'Podmíněná možnost',
      semanticKind: isSupported ? 'procedure_supported' : 'procedure_conditional',
      ...evPayload,
    };
  });

  const section6: StructuredReportSection = {
    order: 6,
    id: 'considered_procedures',
    headingCs: '6. Zvažované operační výkony',
    conciseSummaryCs:
      consideredItems.length > 0
        ? `${consideredItems.filter((i) => i.semanticColor === 'green').length} podporované · ${
            consideredItems.filter((i) => i.semanticColor === 'orange').length
          } podmíněné`
        : 'Žádný operační výkon aktuálně není zvažován',
    items:
      consideredItems.length > 0
        ? consideredItems
        : [
            {
              id: 'proc-considered-none',
              titleCs: 'Bez indikace operační stabilizace',
              valueOrStatusCs: 'Konzervativní postup',
              summaryCs:
                'Aktuální klinický obraz a rizikový profil nevyžadují operační stabilizaci.',
              semanticColor: 'green',
              semanticLabelCs: 'Podporovaná možnost (neoperovat)',
              semanticKind: 'clinical_state',
              ...collectRulePayload(
                decision,
                ['R3_FIRST_TIME_PISS', 'R4_SUBJECTIVE_INSTABILITY'],
                ['esska_2024_part2', 'dejour_2025_current'],
                [tokens.pattern, tokens.rehab],
                decision.summaryCs
              ),
            },
          ],
  };

  // =========================================================================
  // 7. ALTERNATIVNÍ POSTUPY
  // =========================================================================
  const alternativeEvals = decision.procedureEvaluations.filter(
    (pe) => pe.status === 'alternative'
  );
  const altItems: ReportItemEntry[] = alternativeEvals.map((pe) => {
    const evPayload = collectRulePayload(
      decision,
      getRulesForProcedure(pe.procedureId),
      pe.evidenceIds,
      [tokens.pattern, tokens.age_physis, tokens.cdi, tokens.ttTg],
      `${pe.rationaleCs}${
        pe.isBonyCorrection && pe.bonyCorrectionEvidenceLabelCs && pe.bonyCorrectionJustificationCs
          ? ` ${pe.bonyCorrectionEvidenceLabelCs}: ${pe.bonyCorrectionJustificationCs}`
          : ''
      } Alternativa: ${pe.alternativeCs}`
    );
    return {
      id: `proc-alt-${pe.procedureId}`,
      titleCs: pe.nameCs,
      valueOrStatusCs:
        pe.isBonyCorrection && pe.bonyCorrectionEvidenceLabelCs
          ? `${pe.statusLabelCs} · ${pe.bonyCorrectionEvidenceLabelCs}`
          : pe.statusLabelCs,
      summaryCs: `${pe.rationaleCs}${
        pe.isBonyCorrection && pe.bonyCorrectionJustificationCs
          ? ` [${pe.bonyCorrectionEvidenceLabelCs ?? 'Kostní korekce'}: ${
              pe.bonyCorrectionJustificationCs
            }]`
          : ''
      }`,
      semanticColor: 'orange',
      semanticLabelCs: 'Alternativní možnost',
      semanticKind: 'procedure_alternative',
      ...evPayload,
    };
  });

  for (const amb of decision.therapeuticPlan.ambiguousEvidenceAlternatives) {
    const evPayload = collectRulePayload(
      decision,
      ['PFTP-DIAG-002', 'PFTP-DIAG-003', 'PFTP-DIAG-004'],
      amb.evidenceIds,
      [tokens.cdi, tokens.spe, tokens.trochlea, tokens.torsionAxis],
      `${amb.clinicalContextCs} Možnost A: ${amb.optionACs} | Možnost B: ${amb.optionBCs}`
    );
    altItems.push({
      id: `alt-amb-${amb.id}`,
      titleCs: amb.topicCs,
      valueOrStatusCs: 'Sdílené rozhodování při hraniční evidenci',
      summaryCs: `Možnost A: ${amb.optionACs} vs. Možnost B: ${amb.optionBCs}`,
      semanticColor: 'orange',
      semanticLabelCs: 'Alternativní postup',
      semanticKind: 'procedure_alternative',
      ...evPayload,
    });
  }

  const section7: StructuredReportSection = {
    order: 7,
    id: 'alternative_procedures',
    headingCs: '7. Alternativní postupy',
    conciseSummaryCs:
      altItems.length > 0
        ? `${altItems.length} alternativní či hraniční postupy`
        : 'Bez specifických chirurgických alternativ nad rámec hlavního plánu',
    items:
      altItems.length > 0
        ? altItems
        : [
            {
              id: 'alt-conservative-recheck',
              titleCs: 'Kontinuální strukturovaná fyzioterapie a klinická kontrola',
              valueOrStatusCs: 'Reverzibilní alternativa',
              summaryCs:
                'V případě odmítnutí či odkladu operace zůstává alternativou cílená fyzioterapie s definovanými kritérii přehodnocení.',
              semanticColor: 'orange',
              semanticLabelCs: 'Alternativní možnost',
              semanticKind: 'procedure_alternative',
              ...collectRulePayload(
                decision,
                ['R3_FIRST_TIME_PISS'],
                ['esska_2024_part2'],
                [tokens.rehab, tokens.pattern],
                'Sdílené rozhodování s pacientem při preferenci konzervativního postupu.'
              ),
            },
          ],
  };

  // =========================================================================
  // 8. NEDOPORUČENÉ NEBO KONTRAINDIKOVANÉ VÝKONY (distinct procedure_contraindicated!)
  // =========================================================================
  const contraindicatedEvals = decision.procedureEvaluations.filter(
    (pe) => pe.status === 'contraindicated'
  );
  const notSupportedEvals = decision.procedureEvaluations.filter(
    (pe) => pe.status === 'not_supported'
  );

  const rejectedItems: ReportItemEntry[] = [];

  for (const pe of contraindicatedEvals) {
    const evPayload = collectRulePayload(
      decision,
      getRulesForProcedure(pe.procedureId),
      pe.evidenceIds,
      [tokens.age_physis, tokens.mpflCartilage, tokens.trochlea, tokens.cdi],
      `${pe.rationaleCs} Kontraindikace: ${pe.contraindicationsCs.join('; ')}`
    );
    rejectedItems.push({
      id: `proc-contra-${pe.procedureId}`,
      titleCs: pe.nameCs,
      valueOrStatusCs: 'KONTRAINDIKOVANÝ VÝKON',
      summaryCs: pe.rationaleCs,
      semanticColor: 'red',
      semanticLabelCs: 'Kontraindikovaný výkon',
      semanticKind: 'procedure_contraindicated',
      ...evPayload,
    });
  }

  // Always include isolated lateral release contraindication if not already listed from matrix
  if (
    !rejectedItems.some((i) => i.id.includes('isolated_lateral_release')) &&
    decision.contraindicatedProcedures.some(
      (p) => p.procedureId === 'isolated_lateral_release'
    )
  ) {
    const ilr = decision.contraindicatedProcedures.find(
      (p) => p.procedureId === 'isolated_lateral_release'
    )!;
    rejectedItems.push({
      id: 'proc-contra-isolated_lateral_release',
      titleCs: ilr.nameCs,
      valueOrStatusCs: 'KONTRAINDIKOVANÝ VÝKON',
      summaryCs: ilr.rationaleCs,
      semanticColor: 'red',
      semanticLabelCs: 'Kontraindikovaný výkon',
      semanticKind: 'procedure_contraindicated',
      ...collectRulePayload(
        decision,
        ['PFTP-SAFE-004'],
        ilr.evidenceIds,
        [tokens.passiveTilt, tokens.pattern],
        ilr.rationaleCs
      ),
    });
  }

  if (notSupportedEvals.length > 0) {
    rejectedItems.push({
      id: 'proc-not-supported-summary',
      titleCs: `Výkony nepodporované dostupnými nálezy (${notSupportedEvals.length})`,
      valueOrStatusCs: 'Nedoporučeno pro absenci příslušného driveru',
      summaryCs: notSupportedEvals.map((p) => p.shortNameCs).join(', '),
      semanticColor: 'gray',
      semanticLabelCs: 'Nedoporučeno / bez anatomické indikace',
      semanticKind: 'procedure_not_supported',
      ...collectRulePayload(
        decision,
        ['PFTP-DIAG-001', 'PFTP-DIAG-002', 'PFTP-DIAG-003'],
        ['dejour_2021_guidelines'],
        [tokens.trochlea, tokens.cdi, tokens.ttTg, tokens.torsionAxis],
        'Tyto operační výkony nemají v zadaných datech odpovídající klinickou ani anatomickou příčinu.'
      ),
    });
  }

  const section8: StructuredReportSection = {
    order: 8,
    id: 'not_recommended_or_contraindicated',
    headingCs: '8. Nedoporučené nebo kontraindikované výkony',
    conciseSummaryCs: `${contraindicatedEvals.length + (rejectedItems.some((i) => i.id.includes('isolated_lateral_release')) && !contraindicatedEvals.some((c) => c.procedureId === 'isolated_lateral_release') ? 1 : 0)} kontraindikovaných · ${notSupportedEvals.length} bez indikace`,
    items: rejectedItems,
  };

  // =========================================================================
  // 9. CHYBĚJÍCÍ ÚDAJE (gray)
  // =========================================================================
  const missingItems: ReportItemEntry[] = [];

  for (const [idx, gap] of decision.diagnosticWorkupGapsCs.entries()) {
    missingItems.push({
      id: `gap-workup-${idx}`,
      titleCs: 'Chybějící diagnostický nebo klinický údaj',
      valueOrStatusCs: 'Nedostatek údajů',
      summaryCs: gap,
      semanticColor: 'gray',
      semanticLabelCs: 'Nedostatek údajů',
      semanticKind: 'missing_gap',
      ...collectRulePayload(
        decision,
        ['PFTP-DIAG-002', 'PFTP-DIAG-003', 'PFTP-SAFE-001'],
        ['esska_2024_part1', 'seitlinger_2012_ttpcl'],
        [tokens.cdi, tokens.ttTg, tokens.apprehension, tokens.age_physis],
        gap
      ),
    });
  }

  const insufficientProcs = decision.procedureEvaluations.filter(
    (pe) => pe.status === 'insufficient_data'
  );
  for (const pe of insufficientProcs) {
    missingItems.push({
      id: `gap-proc-${pe.procedureId}`,
      titleCs: `Nelze posoudit: ${pe.shortNameCs}`,
      valueOrStatusCs: 'Chybí podklad pro rozhodnutí o výkonu',
      summaryCs: pe.missingDataCs ?? pe.rationaleCs,
      semanticColor: 'gray',
      semanticLabelCs: 'Nedostatek údajů',
      semanticKind: 'missing_gap',
      ...collectRulePayload(
        decision,
        getRulesForProcedure(pe.procedureId),
        pe.evidenceIds,
        [tokens.age_physis, tokens.ttTg, tokens.torsionAxis, tokens.mpflCartilage],
        pe.missingDataCs ?? pe.rationaleCs
      ),
    });
  }

  const section9: StructuredReportSection = {
    order: 9,
    id: 'missing_data',
    headingCs: '9. Chybějící údaje',
    conciseSummaryCs:
      missingItems.length > 0
        ? `${missingItems.length} položek vyžadujících doplnění před definitivním plánem`
        : 'Všechny klíčové vstupy pro aktuální rozhodnutí jsou zadány',
    items:
      missingItems.length > 0
        ? missingItems
        : [
            {
              id: 'gap-none',
              titleCs: 'Základní klinická a zobrazovací sada je kompletní',
              valueOrStatusCs: 'Bez kritických diagnostických mezer',
              summaryCs:
                'Pro aktuální úroveň rozhodnutí nechybí povinné klinické ani zobrazovací parametry.',
              semanticColor: 'green',
              semanticLabelCs: 'Kompletní údaje',
              semanticKind: 'clinical_state',
              ...collectRulePayload(
                decision,
                ['PFTP-DIAG-001', 'PFTP-DIAG-002', 'PFTP-DIAG-003'],
                ['esska_2024_part1'],
                [tokens.cdi, tokens.ttTg, tokens.trochlea],
                'Základní vstupy jsou zadány a validní.'
              ),
            },
          ],
  };

  const sections: StructuredReportSection[] = [
    section1,
    section2,
    section3,
    section4,
    section5,
    section6,
    section7,
    section8,
    section9,
  ];

  const hasClinicalNote = Boolean(patientCase.clinicalNote?.trim());
  const contralateralLabel =
    anamnesis.contralateralStatus === 'unknown'
      ? 'kontralaterálně neznámo'
      : resolveContralateralPositive(anamnesis)
      ? 'kontralaterální instabilita ANO'
      : 'kontralaterálně klidné';

  const patientContextLineCs = anonymized
    ? `[ANONYMIZOVANÝ PACIENT] · ${sideLabel} · Věk ${anamnesis.age} let (${physisLabel}) · ${contralateralLabel}`
    : `${sideLabel} · Věk ${anamnesis.age} let (${physisLabel}) · ${contralateralLabel}${
        hasClinicalNote ? ` · Poznámka: ${patientCase.clinicalNote!.trim()}` : ''
      }`;

  return {
    generatedAtIso: now.toISOString(),
    anonymized,
    headerBannerCs: anonymized
      ? 'ANONYMIZOVANÝ KLINICKÝ REPORT – PFTP (bez osobních identifikátorů pacienta)'
      : 'AMBULANTNÍ ORTOPEDICKÝ REPORT – PFTP',
    titleCs: anonymized
      ? `Anonymizovaný klinický report PFTP – ${sideLabel}`
      : `Ambulantní zpráva PFTP – ${sideLabel}`,
    patientContextLineCs,
    redactedFieldsNoticeCs: anonymized
      ? 'Anonymní režim: přesné datum vyšetření, volná ambulantní poznámka a případné osobní identifikátory jsou z výstupu odstraněny.'
      : null,
    sections,
    surgeonDisclaimerCs:
      'UPOZORNĚNÍ: PFTP je odborně nevalidovaný podpůrný nástroj; automatické unit a integrační testy neprokazují klinickou validitu ani bezpečnost v praxi. Konečná indikace, volba konkrétní operační techniky a posouzení kontraindikací jsou vždy v kompetenci ošetřujícího ortopedického chirurga po posouzení kompletní zobrazovací dokumentace a preferencí pacienta. Systém PFTP nevypočítává vlastní procentuální jistotu doporučení.',
  };
}
