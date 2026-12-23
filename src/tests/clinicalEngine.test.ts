import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCdiFromDistances,
  computeSpeFromDistances,
  MEASUREMENT_METHODOLOGIES,
  MeasurementParameterId,
} from '../data/measurementMethodologies';
import { CLINICAL_PRESETS, DEFAULT_PATIENT_CASE } from '../data/presets';
import { evaluateClinicalCase } from '../engine/clinicalEngine';
import { computeAutoDejourV3 } from '../engine/dejourV3';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';
import { KNOWLEDGE_BASE_THRESHOLDS } from '../evidence/knowledgeBase';
import { PatientCase } from '../models/clinical';
import { PROCEDURE_CATALOG } from '../procedures/procedureCatalog';
import { generateOutpatientReport } from '../report/reportGenerator';
import {
  DECISION_RULES_DATABASE,
  RULES_DATABASE_VERSION,
} from '../rules/decisionRulesDb';

function cloneCase(base: PatientCase): PatientCase {
  return JSON.parse(JSON.stringify(base)) as PatientCase;
}

test('První nekomplikovaná luxace s nízkým PISS -> primárně konzervativní léčba bez dlouhodobé ortézy', () => {
  const result = evaluateClinicalCase(DEFAULT_PATIENT_CASE);

  assert.equal(result.strategy, 'conservative_primary');
  assert.equal(result.riskStratification.pissScore, 0);
  assert.equal(result.recommendedProcedures.length, 0);
  assert.ok(result.conservativeProtocol.immobilizationCs.includes('ESSKA 2024'));
  assert.ok(
    result.contraindicatedProcedures.some(
      (p) => p.procedureId === 'isolated_lateral_release'
    )
  );
});

test('Dislokovaný osteochondrální fragment -> operační refixace + MPFL i u první luxace', () => {
  const ocfPreset = CLINICAL_PRESETS.find((p) => p.id === 'first_ocf_urgent')!;
  const result = evaluateClinicalCase(ocfPreset.patientCase);

  assert.equal(result.strategy, 'surgical_urgent_osteochondral');
  assert.ok(result.recommendedProcedures.some((p) => p.procedureId === 'ocf_fixation'));
  assert.ok(
    result.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction')
  );
});

test('Komplexní recidivující instabilita (Dejour D + alta + TT-TG 22 mm + chondropatie) -> menu à la carte', () => {
  const complexPreset = CLINICAL_PRESETS.find(
    (p) => p.id === 'recurrent_alacarte_dejour_c_d'
  )!;
  const result = evaluateClinicalCase(complexPreset.patientCase);

  assert.equal(result.strategy, 'surgical_indicated');
  const ids = result.recommendedProcedures.map((p) => p.procedureId);
  assert.ok(ids.includes('mpfl_reconstruction'));
  assert.ok(ids.includes('tto_fulkerson'));
  assert.ok(ids.includes('tto_distalization'));
  assert.ok(ids.includes('trochleoplasty_bereiter_dejour'));
  assert.ok(ids.includes('lateral_lengthening'));
});

test('Otevřené růstové ploténky -> fyze šetřící MPFL a kontraindikace TTO i trochleoplastiky', () => {
  const pedsPreset = CLINICAL_PRESETS.find((p) => p.id === 'pediatric_open_physis')!;
  const result = evaluateClinicalCase(pedsPreset.patientCase);

  assert.equal(result.strategy, 'surgical_indicated');
  const recIds = result.recommendedProcedures.map((p) => p.procedureId);
  const contraIds = result.contraindicatedProcedures.map((p) => p.procedureId);

  assert.ok(recIds.includes('mpfl_physeal_sparing'));
  assert.ok(!recIds.includes('mpfl_reconstruction'));
  assert.ok(!recIds.includes('tto_elmslie_trillat'));
  assert.ok(!recIds.includes('tto_fulkerson'));
  assert.ok(!recIds.includes('trochleoplasty_bereiter_dejour'));
  assert.ok(recIds.includes('guided_growth_valgus'));

  assert.ok(contraIds.includes('tto_elmslie_trillat'));
  assert.ok(contraIds.includes('trochleoplasty_bereiter_dejour'));
});

test('První luxace s vysokým PISS (≥ 4) -> zvážit časnou operační stabilizaci', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.age = 15;
  c.anamnesis.physealStatus = 'closing';
  c.anamnesis.contralateralInstability = true;
  c.imaging.trochlearDysplasia = 'dejour_B';
  c.imaging.catonDeschampsIndex = 1.25;

  const result = evaluateClinicalCase(c);

  assert.equal(result.riskStratification.pissScore, 5);
  assert.equal(result.riskStratification.riskTier, 'high');
  assert.equal(result.strategy, 'surgical_consider_high_risk');
  assert.ok(
    result.recommendedProcedures.some(
      (p) => p.procedureId === 'mpfl_reconstruction' && p.strength === 'conditional'
    )
  );
});

test('Femorální anteverze > 30° s normálním TT-PCL -> indikována derotační DFO a podmíněná TTO', () => {
  const torsionPreset = CLINICAL_PRESETS.find((p) => p.id === 'torsional_malalignment')!;
  const result = evaluateClinicalCase(torsionPreset.patientCase);

  assert.equal(result.strategy, 'surgical_indicated');
  const recIds = result.recommendedProcedures.map((p) => p.procedureId);
  assert.ok(recIds.includes('derotation_dfo'));
  const ttoRec = result.recommendedProcedures.find(
    (p) => p.procedureId === 'tto_elmslie_trillat'
  );
  assert.ok(ttoRec);
  assert.equal(ttoRec.strength, 'conditional');
});

test('Rozlišení modality TT-TG: MRI 16 mm vyhodnoceno jako patologické, CT 16 mm pouze hraniční (Dejour 2021)', () => {
  const mriCase = cloneCase(DEFAULT_PATIENT_CASE);
  mriCase.anamnesis.dislocationPattern = 'recurrent';
  mriCase.imaging.ttTgModality = 'mri';
  mriCase.imaging.ttTgMm = 16;
  mriCase.imaging.ttPclMm = 23;

  const ctCase = cloneCase(mriCase);
  ctCase.imaging.ttTgModality = 'ct';

  const mriResult = evaluateClinicalCase(mriCase);
  const ctResult = evaluateClinicalCase(ctCase);

  assert.ok(
    mriResult.recommendedProcedures.some((p) => p.procedureId === 'tto_elmslie_trillat')
  );
  assert.ok(
    !ctResult.recommendedProcedures.some((p) => p.procedureId === 'tto_elmslie_trillat')
  );
});

test('Dejour v3.0 MRI trochleární bump > 5 mm -> varování před izolovaným MPFL (Dandu 2025) a indikace trochleoplastiky', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.trochlearDysplasia = 'none';
  c.imaging.sulcusAngleDeg = 160;
  c.imaging.lateralTrochlearInclinationDeg = 10;
  c.imaging.trochlearBumpMm = 6.5;

  const result = evaluateClinicalCase(c);
  assert.ok(
    result.recommendedProcedures.some(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )
  );
  assert.ok(
    result.clinicalAlertsCs.some((a) => a.includes('Dandu'))
  );
  assert.ok(result.referencedEvidenceIds.includes('dejour_2025_mri_v3'));
  assert.ok(result.referencedEvidenceIds.includes('dandu_2025_mpfl_failure'));
});

test('Izolovaný bolestivý patelární syndrom bez pozitivity apprehension testu -> neindikovat MPFL', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'subjective_instability';
  c.anamnesis.dominantSymptom = 'anterior_pain';
  c.anamnesis.rehabCompleted = true;
  c.clinical.apprehensionTest = 'negative';

  const result = evaluateClinicalCase(c);
  assert.equal(result.strategy, 'conservative_primary');
  assert.ok(!result.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));
});

test('Pokročilá patelofemorální artróza -> kontraindikace trochleoplastiky', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.trochlearDysplasia = 'dejour_B';
  c.imaging.cartilageStatus = 'advanced_pf_oa';

  const result = evaluateClinicalCase(c);
  assert.ok(
    result.contraindicatedProcedures.some(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )
  );
  assert.ok(
    !result.recommendedProcedures.some(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )
  );
});

test('Ověřená znalostní základna obsahuje všechny požadované primární DOI/PMCID zdroje a rozlišuje typy důkazů', () => {
  const requiredDoisOrPmcids = [
    '10.1002/ksa.12620',
    '10.1002/ksa.12637',
    'PMC12139600',
    '10.1002/ksa.12539',
    '10.1186/s40634-021-00430-2',
    '10.1177/2325967121993179',
    '10.1186/s43019-023-00180-8',
    '10.1177/03635465241266594',
  ];

  const entries = Object.values(EVIDENCE_DATABASE);
  for (const identifier of requiredDoisOrPmcids) {
    assert.ok(
      entries.some((e) => e.doi === identifier || e.pmcid === identifier),
      `Chybí povinný zdroj ${identifier}`
    );
  }

  for (const entry of entries) {
    assert.ok(entry.sourceType, `Chybí sourceType u ${entry.id}`);
    assert.ok(entry.verificationScope, `Chybí verificationScope u ${entry.id}`);
    assert.ok(entry.verifiedFindingsCs.length > 20, `Chybí verifiedFindingsCs u ${entry.id}`);
    assert.ok(
      entry.engineInterpretationCs.length > 20,
      `Chybí engineInterpretationCs u ${entry.id}`
    );
    assert.ok(
      entry.doi || entry.pmid || entry.pmcid,
      `Zdroj ${entry.id} nemá ověřený identifikátor (DOI/PMID/PMCID)`
    );
  }

  for (const kb of KNOWLEDGE_BASE_THRESHOLDS) {
    assert.ok(kb.evidenceIds.length > 0);
    for (const id of kb.evidenceIds) {
      assert.ok(EVIDENCE_DATABASE[id], `Chybí evidence ${id} v matici ${kb.id}`);
    }
  }

  for (const proc of Object.values(PROCEDURE_CATALOG)) {
    assert.ok(proc.evidenceIds.length > 0, `Výkon ${proc.id} nemá citace evidence`);
    for (const evId of proc.evidenceIds) {
      assert.ok(
        EVIDENCE_DATABASE[evId],
        `Chybějící reference ${evId} u výkonu ${proc.id}`
      );
    }
  }
});

test('Generování ambulantního reportu obsahuje všechny povinné české sekce', () => {
  const complexPreset = CLINICAL_PRESETS.find(
    (p) => p.id === 'recurrent_alacarte_dejour_c_d'
  )!;
  const result = evaluateClinicalCase(complexPreset.patientCase);
  const report = generateOutpatientReport(complexPreset.patientCase, result);

  assert.ok(report.sections.length >= 5);
  assert.ok(report.plainTextCs.includes('AMBULANTNÍ ORTOPEDICKÝ NÁLEZ'));
  assert.ok(report.plainTextCs.includes('Fulkerson'));
  assert.ok(report.plainTextCs.includes('Dejour'));
  assert.ok(report.plainTextCs.includes(RULES_DATABASE_VERSION));
});

test('Verzovaná databáze pravidel splňuje úplnost metadat, ověřené zdroje s URL a neobsahuje smyšlené GRADE ani % jistoty', () => {
  const seenIds = new Set<string>();
  assert.ok(DECISION_RULES_DATABASE.length >= 10);

  for (const rule of DECISION_RULES_DATABASE) {
    assert.ok(!seenIds.has(rule.id), `Duplicitní ID pravidla: ${rule.id}`);
    seenIds.add(rule.id);

    assert.ok(rule.version.length > 0, `Chybí verze u ${rule.id}`);
    assert.ok(rule.clinicalDomainCs.length > 5, `Chybí klinická oblast u ${rule.id}`);
    assert.ok(rule.populationCs.length > 5, `Chybí populace u ${rule.id}`);
    assert.ok(rule.inputParametersCs.length > 0, `Chybí vstupní parametry u ${rule.id}`);
    assert.ok(rule.measurementMethodologyCs.length > 10, `Chybí metodika měření u ${rule.id}`);
    assert.ok(rule.activationConditionsCs.length > 5, `Chybí aktivační podmínky u ${rule.id}`);
    assert.ok(rule.exclusionConditionsCs.length > 0, `Chybí vylučující podmínky u ${rule.id}`);
    assert.ok(rule.contraindicationsCs.length > 0, `Chybí kontraindikace u ${rule.id}`);
    assert.ok(rule.recommendedActionCs.length > 10, `Chybí doporučený postup u ${rule.id}`);
    assert.ok(rule.clinicalRationaleCs.length > 10, `Chybí klinické zdůvodnění u ${rule.id}`);
    assert.ok(rule.alternativesCs.length > 0, `Chybí alternativy u ${rule.id}`);
    assert.ok(rule.evidenceIds.length > 0, `Chybí odborné zdroje u ${rule.id}`);
    assert.ok(rule.evidenceQualityCs.length > 10, `Chybí kvalita evidence u ${rule.id}`);
    assert.ok(rule.limitationsCs.length > 10, `Chybí omezení u ${rule.id}`);
    assert.match(rule.lastRevisedIso, /^\d{4}-\d{2}-\d{2}$/);

    // Nesmí obsahovat vlastní nepodložené GRADE hodnocení nebo % jistotu doporučení
    assert.ok(!/GRADE/i.test(rule.evidenceQualityCs), `Nepovolený GRADE u ${rule.id}`);
    assert.ok(!/%/.test(rule.evidenceQualityCs), `Nepovolená % jistota u ${rule.id}`);

    for (const evId of rule.evidenceIds) {
      const ev = EVIDENCE_DATABASE[evId];
      assert.ok(ev, `Neplatný odkaz na zdroj ${evId} u ${rule.id}`);
      assert.ok(ev.title && ev.authors && ev.year, `Neúplný zdroj ${evId}`);
      assert.ok(ev.url.startsWith('https://'), `Chybí ověřené URL u ${evId}`);
      assert.ok(ev.verifiedFindingsCs.length > 20, `Chybí relevantní výsledky u ${evId}`);
      assert.ok(ev.methodologicalNoteCs.length > 10, `Chybí omezení u ${evId}`);
    }

    for (const conflict of rule.conflictingInterpretations) {
      assert.ok(conflict.interpretationACs.length > 10);
      assert.ok(conflict.interpretationBCs.length > 10);
      assert.ok(EVIDENCE_DATABASE[conflict.sourceAId]);
      assert.ok(EVIDENCE_DATABASE[conflict.sourceBId]);
    }
  }
});

test('Překročení diagnostické hranice samo o sobě NEINDIKUJE operaci (striktní oddělení rolí)', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  // Dospělý pacient po 1. luxaci bez OCF, PISS = 2 (< 4): CDI > 1,2 (+1), TT-TG > 16 (+1)
  c.anamnesis.age = 26;
  c.anamnesis.physealStatus = 'closed';
  c.anamnesis.dislocationPattern = 'first_time';
  c.anamnesis.contralateralInstability = false;
  c.imaging.trochlearDysplasia = 'none';
  c.imaging.catonDeschampsIndex = 1.32; // překročen práh patella alta
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 23; // překročen diagnostický práh CT TT-TG ≥ 20 mm
  c.imaging.trochlearBumpMm = 6.2; // překročen MRI v3.0 bump > 5 mm
  c.imaging.femoralAnteversionDeg = 31; // překročena diagnostická torze

  const result = evaluateClinicalCase(c);

  assert.equal(result.strategy, 'conservative_primary');
  assert.equal(result.recommendedProcedures.length, 0);

  const diagTtTg = result.evaluatedRules.find((r) => r.id === 'PFTP-DIAG-002')!;
  const diagCdi = result.evaluatedRules.find((r) => r.id === 'PFTP-DIAG-003')!;
  const diagTorsion = result.evaluatedRules.find((r) => r.id === 'PFTP-DIAG-004')!;
  const bonyInd = result.evaluatedRules.find((r) => r.id === 'PFTP-IND-004')!;

  assert.equal(diagTtTg.diagnosticThresholdMet, true);
  assert.equal(diagTtTg.indicationCriteriaMet, false);
  assert.equal(diagCdi.diagnosticThresholdMet, true);
  assert.equal(diagCdi.indicationCriteriaMet, false);
  assert.equal(diagTorsion.diagnosticThresholdMet, true);
  assert.equal(diagTorsion.indicationCriteriaMet, false);
  assert.equal(bonyInd.indicationCriteriaMet, false);
  assert.equal(bonyInd.excluded, true);
});

test('Neověřená pravidla jsou označena jako neaktivní a nikdy se v enginu neaktivují', () => {
  const complexPreset = CLINICAL_PRESETS.find(
    (p) => p.id === 'recurrent_alacarte_dejour_c_d'
  )!;
  const result = evaluateClinicalCase(complexPreset.patientCase);

  const unverified = result.evaluatedRules.filter(
    (r) => r.verificationStatus === 'unverified_inactive'
  );
  assert.ok(unverified.length >= 3);
  for (const rule of unverified) {
    assert.equal(rule.activeInEngine, false);
    assert.equal(rule.triggered, false);
    assert.equal(rule.indicationCriteriaMet, false);
  }
});

test('Rozporné výsledky studií uchovávají obě interpretace s odkazy na zdroje', () => {
  const rulesWithConflicts = DECISION_RULES_DATABASE.filter(
    (r) => r.conflictingInterpretations.length > 0
  );
  assert.ok(rulesWithConflicts.length >= 4);
});

test('Nevyšetřené klinické testy (not_examined) nejsou nikdy interpretovány jako negativní', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'pain_without_instability';
  c.anamnesis.dominantSymptom = 'anterior_pain';
  c.clinical.apprehensionTest = 'not_examined';
  c.clinical.jSign = 'not_examined';
  c.clinical.passiveTiltCorrectability = 'not_examined';
  c.clinical.clinicalValgusStatus = 'not_examined';
  c.clinical.suspectedTorsionStatus = 'not_examined';
  c.clinical.romStatus = 'not_examined';

  const result = evaluateClinicalCase(c);

  // Nesmí falešně uzavřít jako negativní apprehension nebo normální osu
  assert.ok(
    result.diagnosticWorkupGapsCs.some((g) => g.includes('Apprehension test nebyl vyšetřen'))
  );
  assert.ok(result.diagnosticWorkupGapsCs.some((g) => g.includes('J-sign nebyl vyšetřen')));
  assert.ok(result.diagnosticWorkupGapsCs.some((g) => g.includes('Rozsah pohybu (ROM) nebyl vyšetřen')));

  const torsionFactor = result.anatomicalFactors.find((f) => f.id === 'torsion_axis')!;
  assert.equal(torsionFactor.status, 'missing');
  assert.ok(torsionFactor.measuredValueCs.includes('nevyšetřeno'));
});

test('Neznámý stav fýz ve věku ≤ 16 let blokuje kostní výkony a předchozí MPFL aktivuje revizní varování', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.age = 15;
  c.anamnesis.physealStatus = 'unknown';
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.previousStabilizationSurgery = 'mpfl';
  c.clinical.romStatus = 'limited';
  c.imaging.ttTgMm = 21;
  c.imaging.trochlearDysplasia = 'dejour_B';

  const result = evaluateClinicalCase(c);

  assert.equal(result.strategy, 'surgical_indicated');
  assert.ok(result.recommendedProcedures.some((p) => p.procedureId === 'mpfl_physeal_sparing'));
  assert.ok(
    result.contraindicatedProcedures.some((p) => p.procedureId === 'tto_elmslie_trillat')
  );
  assert.ok(
    result.contraindicatedProcedures.some(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )
  );
  assert.ok(result.clinicalAlertsCs.some((a) => a.includes('předchozí stabilizační operaci')));
  assert.ok(result.clinicalAlertsCs.some((a) => a.includes('Omezený rozsah pohybu')));
});

test('Efektivní rehabilitace u recidivující subluxace zachovává konzervativní postup', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent_subluxation';
  c.anamnesis.rehabStatus = 'completed_effective';
  c.anamnesis.rehabCompleted = false;
  c.clinical.apprehensionTest = 'positive';

  const result = evaluateClinicalCase(c);
  assert.equal(result.strategy, 'conservative_primary');
  assert.equal(result.recommendedProcedures.length, 0);
});

test('Automatická MRI klasifikace Dejour 3.0 ze SA, LTI a centrálního bumpu rozlišuje typy 0–3', () => {
  const g0 = computeAutoDejourV3({
    ...DEFAULT_PATIENT_CASE.imaging,
    sulcusAngleDeg: 145,
    lateralTrochlearInclinationDeg: 18,
    trochlearBumpMm: 2,
  });
  assert.equal(g0.computedGrade, 'grade_0');

  const g1 = computeAutoDejourV3({
    ...DEFAULT_PATIENT_CASE.imaging,
    sulcusAngleDeg: 160,
    lateralTrochlearInclinationDeg: 15,
    trochlearBumpMm: 3,
  });
  assert.equal(g1.computedGrade, 'grade_1');

  const g2 = computeAutoDejourV3({
    ...DEFAULT_PATIENT_CASE.imaging,
    sulcusAngleUnmeasurable: true,
    sulcusAngleDeg: null,
    lateralTrochlearInclinationDeg: 12,
    trochlearBumpMm: 4,
  });
  assert.equal(g2.computedGrade, 'grade_2');

  const g3 = computeAutoDejourV3({
    ...DEFAULT_PATIENT_CASE.imaging,
    sulcusAngleDeg: 162,
    lateralTrochlearInclinationDeg: 10,
    trochlearBumpMm: 6,
  });
  assert.equal(g3.computedGrade, 'grade_3');
});

test('Přímé zadání Dejour A–D nebo Dejour 3.0 funguje samostatně bez automatického převodu A–D na 0–3', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.trochlearDysplasia = 'none';
  c.imaging.dejourV3Direct = 'grade_3';
  c.imaging.sulcusAngleDeg = null;
  c.imaging.lateralTrochlearInclinationDeg = null;
  c.imaging.trochlearBumpMm = null;

  const res = evaluateClinicalCase(c);
  assert.equal(c.imaging.trochlearDysplasia, 'none');
  assert.ok(
    res.recommendedProcedures.some((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')
  );
  const report = generateOutpatientReport(c, res);
  assert.ok(report.plainTextCs.includes('přímé zadání Dejour 3.0'));
  assert.ok(!report.plainTextCs.includes('Dejour B'));
});

test('TT-TG bez vybrané modality CT/MRI je označeno jako neúplné a nespouští TTO naslepo', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.ttTgModality = null;
  c.imaging.ttTgMm = 18;

  const res = evaluateClinicalCase(c);
  assert.ok(
    res.diagnosticWorkupGapsCs.some((g) => g.includes('vybrat modalitu CT nebo MRI'))
  );
  assert.ok(!res.recommendedProcedures.some((p) => p.procedureId === 'tto_elmslie_trillat'));
  assert.ok(!res.recommendedProcedures.some((p) => p.procedureId === 'tto_fulkerson'));
});

test('Doplňkový parametr SPE < 0,45 podporuje distalizaci TT při hraniční patella alta a upozorňuje na funkční alta', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.clinical.jSign = 'mild';
  c.imaging.catonDeschampsIndex = 1.24;
  c.imaging.speRatio = 0.36;

  const res = evaluateClinicalCase(c);
  assert.ok(
    res.recommendedProcedures.some(
      (p) => p.procedureId === 'tto_distalization' && p.strength === 'conditional'
    )
  );
  const speFactor = res.anatomicalFactors.find((f) => f.id === 'spe');
  assert.ok(speFactor && speFactor.status === 'pathologic');
});

test('Specifikace metodik obsahuje všech 6 parametrů se všemi povinnými atributy', () => {
  const requiredParams: MeasurementParameterId[] = [
    'cdi',
    'tt_tg',
    'sa',
    'lti',
    'central_bump',
    'spe',
  ];
  for (const id of requiredParams) {
    const spec = MEASUREMENT_METHODOLOGIES[id];
    assert.ok(spec, `Chybí metodika pro ${id}`);
    assert.ok(spec.nameCs.length > 3);
    assert.ok(spec.abbr.length > 1);
    assert.ok(spec.unitCs.length > 1);
    assert.ok(spec.landmarksCs.length > 20);
    assert.ok(spec.projectionOrPlaneCs.length > 20);
    assert.ok(spec.referenceValueCs.length > 10);
    assert.ok(spec.sourceCitation.length > 10);
    assert.ok(spec.limitationsCs.length > 20);
  }
});

test('Výpočet CDI (AT / AP) a SPE (TL / PL) ze dvou vzdáleností správně počítá poměr a hlídá rozsah', () => {
  const cdiOk = computeCdiFromDistances(39, 30);
  assert.equal(cdiOk.state, 'valid');
  assert.equal(cdiOk.value, 1.3);

  const cdiZeroDenom = computeCdiFromDistances(35, 0);
  assert.equal(cdiZeroDenom.state, 'out_of_range');
  assert.equal(cdiZeroDenom.value, null);

  const cdiTooHigh = computeCdiFromDistances(90, 20);
  assert.equal(cdiTooHigh.state, 'out_of_range');

  const speOk = computeSpeFromDistances(11, 28);
  assert.equal(speOk.state, 'valid');
  assert.equal(speOk.value, 0.39);

  const speInvalid = computeSpeFromDistances(-2, 25);
  assert.equal(speInvalid.state, 'out_of_range');
});

test('Dejour 3.0 přesně aplikuje hranice SA 157° a LTI 14° (bez náhrady za 145° / 11°) a odlišuje neměřitelný vs. nezadaný vs. mimo rozsah', () => {
  // 1. Typ 0 i při SA = 152° (nad starým prahem 145°) a LTI = 14°
  const typ0 = computeAutoDejourV3({
    ...DEFAULT_PATIENT_CASE.imaging,
    sulcusAngleDeg: 152,
    lateralTrochlearInclinationDeg: 14,
    trochlearBumpMm: 2,
  });
  assert.equal(typ0.computedGrade, 'grade_0');

  // 2. Typ 1 při LTI = 12° (< 14°, i když ≥ 11°) a měřitelném SA = 152° + bump < 5 mm
  const typ1ViaLti = computeAutoDejourV3({
    ...DEFAULT_PATIENT_CASE.imaging,
    sulcusAngleDeg: 152,
    lateralTrochlearInclinationDeg: 12,
    trochlearBumpMm: 3,
  });
  assert.equal(typ1ViaLti.computedGrade, 'grade_1');

  // 3. Nezadané SA + neměřitelná LTI nesmí být zaměněny za kompletní Typ 2 -> incomplete
  const missingSaUnmeasLti = computeAutoDejourV3({
    ...DEFAULT_PATIENT_CASE.imaging,
    sulcusAngleDeg: null,
    sulcusAngleUnmeasurable: false,
    ltiUnmeasurable: true,
    lateralTrochlearInclinationDeg: null,
    trochlearBumpMm: 3,
  });
  assert.equal(missingSaUnmeasLti.computedGrade, 'incomplete');

  // 4. Neklasifikovatelná kombinace (SA < 157° AND LTI ≥ 14° AND bump ≥ 5 mm) vyžaduje kontrolu měření
  const unclassifiableCase = cloneCase(DEFAULT_PATIENT_CASE);
  unclassifiableCase.imaging.sulcusAngleDeg = 148;
  unclassifiableCase.imaging.lateralTrochlearInclinationDeg = 18;
  unclassifiableCase.imaging.trochlearBumpMm = 6.5;

  const autoUnclass = computeAutoDejourV3(unclassifiableCase.imaging);
  assert.equal(autoUnclass.computedGrade, 'unclassifiable');
  assert.equal(autoUnclass.requiresMeasurementCheck, true);

  const resUnclass = evaluateClinicalCase(unclassifiableCase);
  assert.ok(resUnclass.clinicalAlertsCs.some((a) => a.includes('neklasifikovatelná')));
  assert.ok(
    resUnclass.anatomicalFactors.some(
      (f) => f.id === 'trochlea' && f.status === 'unclassifiable'
    )
  );

  // 5. Hodnota mimo validní rozsah nesmí být vyhodnocena jako norma či platná patologie
  const outOfRangeCase = cloneCase(DEFAULT_PATIENT_CASE);
  outOfRangeCase.imaging.sulcusAngleDeg = 195;
  outOfRangeCase.imaging.lateralTrochlearInclinationDeg = 15;
  outOfRangeCase.imaging.trochlearBumpMm = 3;
  outOfRangeCase.imaging.catonDeschampsIndex = 3.2;

  const autoOor = computeAutoDejourV3(outOfRangeCase.imaging);
  assert.equal(autoOor.computedGrade, 'out_of_range');
  assert.equal(autoOor.requiresMeasurementCheck, true);

  const resOor = evaluateClinicalCase(outOfRangeCase);
  assert.ok(resOor.clinicalAlertsCs.some((a) => a.includes('mimo validní rozsah')));
  assert.equal(resOor.riskStratification.pissScore, 0);
});

test('Přímé zadání klasifikace Dejour A–D nebo 3.0 nevytváří smyšlené numerické hodnoty SA/LTI/bump', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.trochlearDysplasia = 'dejour_C';
  c.imaging.dejourV3Direct = 'grade_2';
  c.imaging.sulcusAngleDeg = null;
  c.imaging.lateralTrochlearInclinationDeg = null;
  c.imaging.trochlearBumpMm = null;

  evaluateClinicalCase(c);
  assert.equal(c.imaging.sulcusAngleDeg, null);
  assert.equal(c.imaging.lateralTrochlearInclinationDeg, null);
  assert.equal(c.imaging.trochlearBumpMm, null);
});

import { evaluateConditionalDiagnostics } from '../engine/conditionalDiagnostics';

test('Inteligentní podmíněné zobrazování zobrazuje doplňková měření pouze při indikaci a vysvětluje důvod i dopad', () => {
  // 1. Nekomplikovaná 1. luxace bez klinických podezření -> skryté doplňkové moduly
  const basePlan = evaluateConditionalDiagnostics(DEFAULT_PATIENT_CASE, false);
  assert.equal(basePlan.highTttgEtiology.visible, false);
  assert.equal(basePlan.torsionalProfile.visible, false);
  assert.equal(basePlan.coronalValgus.visible, false);
  assert.equal(basePlan.speEngagement.visible, false);
  assert.equal(basePlan.revisionPanel.visible, false);

  // 2. Vysoké TT-TG nejasné příčiny, podezření na torzi, valgum s osovou korekcí, podezření na engagement a revizní případ
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.previousStabilizationSurgery = 'mpfl';
  c.clinical.suspectedTorsionStatus = 'positive';
  c.clinical.clinicalValgusStatus = 'positive';
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 22;
  c.imaging.mechanicalValgusDeg = 7;
  c.imaging.axialCorrectionConsidered = true;
  c.imaging.suspectedInsufficientEngagement = true;

  const activePlan = evaluateConditionalDiagnostics(c, true);
  assert.equal(activePlan.highTttgEtiology.visible, true);
  assert.equal(activePlan.torsionalProfile.visible, true);
  assert.equal(activePlan.coronalValgus.visible, true);
  assert.equal(activePlan.coronalValgus.showMldfaMpta, true);
  assert.equal(activePlan.speEngagement.visible, true);
  assert.equal(activePlan.revisionPanel.visible, true);

  for (const prompt of [
    activePlan.highTttgEtiology,
    activePlan.torsionalProfile,
    activePlan.coronalValgus,
    activePlan.speEngagement,
    activePlan.revisionPanel,
  ]) {
    assert.ok(prompt.whyRequestedCs.length > 20, `Chybí vysvětlení proč u ${prompt.id}`);
    assert.ok(prompt.treatmentImpactCs.length > 20, `Chybí dopad na léčbu u ${prompt.id}`);
  }
});

test('Vysoké TT-TG při medializovaném žlábku nebo TF rotaci > 10° podmiňuje TTO a generuje varování', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.ttTgModality = 'mri';
  c.imaging.ttTgMm = 18;
  c.imaging.ttPclMm = 23; // hraniční TT-PCL
  c.imaging.trochlearGrooveMedialization = 'present';
  c.imaging.tibiofemoralRotationDeg = 13;

  const res = evaluateClinicalCase(c);
  const tto = res.recommendedProcedures.find(
    (p) => p.procedureId === 'tto_elmslie_trillat' || p.procedureId === 'tto_fulkerson'
  );
  assert.ok(tto);
  assert.equal(tto.strength, 'conditional');
  assert.ok(res.clinicalAlertsCs.some((a) => a.includes('Medializace trochleárního žlábku')));
  assert.ok(res.clinicalAlertsCs.some((a) => a.includes('tibiofemorální rotace')));
});

test('HKA valgus > 5° s normálním mLDFA a MPTA > 90° lokalizuje deformitu do proximální tibie', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.clinical.clinicalValgusStatus = 'positive';
  c.imaging.mechanicalValgusDeg = 7;
  c.imaging.axialCorrectionConsidered = true;
  c.imaging.mldfaDeg = 87;
  c.imaging.mptaDeg = 93;

  const res = evaluateClinicalCase(c);
  const osteotomy = res.recommendedProcedures.find((p) => p.procedureId === 'varus_dfo');
  assert.ok(osteotomy);
  assert.equal(osteotomy.strength, 'conditional');
  assert.ok(osteotomy.rationaleCs.includes('proximální tibie'));
  assert.ok(osteotomy.rationaleCs.includes('MPTA 93°'));
});

test('Nedostupnost MRI (MPFL, chrupavka, trochlea) není nikdy použita jako důkaz normální anatomie', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.trochlearDysplasia = 'none';
  c.imaging.dejourV3Direct = 'none';
  c.imaging.sulcusAngleDeg = null;
  c.imaging.lateralTrochlearInclinationDeg = null;
  c.imaging.trochlearBumpMm = null;
  c.imaging.mpflStatus = 'not_evaluated';
  c.imaging.chondralLesionStatus = 'not_evaluated';
  c.imaging.pfOsteoarthritisStatus = 'not_evaluated';
  c.imaging.cartilageStatus = 'normal';

  const res = evaluateClinicalCase(c);
  const trochlea = res.anatomicalFactors.find((f) => f.id === 'trochlea')!;
  const mpfl = res.anatomicalFactors.find((f) => f.id === 'mpfl')!;
  const cartilage = res.anatomicalFactors.find((f) => f.id === 'cartilage')!;

  assert.equal(trochlea.status, 'missing');
  assert.equal(mpfl.status, 'missing');
  assert.equal(cartilage.status, 'missing');
  assert.ok(mpfl.driverSummaryCs.includes('nepředstavuje důkaz intaktního vazu'));
  assert.ok(
    res.diagnosticWorkupGapsCs.some((g) => g.includes('nedostupnost vyšetření nelze interpretovat'))
  );

  const report = generateOutpatientReport(c, res);
  assert.ok(report.plainTextCs.includes('Stav MPFL (MRI): nehodnoceno na MRI'));
});

test('Revizní diagnostický panel propisuje nález malpozice tunelu do doporučení, varování i zprávy', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.previousStabilizationSurgery = 'mpfl';
  c.revisionDiagnostics = {
    femoralTunnelPosition: 'malpositioned_anterior_proximal',
    graftStatus: 'elongated_insufficient',
    missedBonyDrivers: 'unaddressed_dysplasia_alta_tttg',
    priorHardwareConflict: 'hardware_in_situ_conflict',
  };

  const res = evaluateClinicalCase(c);
  const mpfl = res.recommendedProcedures.find((p) => p.procedureId === 'mpfl_reconstruction')!;
  assert.ok(mpfl.rationaleCs.includes('Revizní anatomická rekonstrukce MPFL'));
  assert.ok(mpfl.technicalNotesCs.includes('Schöttleho bodu'));
  assert.ok(res.clinicalAlertsCs.some((a) => a.includes('chybná přední/proximální poloha')));
  assert.ok(res.clinicalAlertsCs.some((a) => a.includes('kolidující osteosyntetický materiál')));

  const report = generateOutpatientReport(c, res);
  assert.ok(report.plainTextCs.includes('Revizní diagnostický nález'));
  assert.ok(report.plainTextCs.includes('malpozice (přední/proximální)'));
});

test('Rozlišení všech 6 klinických fenotypů a zákaz vyvození OPI pouze z MRI dysplazie', () => {
  // 1. První luxace pately
  const firstRes = evaluateClinicalCase(DEFAULT_PATIENT_CASE);
  assert.equal(firstRes.phenotype.phenotypeId, 'first_time_dislocation');

  // 2. Objective patellar instability (OPI)
  const opiCase = cloneCase(DEFAULT_PATIENT_CASE);
  opiCase.anamnesis.dislocationPattern = 'recurrent';
  const opiRes = evaluateClinicalCase(opiCase);
  assert.equal(opiRes.phenotype.phenotypeId, 'objective_patellar_instability');

  // 3. Potential patellar instability (PPI): bolest + těžká MRI dysplazie BEZ luxace a BEZ pozitivity apprehension -> NIKDY OPI!
  const ppiMorphCase = cloneCase(DEFAULT_PATIENT_CASE);
  ppiMorphCase.anamnesis.dislocationPattern = 'pain_without_instability';
  ppiMorphCase.anamnesis.dominantSymptom = 'anterior_pain';
  ppiMorphCase.anamnesis.priorDislocationsCount = '0';
  ppiMorphCase.clinical.apprehensionTest = 'negative';
  ppiMorphCase.imaging.trochlearDysplasia = 'dejour_D';
  ppiMorphCase.imaging.trochlearBumpMm = 7;
  ppiMorphCase.imaging.catonDeschampsIndex = 1.38;
  ppiMorphCase.imaging.ttTgModality = 'ct';
  ppiMorphCase.imaging.ttTgMm = 23;
  const ppiMorphRes = evaluateClinicalCase(ppiMorphCase);
  assert.equal(ppiMorphRes.phenotype.phenotypeId, 'potential_patellar_instability');
  assert.notEqual(ppiMorphRes.phenotype.phenotypeId, 'objective_patellar_instability');
  assert.equal(ppiMorphRes.strategy, 'conservative_primary');
  assert.ok(
    !ppiMorphRes.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction')
  );
  assert.ok(ppiMorphRes.phenotype.morphologyOnlyWarningCs?.includes('neprokazuje'));

  // 4. Painful patellar syndrome (PPS): bolest bez luxace a bez anatomické dysplazie
  const ppsCase = cloneCase(DEFAULT_PATIENT_CASE);
  ppsCase.anamnesis.dislocationPattern = 'pain_without_instability';
  ppsCase.anamnesis.dominantSymptom = 'anterior_pain';
  ppsCase.anamnesis.priorDislocationsCount = '0';
  ppsCase.clinical.apprehensionTest = 'negative';
  ppsCase.imaging.trochlearDysplasia = 'none';
  ppsCase.imaging.trochlearBumpMm = 2;
  ppsCase.imaging.catonDeschampsIndex = 1.05;
  ppsCase.imaging.ttTgModality = 'ct';
  ppsCase.imaging.ttTgMm = 12;
  const ppsRes = evaluateClinicalCase(ppsCase);
  assert.equal(ppsRes.phenotype.phenotypeId, 'painful_patellar_syndrome');
  assert.equal(ppsRes.strategy, 'conservative_primary');

  // 5. Habituelní nebo obligátní luxace
  const habCase = cloneCase(DEFAULT_PATIENT_CASE);
  habCase.anamnesis.dislocationPattern = 'habitual_or_fixed';
  const habRes = evaluateClinicalCase(habCase);
  assert.equal(habRes.phenotype.phenotypeId, 'habitual_or_obligatory_dislocation');

  // 6. Revizní instabilita
  const revCase = cloneCase(DEFAULT_PATIENT_CASE);
  revCase.anamnesis.dislocationPattern = 'recurrent';
  revCase.anamnesis.previousStabilizationSurgery = 'mpfl';
  const revRes = evaluateClinicalCase(revCase);
  assert.equal(revRes.phenotype.phenotypeId, 'revision_instability');
});

test('Urgentní situace před elektivním plánováním přeruší elektivní algoritmus a vyžadují akutní ortopedické vyšetření', () => {
  const redFlags: Array<
    'unreducedDislocation' | 'mechanicalBlock' | 'suspectedFracture' | 'extensorMechanismInjury'
  > = [
    'unreducedDislocation',
    'mechanicalBlock',
    'suspectedFracture',
    'extensorMechanismInjury',
  ];

  for (const flag of redFlags) {
    const c = cloneCase(DEFAULT_PATIENT_CASE);
    c.anamnesis.dislocationPattern = 'recurrent';
    c.imaging.trochlearDysplasia = 'dejour_D';
    c.imaging.catonDeschampsIndex = 1.35;
    c.imaging.ttTgModality = 'ct';
    c.imaging.ttTgMm = 22;
    c.clinical[flag] = true;

    const res = evaluateClinicalCase(c);
    assert.equal(res.urgentTriage.isUrgent, true);
    assert.equal(res.urgentTriage.electiveAlgorithmInterrupted, true);
    assert.equal(res.urgentTriage.acuteOrthopedicExamRequired, true);
    assert.equal(res.strategy, 'urgent_acute_evaluation');
    assert.equal(res.recommendedProcedures.length, 0);
    assert.equal(res.riskStratification.pissApplicable, false);
  }

  // Dislokovaný OCF rovněž přeruší elektivní kostní algoritmus (TTO/trochleoplastika neběží)
  const ocfComplex = cloneCase(DEFAULT_PATIENT_CASE);
  ocfComplex.anamnesis.dislocationPattern = 'recurrent';
  ocfComplex.imaging.osteochondralFracture = 'displaced_fragment';
  ocfComplex.imaging.trochlearDysplasia = 'dejour_D';
  ocfComplex.imaging.catonDeschampsIndex = 1.35;
  ocfComplex.imaging.ttTgModality = 'ct';
  ocfComplex.imaging.ttTgMm = 22;
  const ocfRes = evaluateClinicalCase(ocfComplex);
  assert.equal(ocfRes.urgentTriage.isUrgent, true);
  assert.equal(ocfRes.urgentTriage.electiveAlgorithmInterrupted, true);
  assert.equal(ocfRes.strategy, 'surgical_urgent_osteochondral');
  assert.ok(ocfRes.recommendedProcedures.some((p) => p.procedureId === 'ocf_fixation'));
  assert.ok(!ocfRes.recommendedProcedures.some((p) => p.procedureId === 'tto_distalization'));
  assert.ok(
    !ocfRes.recommendedProcedures.some((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')
  );
});

test('Vyhodnocení 7 hlavních rizikových faktorů recidivy a populační omezení PISS bez nevalidovaných %', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.age = 15;
  c.anamnesis.physealStatus = 'open';
  c.anamnesis.contralateralInstability = true;
  c.anamnesis.contralateralStatus = 'yes';
  c.clinical.hyperlaxityStatus = 'positive';
  c.clinical.hyperlaxityBeighton = true;
  c.clinical.clinicalValgusStatus = 'not_examined';
  c.imaging.trochlearDysplasia = 'dejour_B';
  c.imaging.catonDeschampsIndex = 1.34;
  c.imaging.ttTgModality = 'mri';
  c.imaging.ttTgMm = 18;

  const res = evaluateClinicalCase(c);
  // Všech 7 hlavních rizikových faktorů musí být vyhodnoceno
  assert.equal(res.riskStratification.mainRecurrenceRiskFactors.length, 7);
  // Nevyšetřená osa nesmí být vedena jako absent
  const axisFactor = res.riskStratification.mainRecurrenceRiskFactors.find(
    (f) => f.id === 'axial_torsional_deformities'
  )!;
  assert.equal(axisFactor.status, 'unknown');

  // Mimo 1. luxaci není PISS aplikovatelné
  assert.equal(res.riskStratification.pissApplicable, false);
  assert.equal(res.riskStratification.riskTier, 'not_applicable');
  assert.ok(res.riskStratification.pissInapplicabilityReasonCs?.includes('první luxaci'));

  // Nesmí obsahovat nevalidovaný procentuální odhad rizika recidivy
  assert.ok(!/%/.test(res.riskStratification.estimatedRecurrenceRiskCs));
});

test('Terapeutický algoritmus vrací všech 5 kategorií se zdůvodněním a ověřenými zdroji', () => {
  const complexPreset = CLINICAL_PRESETS.find(
    (p) => p.id === 'recurrent_alacarte_dejour_c_d'
  )!;
  const res = evaluateClinicalCase(complexPreset.patientCase);

  assert.equal(res.therapeuticPlan.tracks.length, 5);
  const trackIds = res.therapeuticPlan.tracks.map((t) => t.id);
  assert.deepEqual(trackIds, [
    'conservative_treatment',
    'conditional_early_surgery',
    'elective_stabilization',
    'additional_workup',
    'specialized_complex_consultation',
  ]);

  for (const track of res.therapeuticPlan.tracks) {
    assert.ok(track.summaryCs.length > 20, `Chybí souhrn u větve ${track.id}`);
    assert.ok(track.rationaleCs.length > 20, `Chybí zdůvodnění u větve ${track.id}`);
    assert.ok(track.actionItemsCs.length > 0, `Chybí kroky u větve ${track.id}`);
    assert.ok(track.evidenceIds.length > 0, `Chybí zdroje u větve ${track.id}`);
    for (const evId of track.evidenceIds) {
      assert.ok(EVIDENCE_DATABASE[evId], `Neplatný zdroj ${evId} u větve ${track.id}`);
    }
  }

  const electiveTrack = res.therapeuticPlan.tracks.find((t) => t.id === 'elective_stabilization')!;
  assert.equal(electiveTrack.status, 'primary_recommended');
  const complexTrack = res.therapeuticPlan.tracks.find(
    (t) => t.id === 'specialized_complex_consultation'
  )!;
  assert.equal(complexTrack.status, 'primary_recommended');
});

test('První luxace neznamená automaticky konzervativní léčbu a vysoké riziko neznamená automaticky operaci (preference pacienta)', () => {
  // 1. První luxace s preference open_to_early_surgery + rizikovým sportem/faktory -> podmíněné zvážení časné operace
  const earlyOpt = cloneCase(DEFAULT_PATIENT_CASE);
  earlyOpt.anamnesis.activityLevel = 'pivoting_competitive';
  earlyOpt.anamnesis.functionalLimitation = 'severe';
  earlyOpt.anamnesis.patientPreference = 'open_to_early_surgery';
  earlyOpt.imaging.trochlearDysplasia = 'dejour_B';
  const earlyRes = evaluateClinicalCase(earlyOpt);
  assert.equal(earlyRes.strategy, 'surgical_consider_high_risk');
  assert.equal(
    earlyRes.therapeuticPlan.tracks.find((t) => t.id === 'conditional_early_surgery')!.status,
    'primary_recommended'
  );

  // 2. Vysoké riziko recidivy (PISS = 5), ale pacient preferuje konzervativní léčbu -> operace není vynucena
  const highRiskConserv = cloneCase(DEFAULT_PATIENT_CASE);
  highRiskConserv.anamnesis.age = 15;
  highRiskConserv.anamnesis.physealStatus = 'closing';
  highRiskConserv.anamnesis.contralateralInstability = true;
  highRiskConserv.imaging.trochlearDysplasia = 'dejour_B';
  highRiskConserv.imaging.catonDeschampsIndex = 1.25;
  highRiskConserv.anamnesis.patientPreference = 'prefers_conservative';

  const conservRes = evaluateClinicalCase(highRiskConserv);
  assert.equal(conservRes.riskStratification.pissScore, 5);
  assert.equal(conservRes.strategy, 'conservative_primary');
  assert.equal(conservRes.recommendedProcedures.length, 0);
  assert.equal(
    conservRes.therapeuticPlan.tracks.find((t) => t.id === 'conservative_treatment')!.status,
    'primary_recommended'
  );
  assert.equal(
    conservRes.therapeuticPlan.tracks.find((t) => t.id === 'conditional_early_surgery')!.status,
    'conditional_option'
  );
});

test('Bolest bez objektivní instability + těžká trochleární dysplazie ani při žádosti o operaci NEINDIKUJE MPFL', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'pain_without_instability';
  c.anamnesis.dominantSymptom = 'anterior_pain';
  c.anamnesis.priorDislocationsCount = '0';
  c.anamnesis.rehabStatus = 'completed_ineffective';
  c.anamnesis.rehabCompleted = true;
  c.anamnesis.patientPreference = 'requests_definitive_stabilization';
  c.clinical.apprehensionTest = 'negative';
  c.imaging.trochlearDysplasia = 'dejour_D';
  c.imaging.trochlearBumpMm = 7;

  const res = evaluateClinicalCase(c);
  assert.equal(res.strategy, 'conservative_primary');
  assert.ok(!res.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));
  assert.ok(!res.recommendedProcedures.some((p) => p.procedureId === 'mpfl_physeal_sparing'));
  assert.equal(
    res.therapeuticPlan.tracks.find((t) => t.id === 'elective_stabilization')!.status,
    'not_indicated'
  );
});

test('Osteochondrální / chondrální léze hodnotí samostatné ošetření léze i souběžnou stabilizaci pately', () => {
  // A. Akutní OCF při luxaci -> obojí (OCF + MPFL)
  const ocfPreset = CLINICAL_PRESETS.find((p) => p.id === 'first_ocf_urgent')!;
  const ocfRes = evaluateClinicalCase(ocfPreset.patientCase);
  assert.equal(ocfRes.therapeuticPlan.osteochondralAssessment.hasLesion, true);
  assert.ok(ocfRes.therapeuticPlan.osteochondralAssessment.isolatedTreatmentNeedCs.includes('ANO'));
  assert.ok(
    ocfRes.therapeuticPlan.osteochondralAssessment.concurrentStabilizationNeedCs.includes('MPFL')
  );

  // B. Fokální defekt ICRS IV bez instability s intaktním MPFL po selhání RHB -> izolované ošetření chrupavky BEZ MPFL
  const isolatedChondral = cloneCase(DEFAULT_PATIENT_CASE);
  isolatedChondral.anamnesis.dislocationPattern = 'pain_without_instability';
  isolatedChondral.anamnesis.dominantSymptom = 'anterior_pain';
  isolatedChondral.anamnesis.priorDislocationsCount = '0';
  isolatedChondral.anamnesis.rehabStatus = 'completed_ineffective';
  isolatedChondral.anamnesis.rehabCompleted = true;
  isolatedChondral.clinical.apprehensionTest = 'negative';
  isolatedChondral.imaging.mpflStatus = 'intact';
  isolatedChondral.imaging.chondralLesionStatus = 'present';
  isolatedChondral.imaging.chondralSeverity = 'icrs_4';
  isolatedChondral.imaging.chondralSizeCm2 = 1.4;
  isolatedChondral.imaging.cartilageStatus = 'focal_full_thickness';

  const isoRes = evaluateClinicalCase(isolatedChondral);
  assert.ok(isoRes.recommendedProcedures.some((p) => p.procedureId === 'cartilage_restoration'));
  assert.ok(!isoRes.recommendedProcedures.some((p) => p.procedureId === 'mpfl_reconstruction'));
  assert.ok(
    isoRes.therapeuticPlan.osteochondralAssessment.concurrentStabilizationNeedCs.includes('BEZ MPFL')
  );
});

test('Strukturovaný rehabilitační plán obsahuje hlavní cíle, kritéria progrese i důvody přehodnocení v UI a reportu', () => {
  const res = evaluateClinicalCase(DEFAULT_PATIENT_CASE);
  assert.ok(res.conservativeProtocol.mainGoalsCs.length >= 3);
  assert.ok(res.conservativeProtocol.progressionCriteriaCs.length >= 3);
  assert.ok(res.conservativeProtocol.reassessmentReasonsCs.length >= 3);
  for (const ph of res.conservativeProtocol.phasesCs) {
    assert.ok(ph.progressionCriteriaCs.length > 15);
  }

  const report = generateOutpatientReport(DEFAULT_PATIENT_CASE, res);
  assert.ok(report.plainTextCs.includes('Rozřazení do terapeutických větví algoritmu'));
  assert.ok(report.plainTextCs.includes('Hlavní cíle rehabilitace'));
  assert.ok(report.plainTextCs.includes('Důvody přehodnocení léčby'));
});

test('Hraniční a nejednoznačná evidence (CDI 1,25, Dejour C, anteverze 24°) nabízí strukturované alternativy se zdroji', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.anamnesis.dislocationPattern = 'recurrent';
  c.imaging.catonDeschampsIndex = 1.25;
  c.imaging.trochlearDysplasia = 'dejour_C';
  c.imaging.femoralAnteversionDeg = 24;

  const res = evaluateClinicalCase(c);
  const altIds = res.therapeuticPlan.ambiguousEvidenceAlternatives.map((a) => a.id);
  assert.ok(altIds.includes('ALT_BORDERLINE_ALTA_CDI_SPE'));
  assert.ok(altIds.includes('ALT_MODERATE_DYSPLASIA'));
  assert.ok(altIds.includes('ALT_FEMORAL_ANTEVERSION_20_29'));

  for (const alt of res.therapeuticPlan.ambiguousEvidenceAlternatives) {
    assert.ok(alt.optionACs.length > 15);
    assert.ok(alt.optionBCs.length > 15);
    assert.ok(alt.evidenceIds.length > 0);
    for (const id of alt.evidenceIds) {
      assert.ok(EVIDENCE_DATABASE[id], `Neplatný zdroj ${id} v alternativě ${alt.id}`);
    }
  }
});

import { PROCEDURE_STATUS_LABELS } from '../procedures/procedureEvaluationMatrix';

test('Výběr chirurgického výkonu posuzuje všech 16 požadovaných výkonů se 6 stavy, příčinami, přínosem, riziky, kontraindikacemi a alternativami', () => {
  const required16Ids = [
    'mpfl_reconstruction',
    'mpfl_physeal_sparing',
    'mqtfl_reconstruction',
    'tto_elmslie_trillat',
    'tto_distalization',
    'tto_combined_medial_distal',
    'tto_fulkerson',
    'trochleoplasty_bereiter_dejour',
    'derotation_dfo',
    'derotation_tibial',
    'varus_dfo',
    'guided_growth_valgus',
    'lateral_lengthening',
    'ocf_fixation',
    'cartilage_restoration',
    'revision_stabilization',
  ];

  const complexPreset = CLINICAL_PRESETS.find(
    (p) => p.id === 'recurrent_alacarte_dejour_c_d'
  )!;
  const res = evaluateClinicalCase(complexPreset.patientCase);

  assert.equal(res.procedureEvaluations.length, 16);
  const actualIds = res.procedureEvaluations.map((p) => p.procedureId);
  for (const id of required16Ids) {
    assert.ok(actualIds.includes(id), `Chybí posouzení výkonu ${id}`);
  }

  const validStatusLabels = new Set(Object.values(PROCEDURE_STATUS_LABELS));
  for (const item of res.procedureEvaluations) {
    assert.ok(validStatusLabels.has(item.statusLabelCs), `Neplatný label u ${item.procedureId}`);
    assert.ok(item.clinicalCauseCs.length > 10, `Chybí klinická příčina u ${item.procedureId}`);
    assert.ok(item.anatomicalCauseCs.length > 5, `Chybí anatomická příčina u ${item.procedureId}`);
    assert.ok(
      item.expectedBenefitMechanismCs.length > 20,
      `Chybí mechanismus přínosu u ${item.procedureId}`
    );
    assert.ok(
      item.mainRisksCs.length > 0 && item.mainRisksCs.join('; ').length > 15,
      `Chybí hlavní rizika u ${item.procedureId}`
    );
    assert.ok(item.contraindicationsCs.length > 0, `Chybí kontraindikace u ${item.procedureId}`);
    assert.ok(item.alternativeCs.length > 10, `Chybí alternativa u ${item.procedureId}`);
    assert.ok(item.combinationRoleCs.length > 10, `Chybí role kombinace u ${item.procedureId}`);
    assert.ok(item.evidenceIds.length > 0, `Chybí zdroje u ${item.procedureId}`);
    for (const evId of item.evidenceIds) {
      assert.ok(EVIDENCE_DATABASE[evId], `Neplatný zdroj ${evId} u ${item.procedureId}`);
    }
  }

  // MQTFL je alternativní výkon při indikovaném MPFL; trochleoplastika uvádí kombinaci s MPFL
  const mqtfl = res.procedureEvaluations.find((p) => p.procedureId === 'mqtfl_reconstruction')!;
  assert.equal(mqtfl.status, 'alternative');
  assert.equal(mqtfl.statusLabelCs, 'Alternativní výkon');

  const troch = res.procedureEvaluations.find(
    (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
  )!;
  assert.equal(troch.status, 'supported');
  assert.ok(troch.combinationRoleCs.includes('MPFL'));

  const report = generateOutpatientReport(complexPreset.patientCase, res);
  assert.ok(report.plainTextCs.includes('Posouzení jednotlivých operačních výkonů dle příčin'));
});

test('Překročení samotných numerických prahů bez klinické indikace NIKDY nedává status Podporováno dostupnými nálezy', () => {
  // 1. Bolest bez objektivity instability + extrémní numerické prahy
  const painCase = cloneCase(DEFAULT_PATIENT_CASE);
  painCase.anamnesis.dislocationPattern = 'pain_without_instability';
  painCase.anamnesis.dominantSymptom = 'anterior_pain';
  painCase.anamnesis.rehabStatus = 'not_done';
  painCase.clinical.apprehensionTest = 'negative';
  painCase.imaging.catonDeschampsIndex = 1.38;
  painCase.imaging.ttTgModality = 'ct';
  painCase.imaging.ttTgMm = 24;
  painCase.imaging.trochlearBumpMm = 7;
  painCase.imaging.femoralAnteversionDeg = 34;
  painCase.imaging.externalTibialTorsionDeg = 42;
  painCase.imaging.mechanicalValgusDeg = 7;
  painCase.imaging.mldfaDeg = 82;

  const painRes = evaluateClinicalCase(painCase);
  assert.ok(
    painRes.procedureEvaluations.every((p) => p.status !== 'supported'),
    'U bolesti bez instability nesmí být žádný výkon Podporováno dostupnými nálezy'
  );

  // 2. Nízkoriziková první luxace s preferencí konzervativní léčby a překročenými numerickými prahy
  const firstCase = cloneCase(DEFAULT_PATIENT_CASE);
  firstCase.anamnesis.age = 27;
  firstCase.anamnesis.patientPreference = 'prefers_conservative';
  firstCase.imaging.catonDeschampsIndex = 1.35;
  firstCase.imaging.ttTgModality = 'ct';
  firstCase.imaging.ttTgMm = 23;
  firstCase.imaging.trochlearBumpMm = 7;
  firstCase.imaging.femoralAnteversionDeg = 33;
  firstCase.imaging.externalTibialTorsionDeg = 42;

  const firstRes = evaluateClinicalCase(firstCase);
  assert.ok(
    firstRes.procedureEvaluations.every((p) => p.status !== 'supported'),
    'Překročení numerických prahů u konzervativně vedené první luxace nesmí dávat Podporováno'
  );
});

test('Stav Nelze posoudit bez doplnění údajů se spouští při chybějícím apprehension, neznámých fýzách, bez modality TT-TG, bez mLDFA/MPTA či revizní diagnostiky', () => {
  // A. Chybějící apprehension test u subjektivní instability
  const noApp = cloneCase(DEFAULT_PATIENT_CASE);
  noApp.anamnesis.dislocationPattern = 'recurrent_subluxation';
  noApp.clinical.apprehensionTest = 'not_examined';
  const noAppRes = evaluateClinicalCase(noApp);
  assert.equal(
    noAppRes.procedureEvaluations.find((p) => p.procedureId === 'mpfl_reconstruction')!.status,
    'insufficient_data'
  );

  // B. Recidivující OPI bez modality TT-TG, bez mLDFA/MPTA u HKA > 5°, a s nehodnocenou revizní diagnostikou
  const incompleteOpi = cloneCase(DEFAULT_PATIENT_CASE);
  incompleteOpi.anamnesis.age = 15;
  incompleteOpi.anamnesis.physealStatus = 'unknown';
  incompleteOpi.anamnesis.dislocationPattern = 'recurrent';
  incompleteOpi.anamnesis.previousStabilizationSurgery = 'mpfl';
  incompleteOpi.imaging.ttTgModality = null;
  incompleteOpi.imaging.ttTgMm = 21;
  incompleteOpi.clinical.clinicalValgusStatus = 'positive';
  incompleteOpi.imaging.mechanicalValgusDeg = 7;
  incompleteOpi.imaging.mldfaDeg = null;
  incompleteOpi.imaging.mptaDeg = null;

  const incRes = evaluateClinicalCase(incompleteOpi);
  const mpflStd = incRes.procedureEvaluations.find((p) => p.procedureId === 'mpfl_reconstruction')!;
  const ttoMed = incRes.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!;
  const varusDfo = incRes.procedureEvaluations.find((p) => p.procedureId === 'varus_dfo')!;
  const revProc = incRes.procedureEvaluations.find((p) => p.procedureId === 'revision_stabilization')!;

  assert.equal(mpflStd.status, 'insufficient_data');
  assert.equal(ttoMed.status, 'insufficient_data');
  assert.equal(varusDfo.status, 'insufficient_data');
  assert.equal(revProc.status, 'insufficient_data');
  assert.equal(revProc.statusLabelCs, 'Nelze posoudit bez doplnění údajů');
});

test('Kombinovaná TTO, řízený růst vs. kontraindikace DFO u otevřených fýz a revizní stabilizace', () => {
  // 1. Kombinovaná TTO (medializace + distalizace): bez klinického maltrackingu zůstává podmíněná, s výrazným J-signem je podporována
  const combCaseNoJ = cloneCase(DEFAULT_PATIENT_CASE);
  combCaseNoJ.anamnesis.dislocationPattern = 'recurrent';
  combCaseNoJ.imaging.catonDeschampsIndex = 1.36;
  combCaseNoJ.imaging.ttTgModality = 'ct';
  combCaseNoJ.imaging.ttTgMm = 23;
  combCaseNoJ.imaging.ttPclMm = 25;
  combCaseNoJ.imaging.cartilageStatus = 'normal';
  combCaseNoJ.imaging.chondralLesionStatus = 'absent';
  combCaseNoJ.clinical.jSign = 'absent';

  const combNoJRes = evaluateClinicalCase(combCaseNoJ);
  assert.equal(
    combNoJRes.procedureEvaluations.find((p) => p.procedureId === 'tto_combined_medial_distal')!.status,
    'conditional'
  );

  const combCase = cloneCase(combCaseNoJ);
  combCase.clinical.jSign = 'marked';

  const combRes = evaluateClinicalCase(combCase);
  assert.equal(
    combRes.procedureEvaluations.find((p) => p.procedureId === 'tto_combined_medial_distal')!.status,
    'supported'
  );
  assert.equal(
    combRes.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!.status,
    'alternative'
  );
  assert.equal(
    combRes.procedureEvaluations.find((p) => p.procedureId === 'tto_distalization')!.status,
    'alternative'
  );

  // 2. Pediatrický pacient s otevřenými fýzami a HKA > 5° -> řízený růst Podporováno, varizační DFO Kontraindikováno
  const pedsPreset = CLINICAL_PRESETS.find((p) => p.id === 'pediatric_open_physis')!;
  const pedsRes = evaluateClinicalCase(pedsPreset.patientCase);
  assert.equal(
    pedsRes.procedureEvaluations.find((p) => p.procedureId === 'guided_growth_valgus')!.status,
    'supported'
  );
  assert.equal(
    pedsRes.procedureEvaluations.find((p) => p.procedureId === 'varus_dfo')!.status,
    'contraindicated'
  );

  // 3. Revizní případ s vyplněnou revizní diagnostikou -> revizní výkony Podporováno
  const revCase = cloneCase(DEFAULT_PATIENT_CASE);
  revCase.anamnesis.dislocationPattern = 'recurrent';
  revCase.anamnesis.previousStabilizationSurgery = 'mpfl';
  revCase.revisionDiagnostics = {
    femoralTunnelPosition: 'malpositioned_anterior_proximal',
    graftStatus: 'elongated_insufficient',
    missedBonyDrivers: 'unaddressed_dysplasia_alta_tttg',
    priorHardwareConflict: 'none',
  };
  const revRes = evaluateClinicalCase(revCase);
  assert.equal(
    revRes.procedureEvaluations.find((p) => p.procedureId === 'revision_stabilization')!.status,
    'supported'
  );
});

test('Bezpečnostní pravidla 1–3: izolovaná MPFL vs. kostní deformity, multi-faktorová brána trochleoplastiky a CDI+SPE nuance', () => {
  // 1. MPFL: bez závažných kostních abnormalit -> izolovaná role; s kostní deformitou -> pouze kombinace
  const isoMpflCase = cloneCase(DEFAULT_PATIENT_CASE);
  isoMpflCase.anamnesis.dislocationPattern = 'recurrent';
  const isoRes = evaluateClinicalCase(isoMpflCase);
  const isoEval = isoRes.procedureEvaluations.find((p) => p.procedureId === 'mpfl_reconstruction')!;
  assert.equal(isoEval.status, 'supported');
  assert.ok(isoEval.combinationRoleCs.includes('Izolovaná rekonstrukce MPFL'));

  const bonyMpflCase = cloneCase(isoMpflCase);
  bonyMpflCase.imaging.catonDeschampsIndex = 1.35;
  const bonyRes = evaluateClinicalCase(bonyMpflCase);
  const bonyEval = bonyRes.procedureEvaluations.find((p) => p.procedureId === 'mpfl_reconstruction')!;
  assert.equal(bonyEval.status, 'supported');
  assert.ok(bonyEval.combinationRoleCs.includes('V kombinaci s korekcí'));

  // 2. Trochleoplastika: Dejour B, D a 3.0 typ 3 bez výrazného J-signu NESMÍ automaticky znamenat podporovanou/adjunctive trochleoplastiku
  for (const cfg of [
    { td: 'dejour_B' as const, v3: 'none' as const },
    { td: 'dejour_D' as const, v3: 'none' as const },
    { td: 'none' as const, v3: 'grade_3' as const },
  ]) {
    const tCase = cloneCase(DEFAULT_PATIENT_CASE);
    tCase.anamnesis.dislocationPattern = 'recurrent';
    tCase.clinical.jSign = 'absent';
    tCase.imaging.trochlearDysplasia = cfg.td;
    tCase.imaging.dejourV3Direct = cfg.v3;
    tCase.imaging.trochlearBumpMm = null;
    const tRes = evaluateClinicalCase(tCase);
    const tMat = tRes.procedureEvaluations.find(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )!;
    const tSel = tRes.recommendedProcedures.find(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )!;
    assert.equal(tMat.status, 'conditional');
    assert.equal(tSel.strength, 'conditional');
  }

  // Trochleární defekt chrupavky plné tloušťky (ICRS IV) kontraindikuje trochleoplastiku i při Dejour D + výrazném J-signu
  const trochChondral = cloneCase(DEFAULT_PATIENT_CASE);
  trochChondral.anamnesis.dislocationPattern = 'recurrent';
  trochChondral.clinical.jSign = 'marked';
  trochChondral.imaging.trochlearDysplasia = 'dejour_D';
  trochChondral.imaging.trochlearBumpMm = 7;
  trochChondral.imaging.chondralLesionStatus = 'present';
  trochChondral.imaging.chondralLocation = 'trochlea_central';
  trochChondral.imaging.chondralSeverity = 'icrs_4';
  const trochChondralRes = evaluateClinicalCase(trochChondral);
  assert.equal(
    trochChondralRes.procedureEvaluations.find(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )!.status,
    'contraindicated'
  );
  assert.ok(
    trochChondralRes.contraindicatedProcedures.some(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )
  );

  // 3. Distalizace: normální CDI nevylučuje patologický SPE, ale samotné abnormální SPE bez J-signu/alta NEINDIKUJE distalizaci
  const speOnlyCase = cloneCase(DEFAULT_PATIENT_CASE);
  speOnlyCase.anamnesis.dislocationPattern = 'recurrent';
  speOnlyCase.clinical.jSign = 'absent';
  speOnlyCase.imaging.catonDeschampsIndex = 1.08;
  speOnlyCase.imaging.speRatio = 0.36;
  const speOnlyRes = evaluateClinicalCase(speOnlyCase);
  const speFactor = speOnlyRes.anatomicalFactors.find((f) => f.id === 'spe')!;
  assert.equal(speFactor.status, 'pathologic');
  assert.ok(speFactor.driverSummaryCs.includes('Normální CDI nevylučuje'));
  assert.equal(
    speOnlyRes.procedureEvaluations.find((p) => p.procedureId === 'tto_distalization')!.status,
    'not_supported'
  );
  assert.ok(
    !speOnlyRes.recommendedProcedures.some((p) => p.procedureId === 'tto_distalization')
  );
});

test('Bezpečnostní pravidla 4–7: příčina CT TT-TG > 20 mm, lokalizace AMZ, metodika/maltracking torze a tilt vs. kontraktura', () => {
  // 4. CT TT-TG = 22 mm bez ověření TT-PCL / žlábku / TF rotace -> Nelze posoudit a nikdy adjunctive osteotomie
  const unverifiedTtTg = cloneCase(DEFAULT_PATIENT_CASE);
  unverifiedTtTg.anamnesis.dislocationPattern = 'recurrent';
  unverifiedTtTg.imaging.ttTgModality = 'ct';
  unverifiedTtTg.imaging.ttTgMm = 22;
  unverifiedTtTg.imaging.ttPclMm = null;
  unverifiedTtTg.imaging.trochlearGrooveMedialization = 'not_assessed';
  unverifiedTtTg.imaging.tibiofemoralRotationDeg = null;
  const unvRes = evaluateClinicalCase(unverifiedTtTg);
  assert.equal(
    unvRes.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!.status,
    'insufficient_data'
  );
  const ttoRec = unvRes.recommendedProcedures.find((p) => p.procedureId === 'tto_elmslie_trillat');
  assert.ok(!ttoRec || ttoRec.strength === 'conditional');

  // 5. AMZ dle Fulkersona: mediální léze kontraindikuje; bipolární/patella baja podmiňuje; chybějící lokalizace -> insufficient_data
  const amzMedial = cloneCase(DEFAULT_PATIENT_CASE);
  amzMedial.anamnesis.dislocationPattern = 'recurrent';
  amzMedial.imaging.ttTgModality = 'ct';
  amzMedial.imaging.ttTgMm = 22;
  amzMedial.imaging.ttPclMm = 24;
  amzMedial.imaging.chondralLesionStatus = 'present';
  amzMedial.imaging.chondralLocation = 'patella_medial_odd';
  const amzMedRes = evaluateClinicalCase(amzMedial);
  assert.equal(
    amzMedRes.procedureEvaluations.find((p) => p.procedureId === 'tto_fulkerson')!.status,
    'contraindicated'
  );
  assert.ok(
    amzMedRes.contraindicatedProcedures.some((p) => p.procedureId === 'tto_fulkerson')
  );

  const amzBipolar = cloneCase(amzMedial);
  amzBipolar.imaging.chondralLocation = 'bipolar';
  const amzBipRes = evaluateClinicalCase(amzBipolar);
  assert.equal(
    amzBipRes.procedureEvaluations.find((p) => p.procedureId === 'tto_fulkerson')!.status,
    'conditional'
  );

  const amzMissingLoc = cloneCase(amzMedial);
  amzMissingLoc.imaging.chondralLocation = undefined;
  const amzMissRes = evaluateClinicalCase(amzMissingLoc);
  assert.equal(
    amzMissRes.procedureEvaluations.find((p) => p.procedureId === 'tto_fulkerson')!.status,
    'insufficient_data'
  );

  // 6. Torzní korekce: metodika Waidelich (práh 35°) vs. Murphy (práh 28°) + klinický maltracking
  const torsBase = cloneCase(DEFAULT_PATIENT_CASE);
  torsBase.anamnesis.dislocationPattern = 'recurrent';
  torsBase.clinical.suspectedTorsionStatus = 'positive';
  torsBase.clinical.jSign = 'marked';
  torsBase.imaging.femoralAnteversionDeg = 32;
  torsBase.imaging.torsionMeasurementMethod = 'waidelich';
  const torsWaid = evaluateClinicalCase(torsBase);
  assert.equal(
    torsWaid.procedureEvaluations.find((p) => p.procedureId === 'derotation_dfo')!.status,
    'conditional'
  );

  const torsMurphCase = cloneCase(torsBase);
  torsMurphCase.imaging.torsionMeasurementMethod = 'murphy';
  const torsMurph = evaluateClinicalCase(torsMurphCase);
  assert.equal(
    torsMurph.procedureEvaluations.find((p) => p.procedureId === 'derotation_dfo')!.status,
    'supported'
  );

  const torsNoMaltracking = cloneCase(torsMurphCase);
  torsNoMaltracking.clinical.suspectedTorsionStatus = 'negative';
  torsNoMaltracking.clinical.suspectedTorsion = false;
  torsNoMaltracking.clinical.jSign = 'absent';
  const torsNoMalRes = evaluateClinicalCase(torsNoMaltracking);
  assert.equal(
    torsNoMalRes.procedureEvaluations.find((p) => p.procedureId === 'derotation_dfo')!.status,
    'conditional'
  );

  // 7. Laterální retinakulum: vysoký pasivní korigovatelný tilt (26°) není kontraktura -> neindikuje uvolnění; izolovaný release vždy kontraindikován
  const secTilt = cloneCase(DEFAULT_PATIENT_CASE);
  secTilt.anamnesis.dislocationPattern = 'recurrent';
  secTilt.clinical.passiveTiltCorrectability = 'correctable';
  secTilt.clinical.lateralRetinaculumTightness = false;
  secTilt.imaging.patellarTiltDeg = 26;
  const secTiltRes = evaluateClinicalCase(secTilt);
  assert.equal(
    secTiltRes.procedureEvaluations.find((p) => p.procedureId === 'lateral_lengthening')!.status,
    'not_supported'
  );
  assert.ok(
    secTiltRes.contraindicatedProcedures.some((p) => p.procedureId === 'isolated_lateral_release')
  );
});

test('Bezpečnostní pravidla 8–9: pediatrická ochrana fýz a dopad pokročilé PF artrózy na stabilitu, trochleu i distalizaci', () => {
  // 8. Pediatrická větev: otevřené fýzy blokují všechny dospělé kostní výkony (včetně kombinované TTO a tibiální derotace)
  const pedsFull = cloneCase(DEFAULT_PATIENT_CASE);
  pedsFull.anamnesis.age = 13;
  pedsFull.anamnesis.physealStatus = 'open';
  pedsFull.anamnesis.dislocationPattern = 'recurrent';
  pedsFull.imaging.ttTgModality = 'ct';
  pedsFull.imaging.ttTgMm = 23;
  pedsFull.imaging.catonDeschampsIndex = 1.36;
  pedsFull.imaging.trochlearDysplasia = 'dejour_D';
  pedsFull.imaging.externalTibialTorsionDeg = 42;
  pedsFull.imaging.mechanicalValgusDeg = 7;

  const pedsRes = evaluateClinicalCase(pedsFull);
  for (const adultBonyId of [
    'tto_elmslie_trillat',
    'tto_distalization',
    'tto_combined_medial_distal',
    'trochleoplasty_bereiter_dejour',
    'derotation_tibial',
    'varus_dfo',
  ]) {
    assert.equal(
      pedsRes.procedureEvaluations.find((p) => p.procedureId === adultBonyId)!.status,
      'contraindicated',
      `Výkon ${adultBonyId} musí být u otevřených fýz kontraindikován`
    );
    assert.ok(
      pedsRes.contraindicatedProcedures.some((p) => p.procedureId === adultBonyId),
      `Výkon ${adultBonyId} musí být v contraindicatedProcedures`
    );
  }
  assert.ok(
    pedsRes.recommendedProcedures.some((p) => p.procedureId === 'mpfl_physeal_sparing')
  );

  // 9. Pokročilá PF artróza (Iwano III–IV): kontraindikuje trochleoplastiku, distalizaci a TTO; podmiňuje MPFL/MQTFL/revizi
  const oaCase = cloneCase(DEFAULT_PATIENT_CASE);
  oaCase.anamnesis.dislocationPattern = 'recurrent';
  oaCase.anamnesis.previousStabilizationSurgery = 'mpfl';
  oaCase.revisionDiagnostics = {
    femoralTunnelPosition: 'malpositioned_anterior_proximal',
    graftStatus: 'elongated_insufficient',
    missedBonyDrivers: 'unaddressed_dysplasia_alta_tttg',
    priorHardwareConflict: 'none',
  };
  oaCase.clinical.jSign = 'marked';
  oaCase.imaging.trochlearDysplasia = 'dejour_D';
  oaCase.imaging.catonDeschampsIndex = 1.35;
  oaCase.imaging.ttTgModality = 'ct';
  oaCase.imaging.ttTgMm = 22;
  oaCase.imaging.ttPclMm = 24;
  oaCase.imaging.cartilageStatus = 'advanced_pf_oa';
  oaCase.imaging.pfOsteoarthritisStatus = 'present';
  oaCase.imaging.pfOaSeverity = 'iwano_3';

  const oaRes = evaluateClinicalCase(oaCase);
  assert.equal(
    oaRes.procedureEvaluations.find((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')!.status,
    'contraindicated'
  );
  assert.equal(
    oaRes.procedureEvaluations.find((p) => p.procedureId === 'tto_distalization')!.status,
    'contraindicated'
  );
  assert.equal(
    oaRes.procedureEvaluations.find((p) => p.procedureId === 'mpfl_reconstruction')!.status,
    'conditional'
  );
  assert.equal(
    oaRes.procedureEvaluations.find((p) => p.procedureId === 'mqtfl_reconstruction')!.status,
    'conditional'
  );
  assert.equal(
    oaRes.procedureEvaluations.find((p) => p.procedureId === 'revision_stabilization')!.status,
    'conditional'
  );
  assert.equal(
    oaRes.recommendedProcedures.find((p) => p.procedureId === 'mpfl_reconstruction')!.strength,
    'conditional'
  );
  assert.ok(
    oaRes.contraindicatedProcedures.some((p) => p.procedureId === 'tto_distalization')
  );
  assert.ok(
    oaRes.contraindicatedProcedures.some((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')
  );
});

test('Inteligentní posouzení kombinovaných deformit: 5 interakcí, zákaz mechanického sčítání a varování před nadbytečnou korekcí', () => {
  // A. Závažná femorální anteverze + zvýšené CT TT-TG (bez extrémního TT-PCL ≥ 24) -> DDFO podporováno, medializace TTO podmíněná bez sčítání
  const ddfoOverlap = cloneCase(DEFAULT_PATIENT_CASE);
  ddfoOverlap.anamnesis.dislocationPattern = 'recurrent';
  ddfoOverlap.clinical.suspectedTorsionStatus = 'positive';
  ddfoOverlap.clinical.jSign = 'marked';
  ddfoOverlap.imaging.femoralAnteversionDeg = 34;
  ddfoOverlap.imaging.torsionMeasurementMethod = 'murphy';
  ddfoOverlap.imaging.ttTgModality = 'ct';
  ddfoOverlap.imaging.ttTgMm = 21;
  ddfoOverlap.imaging.ttPclMm = 22;

  const ddfoRes = evaluateClinicalCase(ddfoOverlap);
  assert.equal(ddfoRes.combinedDeformityAssessment.hasCombinedDeformities, true);
  assert.ok(
    ddfoRes.combinedDeformityAssessment.interactions.some((i) => i.id === 'INT_DDFO_TT_TG')
  );
  assert.ok(
    ddfoRes.combinedDeformityAssessment.interactions.some((i) => i.id === 'INT_MEDIALIZATION_LOAD')
  );
  assert.ok(
    ddfoRes.combinedDeformityAssessment.overlappingCorrectionWarningsCs.some((w) =>
      w.includes('nadbytečné')
    )
  );
  assert.equal(
    ddfoRes.recommendedProcedures.find((p) => p.procedureId === 'tto_elmslie_trillat')!.strength,
    'conditional'
  );
  assert.equal(
    ddfoRes.procedureEvaluations.find((p) => p.procedureId === 'tto_elmslie_trillat')!.status,
    'conditional'
  );
  assert.equal(
    ddfoRes.procedureEvaluations.find((p) => p.procedureId === 'derotation_dfo')!.status,
    'supported'
  );

  // B. Trochleoplastika (Dejour D + bump 7 mm + J-sign) + TT-TG 21 mm (TT-PCL 22 mm) -> trochleoplastika mění žlábek, TTO podmíněná
  const trochOverlap = cloneCase(DEFAULT_PATIENT_CASE);
  trochOverlap.anamnesis.dislocationPattern = 'recurrent';
  trochOverlap.clinical.jSign = 'marked';
  trochOverlap.imaging.trochlearDysplasia = 'dejour_D';
  trochOverlap.imaging.sulcusAngleDeg = 162;
  trochOverlap.imaging.lateralTrochlearInclinationDeg = 10;
  trochOverlap.imaging.trochlearBumpMm = 7;
  trochOverlap.imaging.ttTgModality = 'ct';
  trochOverlap.imaging.ttTgMm = 21;
  trochOverlap.imaging.ttPclMm = 22;

  const trochRes = evaluateClinicalCase(trochOverlap);
  assert.ok(
    trochRes.combinedDeformityAssessment.interactions.some(
      (i) => i.id === 'INT_TROCHLEOPLASTY_GROOVE'
    )
  );
  assert.equal(
    trochRes.recommendedProcedures.find((p) => p.procedureId === 'tto_elmslie_trillat')!.strength,
    'conditional'
  );
  assert.equal(
    trochRes.procedureEvaluations.find((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')!
      .status,
    'supported'
  );

  // C. Osová korekce valgozity (HKA 7°, mLDFA 82°) + patella alta + TT-TG 21 mm (TT-PCL 22 mm) -> varus DFO mění Q-úhel, distalizace mění engagement
  const valgusOverlap = cloneCase(DEFAULT_PATIENT_CASE);
  valgusOverlap.anamnesis.dislocationPattern = 'recurrent';
  valgusOverlap.clinical.clinicalValgusStatus = 'positive';
  valgusOverlap.clinical.jSign = 'marked';
  valgusOverlap.imaging.mechanicalValgusDeg = 7;
  valgusOverlap.imaging.mldfaDeg = 82;
  valgusOverlap.imaging.mptaDeg = 88;
  valgusOverlap.imaging.catonDeschampsIndex = 1.34;
  valgusOverlap.imaging.speRatio = 0.37;
  valgusOverlap.imaging.ttTgModality = 'ct';
  valgusOverlap.imaging.ttTgMm = 21;
  valgusOverlap.imaging.ttPclMm = 22;

  const valgusRes = evaluateClinicalCase(valgusOverlap);
  assert.ok(
    valgusRes.combinedDeformityAssessment.interactions.some(
      (i) => i.id === 'INT_AXIAL_LATERAL_PULL'
    )
  );
  assert.ok(
    valgusRes.combinedDeformityAssessment.interactions.some(
      (i) => i.id === 'INT_DISTALIZATION_CONTACT'
    )
  );
  assert.equal(
    valgusRes.procedureEvaluations.find((p) => p.procedureId === 'varus_dfo')!.status,
    'supported'
  );
  assert.equal(
    valgusRes.recommendedProcedures.find((p) => p.procedureId === 'tto_elmslie_trillat')!.strength,
    'conditional'
  );
});

test('Rozbalovací operační plán obsahuje všech 8 sekcí, Schöttleho/izometrii MPFL, směr/cíl TTO, ne-superioritu a autoritu operatéra', () => {
  const complexPreset = CLINICAL_PRESETS.find(
    (p) => p.id === 'recurrent_alacarte_dejour_c_d'
  )!;
  const res = evaluateClinicalCase(complexPreset.patientCase);

  assert.ok(res.recommendedProcedures.length >= 4);
  for (const proc of res.recommendedProcedures) {
    const plan = proc.surgicalPlan;
    assert.ok(plan, `Chybí rozbalovací operační plán u ${proc.procedureId}`);
    assert.ok(plan.technicalVariantsCs.length > 0);
    assert.ok(plan.anatomicalTargetCs.length > 15);
    assert.ok(plan.executionPrincipleCs.length > 20);
    assert.ok(plan.fixationOptionsCs.length > 0);
    assert.ok(plan.anatomicalRisksCs.length > 0);
    assert.ok(plan.contraindicationsCs.length > 0);
    assert.ok(plan.mainComplicationsCs.length > 0);
    assert.ok(plan.alternativesCs.length > 10);
    assert.ok(plan.planningLimitsNoteCs.includes('nevypočítávají'));
    assert.ok(plan.techniqueSuperiorityNoteCs.length > 20);
    assert.ok(plan.surgeonAuthorityDisclaimerCs.includes('ošetřujícího operatéra'));
  }

  const mpflPlan = res.recommendedProcedures.find(
    (p) => p.procedureId === 'mpfl_reconstruction'
  )!.surgicalPlan!;
  assert.ok(mpflPlan.mpflBiomechanicsCs?.includes('Schöttleho bod'));
  assert.ok(mpflPlan.mpflBiomechanicsCs?.includes('izometrie'));
  assert.ok(mpflPlan.mpflBiomechanicsCs?.includes('Napětí'));
  assert.ok(mpflPlan.mpflBiomechanicsCs?.includes('Malpozice tunelu'));

  const fulkersonPlan = res.recommendedProcedures.find(
    (p) => p.procedureId === 'tto_fulkerson'
  )!.surgicalPlan!;
  assert.ok(fulkersonPlan.ttoDirectionAndGoalCs?.includes('Směr korekce'));
  assert.ok(fulkersonPlan.ttoDirectionAndGoalCs?.includes('Biomechanický cíl'));

  const distPlan = res.recommendedProcedures.find(
    (p) => p.procedureId === 'tto_distalization'
  )!.surgicalPlan!;
  assert.ok(distPlan.ttoDirectionAndGoalCs?.includes('distální'));

  const report = generateOutpatientReport(complexPreset.patientCase, res);
  assert.ok(report.plainTextCs.includes('Posouzení kombinovaných deformit'));
  assert.ok(report.plainTextCs.includes('ošetřujícího operatéra'));
});

import { getEvidenceList } from '../evidence/evidenceDb';
import {
  filterEvidenceLibrary,
  getStudyTaxonomyTags,
} from '../evidence/studyLibraryFilter';
import { buildPdfFromJpegPages } from '../report/anonymizedPdfExporter';
import { buildStructuredClinicalReport } from '../report/structuredReportBuilder';

test('Výsledný 9sekční klinický report dodržuje přesné pořadí 1–9, barevné oddělení parametru vs. kontraindikace, nulovou % jistotu a sekce Proč?/Evidence', () => {
  const complexPreset = CLINICAL_PRESETS.find(
    (p) => p.id === 'recurrent_alacarte_dejour_c_d'
  )!;
  const c = cloneCase(complexPreset.patientCase);
  c.clinicalNote = 'Jan Novák, rodné číslo 010203/1234, kontrola 15.3.';
  // Add an open physis test case as well to check contraindicated procedure vs red parameter
  const pedsCase = cloneCase(c);
  pedsCase.anamnesis.age = 13;
  pedsCase.anamnesis.physealStatus = 'open';
  pedsCase.clinical.apprehensionTest = 'not_examined';

  const res = evaluateClinicalCase(pedsCase);
  const structured = buildStructuredClinicalReport(pedsCase, res);

  // 1. Přesné pořadí 9 sekcí
  assert.equal(structured.sections.length, 9);
  assert.deepEqual(
    structured.sections.map((s) => `${s.order}:${s.id}`),
    [
      '1:clinical_pathology_type',
      '2:dominant_instability_cause',
      '3:secondary_risk_factors',
      '4:key_measurements',
      '5:proposed_treatment',
      '6:considered_procedures',
      '7:alternative_procedures',
      '8:not_recommended_or_contraindicated',
      '9:missing_data',
    ]
  );

  // 2. Rozlišení červeného patologického parametru vs. červeného kontraindikovaného výkonu
  const redMeasurements = structured.sections[3].items.filter(
    (i) => i.semanticColor === 'red'
  );
  assert.ok(redMeasurements.length >= 2);
  for (const m of redMeasurements) {
    assert.equal(m.semanticKind, 'parameter');
    assert.ok(m.semanticLabelCs.includes('parametr'));
  }

  const contraItems = structured.sections[7].items.filter(
    (i) => i.semanticColor === 'red'
  );
  assert.ok(contraItems.length >= 2);
  for (const ci of contraItems) {
    assert.equal(ci.semanticKind, 'procedure_contraindicated');
    assert.equal(ci.semanticLabelCs, 'Kontraindikovaný výkon');
  }

  // 3. Šedá barva pro chybějící údaje (sekce 9)
  assert.ok(structured.sections[8].items.some((i) => i.semanticColor === 'gray'));

  // 4. Nikde nevytváří vlastní % jistotu doporučení
  const treatmentSection = structured.sections[4];
  for (const item of treatmentSection.items) {
    assert.ok(!/%/.test(item.titleCs));
    assert.ok(!/%/.test(item.valueOrStatusCs));
    assert.ok(!/%/.test(item.summaryCs));
  }
  assert.ok(structured.surgeonDisclaimerCs.includes('procentuální jistotu'));

  // 5. Každá položka má rozbalovací sekce Proč? a Evidence s klikatelným DOI/PubMed/PMC odkazem
  for (const sec of structured.sections) {
    for (const item of sec.items) {
      assert.ok(item.whyDetails.inputValuesCs.length > 0, `Chybí vstupní hodnoty u ${item.id}`);
      assert.ok(
        item.whyDetails.clinicalBiomechanicalRationaleCs.length > 10,
        `Chybí zdůvodnění u ${item.id}`
      );
      assert.ok(item.evidenceDetails.evidenceStrengthCs.length > 10);
      assert.ok(item.evidenceDetails.evidenceLimitationsCs.length > 10);
      assert.ok(item.evidenceDetails.citations.length > 0, `Chybí citace u ${item.id}`);
      for (const cit of item.evidenceDetails.citations) {
        assert.ok(cit.url.startsWith('https://'), `Neplatné URL u ${cit.id}`);
      }
    }
  }

  // TT-TG nebo trochlea položka zachovává i konfliktní interpretace studií
  const tttgItem = structured.sections[3].items.find((i) => i.id === 'meas-tttg')!;
  assert.ok(tttgItem.evidenceDetails.conflictingStudies.length > 0);
});

test('Knihovna studií filtruje podle tématu i typu výkonu a pokrývá všechny záznamy databáze', () => {
  const all = getEvidenceList();
  assert.ok(all.length >= 15);

  for (const entry of all) {
    const tags = getStudyTaxonomyTags(entry);
    assert.ok(tags.topics.length > 0, `Chybí téma u studie ${entry.id}`);
    assert.ok(tags.procedures.length > 0, `Chybí typ výkonu u studie ${entry.id}`);
  }

  const trochBio = filterEvidenceLibrary(all, {
    topicFilter: 'biomechanics_alignment',
    procedureFilter: 'trochleoplasty',
    sourceTypeFilter: 'all',
    searchQuery: '',
  });
  assert.ok(trochBio.some((e) => e.id === 'aljadaan_2025_trochleoplasty'));
  assert.ok(trochBio.some((e) => e.id === 'dejour_2025_mri_v3'));
  assert.ok(!trochBio.some((e) => e.id === 'nelitz_2013_pediatric'));

  const pedsMpfl = filterEvidenceLibrary(all, {
    topicFilter: 'pediatric',
    procedureFilter: 'mpfl_mqtfl',
    sourceTypeFilter: 'all',
    searchQuery: '',
  });
  assert.ok(pedsMpfl.some((e) => e.id === 'nelitz_2013_pediatric'));
  assert.ok(pedsMpfl.some((e) => e.id === 'doyle_2025_pediatric_mpfl'));
});

test('Anonymizovaný report a PDF builder odstraní osobní identifikátory a vytvoří validní %PDF-1.4 strukturu', () => {
  const c = cloneCase(DEFAULT_PATIENT_CASE);
  c.clinicalNote = 'Pacient Karel Dvořák, nar. 1999, tel. 777123456';
  const res = evaluateClinicalCase(c);

  const anonReport = generateOutpatientReport(c, res, 'Poznámka pro MUDr. Horáka', {
    anonymized: true,
  });
  assert.equal(anonReport.anonymized, true);
  assert.ok(!anonReport.plainTextCs.includes('Karel Dvořák'));
  assert.ok(!anonReport.plainTextCs.includes('777123456'));
  assert.ok(!anonReport.plainTextCs.includes('MUDr. Horáka'));
  assert.ok(anonReport.plainTextCs.includes('ANONYMIZOVANÝ'));
  assert.ok(!anonReport.structuredReport.patientContextLineCs.includes('Karel Dvořák'));
  assert.ok(anonReport.structuredReport.redactedFieldsNoticeCs?.includes('odstraněny'));

  // Ověření sestavení validního binárního PDF streamu (%PDF-1.4 ... %%EOF)
  const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdfBytes = buildPdfFromJpegPages([
    { jpegBytes: dummyJpeg, widthPx: 1240, heightPx: 1754 },
  ]);
  const pdfAscii = new TextDecoder('latin1').decode(pdfBytes);
  assert.ok(pdfAscii.startsWith('%PDF-1.4'));
  assert.ok(pdfAscii.includes('/Type /Page'));
  assert.ok(pdfAscii.includes('/Filter /DCTDecode'));
  assert.ok(pdfAscii.trimEnd().endsWith('%%EOF'));
});




