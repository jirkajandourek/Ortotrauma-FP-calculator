import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  computeCdiFromDistances,
  computeSpeFromDistances,
  MEASUREMENT_METHODOLOGIES,
  validateImagingMeasurements,
} from '../data/measurementMethodologies';
import { CLINICAL_PRESETS, DEFAULT_PATIENT_CASE } from '../data/presets';
import { evaluateClinicalCase } from '../engine/clinicalEngine';
import { evaluateConditionalDiagnostics } from '../engine/conditionalDiagnostics';
import { computeAutoDejourV3 } from '../engine/dejourV3';
import { EVIDENCE_DATABASE, getEvidenceList } from '../evidence/evidenceDb';
import { filterEvidenceLibrary } from '../evidence/studyLibraryFilter';
import { PatientCase } from '../models/clinical';
import { generateOutpatientReport } from '../report/reportGenerator';
import { buildStructuredClinicalReport } from '../report/structuredReportBuilder';

function cloneCase(base: PatientCase): PatientCase {
  return JSON.parse(JSON.stringify(base)) as PatientCase;
}

function cleanCaseForBaseline(base: PatientCase): PatientCase {
  const c = cloneCase(base);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.priorDislocationsCount = '2_3';
  c.anamnesis.rehabCompleted = true;
  c.anamnesis.rehabStatus = 'completed_ineffective';
  c.clinical.apprehensionTest = 'positive';
  c.clinical.jSign = 'absent';
  c.clinical.patellarGlide = 'hypermobile';
  c.clinical.passiveTiltCorrectability = 'correctable';
  c.clinical.effusion = 'none';
  c.imaging.osteochondralFracture = 'none';
  c.imaging.trochlearDysplasia = 'none';
  c.imaging.dejourV3Direct = 'none';
  c.imaging.catonDeschampsIndex = 1.05;
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 12;
  c.imaging.ttPclMm = null;
  c.imaging.sulcusAngleDeg = 142;
  c.imaging.sulcusAngleUnmeasurable = false;
  c.imaging.lateralTrochlearInclinationDeg = 19;
  c.imaging.ltiUnmeasurable = false;
  c.imaging.trochlearBumpMm = 2;
  c.imaging.speRatio = null;
  c.imaging.femoralAnteversionDeg = null;
  c.imaging.externalTibialTorsionDeg = null;
  c.imaging.mechanicalValgusDeg = null;
  c.imaging.chondralLesionStatus = 'absent';
  c.imaging.pfOsteoarthritisStatus = 'absent';
  c.imaging.cartilageStatus = 'normal';
  return c;
}

// ===========================================================================
// INTEGRAČNÍ TESTY PRO VŠECH 18 POVINNÝCH KLINICKÝCH SCÉNÁŘŮ
// ===========================================================================

test('Scénář 01: První nekomplikovaná luxace -> konzervativní léčba, PISS nízké, bez zbytečných panelů', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  const plan = evaluateConditionalDiagnostics(c, false);
  const decision = evaluateClinicalCase(c);
  const report = generateOutpatientReport(c, decision);

  assert.equal(decision.phenotype.phenotypeId, 'first_time_dislocation');
  assert.equal(decision.strategy, 'conservative_primary');
  assert.equal(decision.riskStratification.pissApplicable, true);
  assert.equal(decision.riskStratification.pissScore, 0);
  assert.equal(decision.recommendedProcedures.length, 0);
  assert.equal(plan.highTttgEtiology.visible, false);
  assert.equal(plan.torsionalProfile.visible, false);
  assert.equal(plan.coronalValgus.visible, false);
  assert.equal(plan.speEngagement.visible, false);
  assert.equal(plan.revisionPanel.visible, false);
  assert.equal(report.structuredReport.sections.length, 9);
  assert.equal(report.structuredReport.sections[4].items[0].semanticColor, 'green');
});

test('Scénář 02: První luxace s osteochondrálním fragmentem -> urgentní operační refixace + MPFL', () => {
  const preset = CLINICAL_PRESETS.find((p) => p.id === 'first_ocf_urgent')!;
  const decision = evaluateClinicalCase(preset.patientCase);
  const report = generateOutpatientReport(preset.patientCase, decision);

  assert.equal(decision.urgentTriage.isUrgent, true);
  assert.equal(decision.urgentTriage.electiveAlgorithmInterrupted, true);
  assert.equal(decision.strategy, 'surgical_urgent_osteochondral');
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'ocf_fixation'));
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));
  assert.ok(report.structuredReport.sections[4].items.some((i) => i.semanticColor === 'red'));
});

test('Scénář 03: Recidivující instabilita bez závažné kostní abnormality -> izolovaná rekonstrukce MPFL', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  const decision = evaluateClinicalCase(c);

  assert.equal(decision.phenotype.phenotypeId, 'objective_patellar_instability');
  assert.equal(decision.strategy, 'surgical_indicated');
  assert.equal(decision.recommendedProcedures.length, 1);
  assert.equal(decision.recommendedProcedures[0].procedureId, 'mpfl_reconstruction');
  const mpflEval = decision.procedureEvaluations.find((p) => p.procedureId === 'mpfl_reconstruction')!;
  assert.equal(mpflEval.status, 'supported');
  assert.ok(mpflEval.combinationRoleCs.includes('Izolovaná rekonstrukce MPFL'));
});

test('Scénář 04: Patella alta (CDI 1,36) při OPI -> distalizace TT + MPFL, podmíněný SPE panel', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.clinical.jSign = 'marked';
  c.imaging.catonDeschampsIndex = 1.36;

  const plan = evaluateConditionalDiagnostics(c, true);
  const decision = evaluateClinicalCase(c);
  const report = generateOutpatientReport(c, decision);

  assert.equal(plan.speEngagement.visible, true);
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'tto_distalization'));
  const cdiReportItem = report.structuredReport.sections[3].items.find((i) => i.id === 'meas-cdi')!;
  assert.equal(cdiReportItem.semanticColor, 'red');
  assert.equal(cdiReportItem.semanticKind, 'parameter');
});

test('Scénář 05: Normální CDI (1,08) a patologický SPE (0,36) -> SPE červené, ale bez slepé distalizace', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.clinical.jSign = 'absent';
  c.imaging.catonDeschampsIndex = 1.08;
  c.imaging.speRatio = 0.36;

  const decision = evaluateClinicalCase(c);
  const speFactor = decision.anatomicalFactors.find((f) => f.id === 'spe')!;
  assert.equal(speFactor.status, 'pathologic');
  assert.ok(speFactor.driverSummaryCs.includes('Normální CDI nevylučuje'));
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'tto_distalization')!.status,
    'not_supported'
  );
  assert.ok(!decision.recommendedProcedures.some((p) => p.procedureId === 'tto_distalization'));
});

test('Scénář 06: Izolovaně vysoké TT-TG (CT 22 mm, TT-PCL 26 mm) -> bez maltrackingu TTO podmíněná (PMC10722933), s J-signem podporovaná', () => {
  const cUnclear = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  cUnclear.imaging.ttTgModality = 'ct';
  cUnclear.imaging.ttTgMm = 22;
  cUnclear.imaging.ttPclMm = null;
  const planUnclear = evaluateConditionalDiagnostics(cUnclear, true);
  assert.equal(planUnclear.highTttgEtiology.visible, true);

  const c = cloneCase(cUnclear);
  c.imaging.ttPclMm = 26;
  c.imaging.trochlearGrooveMedialization = 'absent';
  c.imaging.tibiofemoralRotationDeg = 5;
  c.clinical.jSign = 'absent';

  const plan = evaluateConditionalDiagnostics(c, true);
  const decision = evaluateClinicalCase(c);

  assert.equal(plan.torsionalProfile.visible, false);
  assert.equal(plan.coronalValgus.visible, false);
  // PMC10722933: samotné TT-TG > 20 mm bez klinického maltrackingu neprokazuje potřebu rutinní medializace
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!.status,
    'conditional'
  );
  assert.ok(decision.referencedEvidenceIds.includes('guevel_2023_tto_mpfl'));
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));

  // S výrazným klinickým J-signem je TTO medializace podporovaná
  const cMaltracking = cloneCase(c);
  cMaltracking.clinical.jSign = 'marked';
  const decisionMaltracking = evaluateClinicalCase(cMaltracking);
  assert.equal(
    decisionMaltracking.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!.status,
    'supported'
  );
  assert.ok(
    decisionMaltracking.recommendedProcedures.some((p) => p.procedureId === 'tto_elmslie_trillat')
  );
});

test('Scénář 07: Dejour 3.0 typ 3 (SA 163°, LTI 10°, bump 7 mm) -> varování Dandu 2025, trochleoplastika dle J-signu', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.imaging.sulcusAngleDeg = 163;
  c.imaging.lateralTrochlearInclinationDeg = 10;
  c.imaging.trochlearBumpMm = 7;

  // Bez výrazného J-signu není automaticky podporovaná, jen podmíněná
  c.clinical.jSign = 'absent';
  const resNoJ = evaluateClinicalCase(c);
  assert.equal(
    resNoJ.procedureEvaluations.find((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')!.status,
    'conditional'
  );

  // S výrazným J-signem a OPI -> podporovaná v kombinaci s MPFL
  c.clinical.jSign = 'marked';
  const resMarkedJ = evaluateClinicalCase(c);
  assert.equal(
    resMarkedJ.procedureEvaluations.find((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')!.status,
    'supported'
  );
  assert.ok(resMarkedJ.clinicalAlertsCs.some((a) => a.includes('Dandu')));
});

test('Scénář 08: Kombinovaná dysplazie, patella alta a lateralizace -> souhra deformit a ochrana před sčítáním', () => {
  const preset = CLINICAL_PRESETS.find((p) => p.id === 'recurrent_alacarte_dejour_c_d')!;
  const decision = evaluateClinicalCase(preset.patientCase);

  assert.equal(decision.combinedDeformityAssessment.hasCombinedDeformities, true);
  assert.ok(decision.combinedDeformityAssessment.activeDriversCount >= 3);
  assert.ok(
    decision.combinedDeformityAssessment.interactions.some(
      (i) => i.id === 'INT_TROCHLEOPLASTY_GROOVE'
    )
  );
  assert.ok(
    decision.combinedDeformityAssessment.interactions.some(
      (i) => i.id === 'INT_DISTALIZATION_CONTACT'
    )
  );
  assert.ok(
    decision.combinedDeformityAssessment.interactions.some(
      (i) => i.id === 'INT_MEDIALIZATION_LOAD'
    )
  );
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));
  assert.ok(
    decision.recommendedProcedures.some((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')
  );
});

test('Scénář 09: Nadměrná antetorze femuru (34°, Murphy) + vysoké TT-TG při normálním TT-PCL -> derotační DFO', () => {
  const preset = CLINICAL_PRESETS.find((p) => p.id === 'torsional_malalignment')!;
  const c = cloneCase(preset.patientCase);
  c.imaging.torsionMeasurementMethod = 'murphy';

  const plan = evaluateConditionalDiagnostics(c, true);
  const decision = evaluateClinicalCase(c);

  assert.equal(plan.torsionalProfile.visible, true);
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'derotation_dfo')!.status,
    'supported'
  );
  assert.equal(
    decision.recommendedProcedures.find((p) => p.procedureId === 'tto_elmslie_trillat')!.strength,
    'conditional'
  );
});

test('Scénář 10: Genu valgum (HKA 7°, mLDFA 82°, MPTA 88°) -> HKA panel, varizační DFO podporována', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.clinical.clinicalValgusStatus = 'positive';
  c.imaging.mechanicalValgusDeg = 7;
  c.imaging.axialCorrectionConsidered = true;
  c.imaging.mldfaDeg = 82;
  c.imaging.mptaDeg = 88;

  const plan = evaluateConditionalDiagnostics(c, true);
  const decision = evaluateClinicalCase(c);

  assert.equal(plan.coronalValgus.visible, true);
  assert.equal(plan.coronalValgus.showMldfaMpta, true);
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'varus_dfo')!.status,
    'supported'
  );
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'varus_dfo'));
});

test('Scénář 11: Otevřené růstové ploténky -> fyze šetřící MPFL (+ řízený růst), dospělé kostní výkony kontraindikovány', () => {
  const preset = CLINICAL_PRESETS.find((p) => p.id === 'pediatric_open_physis')!;
  const decision = evaluateClinicalCase(preset.patientCase);
  const report = buildStructuredClinicalReport(preset.patientCase, decision);

  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'mpfl_physeal_sparing'));
  assert.ok(decision.recommendedProcedures.some((p) => p.procedureId === 'guided_growth_valgus'));
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!.status,
    'contraindicated'
  );
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')!.status,
    'contraindicated'
  );
  assert.ok(
    report.sections[7].items.some(
      (i) => i.semanticColor === 'red' && i.semanticKind === 'procedure_contraindicated'
    )
  );
});

test('Scénář 12: Bolest bez objektivní instability -> žádná stabilizační operace ani při dysplazii na MRI', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'pain_without_instability';
  c.anamnesis.dominantSymptom = 'anterior_pain';
  c.anamnesis.priorDislocationsCount = '0';
  c.anamnesis.rehabCompleted = true;
  c.anamnesis.rehabStatus = 'completed_ineffective';
  c.clinical.apprehensionTest = 'negative';
  c.imaging.trochlearDysplasia = 'dejour_D';
  c.imaging.trochlearBumpMm = 6;
  c.imaging.catonDeschampsIndex = 1.35;

  const decision = evaluateClinicalCase(c);
  assert.equal(decision.phenotype.phenotypeId, 'potential_patellar_instability');
  assert.equal(decision.strategy, 'conservative_primary');
  assert.ok(decision.procedureEvaluations.every((p) => p.status !== 'supported'));
  assert.ok(!decision.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));
});

test('Scénář 13: Pokročilá PF artróza (Iwano III–IV) -> kontraindikuje trochleoplastiku/TTO/distalizaci, omezuje stabilizaci', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.clinical.jSign = 'marked';
  c.imaging.trochlearDysplasia = 'dejour_D';
  c.imaging.trochlearBumpMm = 7;
  c.imaging.catonDeschampsIndex = 1.35;
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 23;
  c.imaging.ttPclMm = 25;
  c.imaging.cartilageStatus = 'advanced_pf_oa';
  c.imaging.pfOsteoarthritisStatus = 'present';
  c.imaging.pfOaSeverity = 'iwano_4';

  const decision = evaluateClinicalCase(c);
  for (const id of [
    'trochleoplasty_bereiter_dejour',
    'tto_distalization',
    'tto_elmslie_trillat',
    'tto_combined_medial_distal',
  ]) {
    assert.equal(
      decision.procedureEvaluations.find((p) => p.procedureId === id)!.status,
      'contraindicated'
    );
  }
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'mpfl_reconstruction')!.status,
    'conditional'
  );
});

test('Scénář 14: Selhání předchozí MPFL rekonstrukce -> revizní fenotyp, revizní panel a revizní stabilizace', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.anamnesis.previousStabilizationSurgery = 'mpfl';
  c.revisionDiagnostics = {
    femoralTunnelPosition: 'malpositioned_anterior_proximal',
    graftStatus: 'elongated_insufficient',
    missedBonyDrivers: 'unaddressed_dysplasia_alta_tttg',
    priorHardwareConflict: 'none',
  };

  const plan = evaluateConditionalDiagnostics(c, true);
  const decision = evaluateClinicalCase(c);

  assert.equal(plan.revisionPanel.visible, true);
  assert.equal(decision.phenotype.phenotypeId, 'revision_instability');
  assert.equal(
    decision.procedureEvaluations.find((p) => p.procedureId === 'revision_stabilization')!.status,
    'supported'
  );
  assert.ok(decision.clinicalAlertsCs.some((a) => a.includes('předchozí stabilizační operaci')));
});

test('Scénář 15: Anatomicky neměřitelný SA -> Dejour 3.0 typ 2 (při bump < 5) nebo typ 3 (při bump ≥ 5)', () => {
  const cTyp2 = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  cTyp2.imaging.sulcusAngleDeg = null;
  cTyp2.imaging.sulcusAngleUnmeasurable = true;
  cTyp2.imaging.lateralTrochlearInclinationDeg = 11;
  cTyp2.imaging.trochlearBumpMm = 3.5;

  const v3Typ2 = computeAutoDejourV3(cTyp2.imaging);
  assert.equal(v3Typ2.computedGrade, 'grade_2');
  assert.equal(v3Typ2.parameterStates.sa, 'anatomically_unmeasurable');

  const cTyp3 = cloneCase(cTyp2);
  cTyp3.imaging.trochlearBumpMm = 6;
  const v3Typ3 = computeAutoDejourV3(cTyp3.imaging);
  assert.equal(v3Typ3.computedGrade, 'grade_3');
});

test('Scénář 16: Nezadaný SA -> stav missing (ne zaměněn za normu ani neměřitelný), Dejour 3.0 incomplete', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.imaging.sulcusAngleDeg = null;
  c.imaging.sulcusAngleUnmeasurable = false;
  c.imaging.lateralTrochlearInclinationDeg = 17;
  c.imaging.trochlearBumpMm = 2;

  const v3 = computeAutoDejourV3(c.imaging);
  assert.equal(v3.parameterStates.sa, 'missing');
  assert.equal(v3.computedGrade, 'incomplete');
  assert.ok(v3.labelCs.includes('SA'));

  // Zcela chybějící trochleární hodnocení nesmí tvrdit normální trochleu
  c.imaging.lateralTrochlearInclinationDeg = null;
  c.imaging.trochlearBumpMm = null;
  const dec = evaluateClinicalCase(c);
  assert.equal(dec.anatomicalFactors.find((f) => f.id === 'trochlea')!.status, 'missing');
});

test('Scénář 17: Rozdílné TT-TG na CT a MRI (16 mm) -> MRI patologické, CT hraniční bez TTO', () => {
  const mriCase = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  mriCase.imaging.ttTgModality = 'mri';
  mriCase.imaging.ttTgMm = 16;
  mriCase.imaging.ttPclMm = 23;

  const ctCase = cloneCase(mriCase);
  ctCase.imaging.ttTgModality = 'ct';

  const mriRes = evaluateClinicalCase(mriCase);
  const ctRes = evaluateClinicalCase(ctCase);

  assert.equal(mriRes.anatomicalFactors.find((f) => f.id === 'tt_tg')!.status, 'pathologic');
  assert.equal(ctRes.anatomicalFactors.find((f) => f.id === 'tt_tg')!.status, 'borderline');
  assert.ok(mriRes.recommendedProcedures.some((p) => p.procedureId === 'tto_elmslie_trillat'));
  assert.ok(!ctRes.recommendedProcedures.some((p) => p.procedureId === 'tto_elmslie_trillat'));
});

test('Scénář 18: Hraniční numerické hodnoty (CDI 1,25, CT TT-TG 18 mm, antetorze 24°, SA 156° vs 157°, LTI 14° vs 13°)', () => {
  const c = cleanCaseForBaseline(DEFAULT_PATIENT_CASE);
  c.imaging.catonDeschampsIndex = 1.25;
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 18;
  c.imaging.femoralAnteversionDeg = 24;
  c.imaging.sulcusAngleDeg = 156;
  c.imaging.lateralTrochlearInclinationDeg = 14;
  c.imaging.trochlearBumpMm = 4.9;

  const v3Norm = computeAutoDejourV3(c.imaging);
  assert.equal(v3Norm.computedGrade, 'grade_0');

  const res = evaluateClinicalCase(c);
  assert.equal(res.anatomicalFactors.find((f) => f.id === 'patellar_height')!.status, 'borderline');
  assert.equal(res.anatomicalFactors.find((f) => f.id === 'tt_tg')!.status, 'borderline');
  assert.ok(
    res.therapeuticPlan.ambiguousEvidenceAlternatives.some(
      (a) => a.id === 'ALT_BORDERLINE_ALTA_CDI_SPE'
    )
  );
  assert.ok(
    res.therapeuticPlan.ambiguousEvidenceAlternatives.some(
      (a) => a.id === 'ALT_FEMORAL_ANTEVERSION_20_29'
    )
  );

  // Hraniční posun SA na 157° nebo LTI na 13° -> Dejour 3.0 typ 1
  const cEdgeSa = cloneCase(c);
  cEdgeSa.imaging.sulcusAngleDeg = 157;
  assert.equal(computeAutoDejourV3(cEdgeSa.imaging).computedGrade, 'grade_1');

  const cEdgeLti = cloneCase(c);
  cEdgeLti.imaging.lateralTrochlearInclinationDeg = 13;
  assert.equal(computeAutoDejourV3(cEdgeLti.imaging).computedGrade, 'grade_1');
});

// ===========================================================================
// TECHNICKÉ A BEZPEČNOSTNÍ AUDITY (REPRODUKOVATELNOST, VÝPOČTY, PRIVACY, DISCLAIMER)
// ===========================================================================

test('Technický audit: Deterministická reprodukovatelnost napříč opakovanými běhy a čistota knihovny studií', () => {
  for (const preset of CLINICAL_PRESETS) {
    const run1 = evaluateClinicalCase(cloneCase(preset.patientCase));
    const run2 = evaluateClinicalCase(cloneCase(preset.patientCase));
    assert.deepEqual(run1, run2, `Nedeterministický výstup u presetu ${preset.id}`);
  }

  // Kontrola všech výpočtů a validace mimo rozsah
  const invalidImaging = cloneCase(DEFAULT_PATIENT_CASE).imaging;
  invalidImaging.cdiInputMode = 'distances';
  invalidImaging.cdiAtMm = 200;
  invalidImaging.cdiApMm = 30;
  invalidImaging.speInputMode = 'distances';
  invalidImaging.speTlMm = -5;
  invalidImaging.spePlMm = 25;
  const val = validateImagingMeasurements(invalidImaging);
  assert.equal(val.hasAnyOutOfRange, true);
  assert.equal(val.cdiState, 'out_of_range');
  assert.equal(val.speState, 'out_of_range');

  assert.equal(computeCdiFromDistances(36, 30).value, 1.2);
  assert.equal(computeSpeFromDistances(12.6, 28).value, 0.45);
  assert.equal(MEASUREMENT_METHODOLOGIES.tt_tg.unitCs, 'mm');
  assert.equal(MEASUREMENT_METHODOLOGIES.sa.unitCs, 'stupně (°)');

  // Filtrování knihovny studií v kombinaci se všemi studiemi má platné https:// odkazy
  const allStudies = getEvidenceList();
  for (const study of allStudies) {
    assert.ok(study.url.startsWith('https://'), `Neplatné URL u studie ${study.id}`);
    assert.ok(EVIDENCE_DATABASE[study.id]);
  }
  const filtered = filterEvidenceLibrary(allStudies, {
    topicFilter: 'all',
    procedureFilter: 'all',
    sourceTypeFilter: 'all',
    searchQuery: 'Dejour',
  });
  assert.ok(filtered.length >= 4);
});

test('Bezpečnostní a klinický audit: Explicitní označení nevalidovaného nástroje a nulové ukládání osobních údajů v prohlížeči', () => {
  const decision = evaluateClinicalCase(DEFAULT_PATIENT_CASE);
  const report = generateOutpatientReport(DEFAULT_PATIENT_CASE, decision);

  assert.ok(
    report.structuredReport.surgeonDisclaimerCs.includes('odborně nevalidovaný podpůrný nástroj'),
    'Structured report disclaimer musí označovat aplikaci jako odborně nevalidovaný podpůrný nástroj'
  );
  assert.ok(
    report.structuredReport.surgeonDisclaimerCs.includes(
      'neprokazují klinickou validitu ani bezpečnost'
    ),
    'Structured report disclaimer musí upozornit na omezení automatických testů'
  );
  assert.ok(
    report.plainTextCs.includes('odborně nevalidovaný podpůrný nástroj'),
    'Prostý text reportu pro NIS musí obsahovat označení nevalidovaného nástroje'
  );

  // Ověření zdrojového kódu aplikace: žádné ukládání osobních údajů do localStorage / sessionStorage / indexedDB
  const srcRoot = path.resolve(process.cwd(), 'src');
  const collectTsFiles = (dir: string): string[] => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory() && entry.name !== 'tests') {
        files.push(...collectTsFiles(fullPath));
      } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
        files.push(fullPath);
      }
    }
    return files;
  };

  for (const filePath of collectTsFiles(srcRoot)) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(
      !/\b(localStorage|sessionStorage|indexedDB)\b/.test(content),
      `Nepovolené perzistentní úložiště v ${filePath}`
    );
  }
});
