import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PATIENT_CASE } from '../data/presets';
import { evaluateClinicalCase } from '../engine/clinicalEngine';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';
import { PatientCase } from '../models/clinical';
import { generateOutpatientReport } from '../report/reportGenerator';
import { DECISION_RULES_DATABASE, RULES_DATABASE_VERSION } from '../rules/decisionRulesDb';

function makeBaseCase(overrides: {
  anamnesis?: Partial<PatientCase['anamnesis']>;
  clinical?: Partial<PatientCase['clinical']>;
  imaging?: Partial<PatientCase['imaging']>;
  revisionDiagnostics?: PatientCase['revisionDiagnostics'];
} = {}): PatientCase {
  const base = structuredClone(DEFAULT_PATIENT_CASE);
  return {
    ...base,
    anamnesis: {
      ...base.anamnesis,
      ...overrides.anamnesis,
    },
    clinical: {
      ...base.clinical,
      ...overrides.clinical,
    },
    imaging: {
      ...base.imaging,
      ...overrides.imaging,
    },
    revisionDiagnostics: overrides.revisionDiagnostics ?? base.revisionDiagnostics,
  };
}

test('Evidence revision: all rules separately evaluate diagnostic, prognostic, and therapeutic domains', () => {
  const severeOpiCase = makeBaseCase({
    anamnesis: {
      age: 23,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '4_plus',
      rehabStatus: 'completed_ineffective',
      rehabCompleted: true,
    },
    clinical: {
      apprehensionTest: 'positive',
      jSign: 'marked',
    },
    imaging: {
      catonDeschampsIndex: 1.35,
      speRatio: 0.35,
      ttTgMm: 23,
      ttTgModality: 'ct',
      ttPclMm: 24,
      sulcusAngleDeg: 162,
      lateralTrochlearInclinationDeg: 10,
      trochlearBumpMm: 6.5,
      trochlearDysplasia: 'dejour_B',
      mpflStatus: 'attenuated_chronic',
      chondralLesionStatus: 'absent',
      pfOsteoarthritisStatus: 'absent',
    },
  });

  const decision = evaluateClinicalCase(severeOpiCase);
  assert.equal(decision.rulesDatabaseVersion, RULES_DATABASE_VERSION);
  assert.equal(decision.evaluatedRules.length, DECISION_RULES_DATABASE.length);

  for (const rule of decision.evaluatedRules) {
    assert.ok(rule.targetCohort, `${rule.id} missing targetCohort`);
    assert.ok(rule.evidenceDomains.diagnostic, `${rule.id} missing diagnostic domain`);
    assert.ok(rule.evidenceDomains.prognostic, `${rule.id} missing prognostic domain`);
    assert.ok(rule.evidenceDomains.therapeutic, `${rule.id} missing therapeutic domain`);

    if (!rule.activeInEngine) {
      assert.equal(rule.triggered, false);
      assert.equal(rule.indicationCriteriaMet, false);
      assert.equal(rule.evidenceDomains.diagnostic.applicable, false);
      assert.equal(rule.evidenceDomains.prognostic.applicable, false);
      assert.equal(rule.evidenceDomains.therapeutic.applicable, false);
      assert.equal(rule.evidenceDomains.therapeutic.statusMet, false);
    }

    // Diagnostic, risk-factor, and safety rules NEVER establish therapeutic surgical indication alone
    if (
      rule.ruleRole === 'diagnostic_threshold' ||
      rule.ruleRole === 'risk_factor' ||
      rule.ruleRole === 'safety_contraindication'
    ) {
      assert.equal(
        rule.indicationCriteriaMet,
        false,
        `${rule.id} (${rule.ruleRole}) must never set indicationCriteriaMet=true`
      );
      assert.equal(
        rule.evidenceDomains.therapeutic.statusMet,
        false,
        `${rule.id} (${rule.ruleRole}) must never set therapeutic.statusMet=true`
      );
    }
  }
});

test('Diagnostic abnormality without objective instability never proves surgical indication (PPI / extreme MRI numbers)', () => {
  const painWithSevereMorphology = makeBaseCase({
    anamnesis: {
      age: 24,
      physealStatus: 'closed',
      dislocationPattern: 'pain_without_instability',
      priorDislocationsCount: '0',
      rehabStatus: 'not_done',
    },
    clinical: {
      apprehensionTest: 'negative',
      jSign: 'absent',
    },
    imaging: {
      catonDeschampsIndex: 1.38,
      ttTgMm: 24,
      ttTgModality: 'ct',
      ttPclMm: 24,
      trochlearBumpMm: 6.5,
      trochlearDysplasia: 'dejour_D',
      sulcusAngleDeg: 164,
      lateralTrochlearInclinationDeg: 9,
      femoralAnteversionDeg: 32,
      mechanicalValgusDeg: 7,
    },
  });

  const decision = evaluateClinicalCase(painWithSevereMorphology);
  assert.equal(decision.phenotype.phenotypeId, 'potential_patellar_instability');
  assert.equal(decision.strategy, 'conservative_primary');

  const indRules = decision.evaluatedRules.filter((r) => r.ruleRole === 'surgical_indication');
  for (const r of indRules) {
    assert.equal(r.indicationCriteriaMet, false, `${r.id} must not indicate surgery without OPI`);
    assert.equal(r.evidenceDomains.therapeutic.statusMet, false);
  }

  // Diagnostic rules detect anatomy without creating surgical indication
  const diagTriggered = decision.evaluatedRules.filter(
    (r) =>
      r.activeInEngine &&
      r.ruleRole === 'diagnostic_threshold' &&
      r.evidenceDomains.diagnostic.statusMet
  );
  assert.equal(diagTriggered.length, 4);
  for (const d of diagTriggered) {
    assert.equal(d.evidenceDomains.therapeutic.statusMet, false);
  }
});

test('Observational and consensus basis without RCT proof is explicitly disclosed in surgical rules', () => {
  const recurrentCase = makeBaseCase({
    anamnesis: {
      age: 22,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
      rehabCompleted: true,
    },
    clinical: {
      apprehensionTest: 'positive',
      jSign: 'marked',
    },
    imaging: {
      catonDeschampsIndex: 1.34,
      speRatio: 0.38,
      ttTgMm: 22,
      ttTgModality: 'ct',
      ttPclMm: 23,
      trochlearBumpMm: 6,
      trochlearDysplasia: 'dejour_B',
    },
  });

  const decision = evaluateClinicalCase(recurrentCase);
  const ind004 = decision.evaluatedRules.find((r) => r.id === 'PFTP-IND-004');
  assert.ok(ind004);
  assert.equal(ind004.evidenceDomains.therapeutic.statusMet, true);
  assert.equal(ind004.evidenceDomains.therapeutic.evidenceBasis, 'observational_and_consensus');
  assert.match(ind004.evidenceDomains.therapeutic.evidenceBasisLabelCs, /observační|konsenzus|RCT/i);
  assert.match(
    ind004.evidenceDomains.therapeutic.clinicalOutcomePriorityCs,
    /recidiv|funkc|komplikac/i
  );
});

test('Population outcomes strictly separate 1st dislocation, isolated MPFL, and combined procedures without cross-transfer', () => {
  const recurrentSimple = makeBaseCase({
    anamnesis: {
      age: 21,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: {
      apprehensionTest: 'positive',
    },
    imaging: {
      catonDeschampsIndex: 1.05,
      ttTgMm: 13,
      ttTgModality: 'ct',
      trochlearBumpMm: 2,
      sulcusAngleDeg: 146,
      lateralTrochlearInclinationDeg: 18,
    },
  });

  const decision = evaluateClinicalCase(recurrentSimple);
  assert.equal(decision.populationOutcomes.length, 3);
  const firstCohort = decision.populationOutcomes.find((p) => p.cohortId === 'first_time_dislocation');
  const mpflCohort = decision.populationOutcomes.find((p) => p.cohortId === 'isolated_mpfl');
  const combinedCohort = decision.populationOutcomes.find((p) => p.cohortId === 'combined_procedures');

  assert.ok(firstCohort && mpflCohort && combinedCohort);
  assert.equal(firstCohort.relevanceForCurrentCase, 'not_applicable');
  assert.equal(mpflCohort.relevanceForCurrentCase, 'primary_applicable');
  assert.equal(combinedCohort.relevanceForCurrentCase, 'not_applicable');

  for (const pop of decision.populationOutcomes) {
    assert.ok(pop.nonTransferWarningCs.length > 20);
    assert.ok(pop.clinicalOutcomesSummaryCs.length > 20);
  }

  for (const rf of decision.riskStratification.mainRecurrenceRiskFactors) {
    assert.ok(rf.validatedCohorts.length >= 1, `${rf.id} missing validatedCohorts`);
    assert.ok(rf.cohortApplicabilityNoteCs.length > 20, `${rf.id} missing applicability note`);
  }

  const hyperRf = decision.riskStratification.mainRecurrenceRiskFactors.find(
    (rf) => rf.id === 'hyperlaxity'
  );
  assert.ok(hyperRf && !hyperRf.validatedCohorts.includes('first_time_dislocation'));
});

test('Removal of unvalidated Dejour 4-factor cutoff: non-PISS recreational 1st-time dislocation stays conservative despite multiple anatomical findings', () => {
  const firstTimeRecreational = makeBaseCase({
    anamnesis: {
      age: 22,
      physealStatus: 'closed',
      dislocationPattern: 'first_time',
      priorDislocationsCount: '1',
      activityLevel: 'recreational',
      functionalLimitation: 'sport_only',
      patientPreference: 'open_to_early_surgery',
      enableOptionalPissScore: false,
    },
    clinical: {
      apprehensionTest: 'positive',
    },
    imaging: {
      osteochondralFracture: 'none',
      catonDeschampsIndex: 1.28,
      ttTgMm: 22,
      ttTgModality: 'ct',
      trochlearDysplasia: 'dejour_B',
      trochlearBumpMm: 5.5,
    },
  });

  const decision = evaluateClinicalCase(firstTimeRecreational);
  assert.equal(decision.riskStratification.pissEnabled, false);
  assert.equal(decision.strategy, 'conservative_primary');
});

test('Reports propagate 3-domain breakdown, cohort separation, and forbid custom certainty percentages or GRADE', () => {
  const revCase = makeBaseCase({
    anamnesis: {
      age: 25,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '4_plus',
      rehabStatus: 'completed_ineffective',
      previousStabilizationSurgery: 'mpfl',
    },
    clinical: {
      apprehensionTest: 'positive',
      jSign: 'marked',
    },
    imaging: {
      catonDeschampsIndex: 1.32,
      speRatio: 0.4,
      ttTgMm: 21,
      ttTgModality: 'ct',
      ttPclMm: 23,
      trochlearBumpMm: 6,
    },
    revisionDiagnostics: {
      femoralTunnelPosition: 'malpositioned_anterior_proximal',
      graftStatus: 'elongated_insufficient',
      missedBonyDrivers: 'unaddressed_dysplasia_alta_tttg',
      priorHardwareConflict: 'none',
    },
  });

  const decision = evaluateClinicalCase(revCase);
  const report = generateOutpatientReport(revCase, decision);

  assert.match(report.plainTextCs, /odborně nevalidovaný podpůrný nástroj/i);
  assert.match(report.plainTextCs, /Oddělení výsledků podle populace/i);
  assert.doesNotMatch(report.plainTextCs, /\bGRADE\b/i);

  const itemsWithEvidence = report.structuredReport.sections.flatMap((s) => s.items);
  assert.ok(itemsWithEvidence.some((it) => Boolean(it.evidenceDetails.threeDomainSummaryCs)));
  assert.match(report.plainTextCs, /Huntington/i);
  assert.match(report.plainTextCs, /PMID 33954219/i);
});

test('Prognostická aktualizace: Huntington 2020, Dandu 2025 a PMID 33954219 mají přesné identifikátory, OR a ochranné guardraily', () => {
  const huntington = EVIDENCE_DATABASE['huntington_2020_recurrence'];
  const dandu = EVIDENCE_DATABASE['dandu_2025_mpfl_failure'];
  const jsign = EVIDENCE_DATABASE['pmid_33954219_jsign'];

  assert.ok(huntington && huntington.doi === '10.1177/0363546519888467');
  assert.match(huntington.verifiedFindingsCs, /4,15/);
  assert.match(huntington.verifiedFindingsCs, /2,87/);
  assert.match(huntington.verifiedFindingsCs, /2,72/);
  assert.match(huntington.verifiedFindingsCs, /2,61/);
  assert.match(huntington.verifiedFindingsCs, /2,38/);

  assert.ok(dandu && dandu.doi === '10.1177/03635465241266594');
  assert.match(dandu.verifiedFindingsCs, /3,28/);
  assert.match(dandu.verifiedFindingsCs, /2,72/);
  assert.match(dandu.verifiedFindingsCs, /TT–TG nebyla .*statisticky významným/i);

  assert.ok(jsign && jsign.pmid === '33954219' && jsign.doi === '10.1177/2325967121995803');
  assert.match(jsign.verifiedFindingsCs, /3,04/);
});

test('Pozitivní J-sign (OR 3,04) a CDI > 1,3 (OR 2,72) vedou k důkladnému posouzení kombinace bez automatické indikace kostní operace', () => {
  // 1. Samotný pozitivní J-sign bez kostních deformit
  const jSignOnlyCase = makeBaseCase({
    anamnesis: {
      age: 22,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: {
      apprehensionTest: 'positive',
      jSign: 'mild',
    },
    imaging: {
      catonDeschampsIndex: 1.12,
      ttTgMm: 14,
      ttTgModality: 'ct',
      trochlearDysplasia: 'none',
      trochlearBumpMm: 2,
      sulcusAngleDeg: 145,
      lateralTrochlearInclinationDeg: 18,
    },
  });

  const jSignDecision = evaluateClinicalCase(jSignOnlyCase);
  const risk002 = jSignDecision.evaluatedRules.find((r) => r.id === 'PFTP-RISK-002')!;
  assert.equal(risk002.triggered, true);
  assert.equal(risk002.indicationCriteriaMet, false);
  assert.equal(risk002.evidenceDomains.therapeutic.statusMet, false);
  assert.equal(
    jSignDecision.riskStratification.prognosticStudyContext?.isolatedMpflNeedsThoroughCombinedReview,
    true
  );
  assert.ok(jSignDecision.referencedEvidenceIds.includes('pmid_33954219_jsign'));
  assert.ok(jSignDecision.clinicalAlertsCs.some((a) => a.includes('PMID 33954219') && a.includes('nikoliv')));

  // Nesmí automaticky indikovat TTO ani trochleoplastiku jen kvůli J-signu
  assert.ok(
    !jSignDecision.recommendedProcedures.some(
      (p) =>
        p.procedureId === 'tto_distalization' ||
        p.procedureId === 'tto_elmslie_trillat' ||
        p.procedureId === 'trochleoplasty_bereiter_dejour'
    )
  );
  const mpflEval = jSignDecision.procedureEvaluations.find(
    (p) => p.procedureId === 'mpfl_reconstruction'
  )!;
  assert.match(mpflEval.rationaleCs, /důkladnějšímu posouzení potřeby kombinované korekce/i);
  assert.match(mpflEval.rationaleCs, /nikoliv/i);

  // 2. Izolovaně vysoké TT-TG bez bumpu, CDI > 1,3 či pozitivního J-signu neaktivuje PFTP-RISK-002 jako selhání MPFL
  const ttTgOnlyCase = makeBaseCase({
    anamnesis: {
      age: 23,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: {
      apprehensionTest: 'positive',
      jSign: 'absent',
    },
    imaging: {
      catonDeschampsIndex: 1.08,
      ttTgMm: 22,
      ttTgModality: 'ct',
      ttPclMm: 25,
      trochlearGrooveMedialization: 'absent',
      tibiofemoralRotationDeg: 5,
      trochlearDysplasia: 'none',
      trochlearBumpMm: 2,
      sulcusAngleDeg: 144,
      lateralTrochlearInclinationDeg: 19,
    },
  });

  const ttTgDecision = evaluateClinicalCase(ttTgOnlyCase);
  const ttTgRisk002 = ttTgDecision.evaluatedRules.find((r) => r.id === 'PFTP-RISK-002')!;
  assert.equal(ttTgRisk002.triggered, false);
  assert.equal(
    ttTgDecision.riskStratification.prognosticStudyContext?.isolatedMpflNeedsThoroughCombinedReview,
    false
  );
  assert.match(
    ttTgDecision.riskStratification.prognosticStudyContext?.isolatedMpflReviewSummaryCs ?? '',
    /nebylo v metaanalýze Dandu et al\. \(AJSM 2025\) statisticky významným prediktorem/i
  );

  // 3. Guardrail proti sčítání/násobení OR a převodu na absolutní % pravděpodobnost
  const firstDislocationDecision = evaluateClinicalCase(DEFAULT_PATIENT_CASE);
  const pCtx = firstDislocationDecision.riskStratification.prognosticStudyContext!;
  assert.match(pCtx.oddsRatioStatisticalGuardrailCs, /nesmí sčítat ani násobit/i);
  assert.match(pCtx.oddsRatioStatisticalGuardrailCs, /absolutní procentuální pravděpodobnost/i);
  assert.ok(firstDislocationDecision.referencedEvidenceIds.includes('huntington_2020_recurrence'));
  // PFTP-RISK-002 nesmí být aktivováno v 1. luxaci
  assert.equal(
    firstDislocationDecision.evaluatedRules.find((r) => r.id === 'PFTP-RISK-002')!.triggered,
    false
  );
});

test('Revize výběru operačních výkonů: TT-TG (PMC10722933), CDI (1,2 vs 1,3), Dejour (A–D vs 3.0), SPE (Pintore 2026), J-sign, patelární tilt a klasifikace kostních výkonů', () => {
  // 1. Evidence DB obsahuje PMC10722933 (Guevel 2023) a Pintore et al. 2026 (DOI 10.1016/j.jisako.2026.101177) s limity
  const guevel = EVIDENCE_DATABASE['guevel_2023_tto_mpfl'];
  assert.ok(guevel);
  assert.equal(guevel.pmcid, 'PMC10722933');
  assert.match(guevel.pmidOrDoi ?? '', /PMC10722933/i);
  assert.ok(guevel.methodologicalNoteCs && guevel.methodologicalNoteCs.length > 20);

  const pintore = EVIDENCE_DATABASE['pintore_2026_spe_distalization'];
  assert.ok(pintore);
  assert.equal(pintore.doi, '10.1016/j.jisako.2026.101177');
  assert.match(pintore.verifiedFindingsCs, /hodnocení výsledku/i);

  const dejour3 = EVIDENCE_DATABASE['dejour_2025_mri_v3'];
  assert.ok(dejour3);
  assert.match(dejour3.verifiedFindingsCs, /diagnosticky/i);
  assert.match(dejour3.verifiedFindingsCs, /nikoliv.*prediktor/i);

  // 2. TT-TG > 20 mm (CT 23 mm) bez klinického maltrackingu (J-sign absent) nedává automaticky supported medializaci
  const highTtTgNoJ = makeBaseCase({
    anamnesis: {
      age: 24,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: {
      apprehensionTest: 'positive',
      jSign: 'absent',
      passiveTiltCorrectability: 'correctable',
    },
    imaging: {
      catonDeschampsIndex: 1.08,
      ttTgMm: 23,
      ttTgModality: 'ct',
      ttPclMm: 26,
      trochlearGrooveMedialization: 'absent',
      tibiofemoralRotationDeg: 4,
      trochlearDysplasia: 'none',
      trochlearBumpMm: 2,
      sulcusAngleDeg: 142,
      lateralTrochlearInclinationDeg: 19,
    },
  });
  const tttgNoJDecision = evaluateClinicalCase(highTtTgNoJ);
  assert.equal(
    tttgNoJDecision.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!.status,
    'conditional'
  );
  assert.ok(tttgNoJDecision.referencedEvidenceIds.includes('guevel_2023_tto_mpfl'));

  // 3. CDI diagnostická hranice (> 1,2, např. 1,24) vs prognostická (> 1,3, např. 1,36) bez J-signu -> žádná neindikuje automaticky distalizaci
  const diagCdiCase = makeBaseCase({
    anamnesis: {
      age: 23,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: { apprehensionTest: 'positive', jSign: 'absent' },
    imaging: { catonDeschampsIndex: 1.24, speRatio: 0.14 },
  });
  const diagCdiDecision = evaluateClinicalCase(diagCdiCase);
  assert.equal(
    diagCdiDecision.procedureEvaluations.find((p) => p.procedureId === 'tto_distalization')!.status,
    'not_supported'
  );
  assert.ok(diagCdiDecision.referencedEvidenceIds.includes('pintore_2026_spe_distalization'));

  const progCdiNoJ = makeBaseCase({
    anamnesis: {
      age: 23,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: { apprehensionTest: 'positive', jSign: 'absent' },
    imaging: { catonDeschampsIndex: 1.36, speRatio: 0.11 },
  });
  const progCdiNoJDecision = evaluateClinicalCase(progCdiNoJ);
  assert.equal(
    progCdiNoJDecision.procedureEvaluations.find((p) => p.procedureId === 'tto_distalization')!.status,
    'conditional'
  );

  // S výrazným J-signem a CDI 1,36 je distalizace podporovaná
  const progCdiMarkedJ = makeBaseCase({
    anamnesis: {
      age: 23,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: { apprehensionTest: 'positive', jSign: 'marked' },
    imaging: { catonDeschampsIndex: 1.36, speRatio: 0.1 },
  });
  const progCdiMarkedJDecision = evaluateClinicalCase(progCdiMarkedJ);
  assert.equal(
    progCdiMarkedJDecision.procedureEvaluations.find((p) => p.procedureId === 'tto_distalization')!.status,
    'supported'
  );
  assert.ok(
    progCdiMarkedJDecision.clinicalAlertsCs.some((a) => /J-sign/i.test(a) && /3,04|33954219/i.test(a))
  );

  // 4. Patelární tilt: vysoký numerický tilt (28°) při korigovatelném pasivním tiltu nesmí indikovat retinakulární výkon
  const numericTiltCase = makeBaseCase({
    anamnesis: {
      age: 22,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: {
      apprehensionTest: 'positive',
      passiveTiltCorrectability: 'correctable',
      patellarGlide: 'normal',
    },
    imaging: {
      patellarTiltDeg: 28,
    },
  });
  const numericTiltDecision = evaluateClinicalCase(numericTiltCase);
  assert.equal(
    numericTiltDecision.procedureEvaluations.find((p) => p.procedureId === 'lateral_lengthening')!.status,
    'not_supported'
  );
  assert.ok(
    !numericTiltDecision.recommendedProcedures.some((p) => p.procedureId === 'lateral_lengthening')
  );

  // Pouze klinicky prokázaná kontraktura podporuje Z-prodloužení laterálního retinakula
  const contractureTiltCase = makeBaseCase({
    anamnesis: {
      age: 22,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
    },
    clinical: {
      apprehensionTest: 'positive',
      passiveTiltCorrectability: 'not_correctable',
      patellarGlide: 'fixed_lateral',
    },
    imaging: {
      patellarTiltDeg: 14,
    },
  });
  const contractureTiltDecision = evaluateClinicalCase(contractureTiltCase);
  assert.equal(
    contractureTiltDecision.procedureEvaluations.find((p) => p.procedureId === 'lateral_lengthening')!.status,
    'supported'
  );

  // 5. Každý navrhovaný i hodnocený kostní výkon má klasifikaci evidence (komparativní / observační / expertní konsenzus) a nezávislé klinické zdůvodnění
  const expectedBonyBasis: Record<string, 'comparative_studies' | 'observational_studies' | 'expert_consensus'> = {
    tto_elmslie_trillat: 'comparative_studies',
    tto_combined_medial_distal: 'comparative_studies',
    trochleoplasty_bereiter_dejour: 'comparative_studies',
    tto_distalization: 'observational_studies',
    tto_fulkerson: 'observational_studies',
    derotation_dfo: 'observational_studies',
    derotation_tibial: 'observational_studies',
    varus_dfo: 'expert_consensus',
    guided_growth_valgus: 'expert_consensus',
  };

  for (const [procId, expectedBasis] of Object.entries(expectedBonyBasis)) {
    const ev = progCdiMarkedJDecision.procedureEvaluations.find((p) => p.procedureId === procId);
    assert.ok(ev, `Chybí hodnocení kostního výkonu ${procId}`);
    assert.equal(ev!.isBonyCorrection, true);
    assert.equal(ev!.bonyCorrectionEvidenceBasis, expectedBasis);
    assert.ok(ev!.bonyCorrectionEvidenceLabelCs && ev!.bonyCorrectionEvidenceLabelCs.length > 5);
    assert.ok(ev!.bonyCorrectionJustificationCs && ev!.bonyCorrectionJustificationCs.length > 30);
  }

  // Měkkotkáňové a chrupavčité výkony nejsou označeny jako kostní korekce
  const mpflEv = progCdiMarkedJDecision.procedureEvaluations.find(
    (p) => p.procedureId === 'mpfl_reconstruction'
  )!;
  assert.notEqual(mpflEv.isBonyCorrection, true);
  assert.equal(mpflEv.bonyCorrectionEvidenceBasis, undefined);

  // Doporučené kostní výkony v reportu nesou klasifikaci evidence i nezávislé klinické zdůvodnění
  const distalRec = progCdiMarkedJDecision.recommendedProcedures.find(
    (p) => p.procedureId === 'tto_distalization'
  );
  assert.ok(distalRec);
  assert.equal(distalRec!.isBonyCorrection, true);
  assert.equal(distalRec!.bonyCorrectionEvidenceBasis, 'observational_studies');
  assert.ok(distalRec!.bonyCorrectionJustificationCs);

  const report = generateOutpatientReport(progCdiMarkedJ, progCdiMarkedJDecision);
  assert.match(report.plainTextCs, /observační studie/i);
  assert.match(report.plainTextCs, /Zdůvodnění kostní korekce:/i);
  assert.match(report.plainTextCs, /Nezávislé zdůvodnění distalizační TTO/i);
  const s6 = report.structuredReport.sections.find(
    (s) => s.id === 'considered_procedures'
  )!;
  assert.ok(s6.items.some((item) => /observační studie/i.test(item.summaryCs)));
});
