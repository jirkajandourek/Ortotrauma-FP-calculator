import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PATIENT_CASE } from '../data/presets';
import { evaluateClinicalCase } from '../engine/clinicalEngine';
import { evaluateConditionalDiagnostics } from '../engine/conditionalDiagnostics';
import { computeAutoDejourV3 } from '../engine/dejourV3';
import { PatientCase } from '../models/clinical';

function buildAuditCase(overrides: {
  anamnesis?: Partial<PatientCase['anamnesis']>;
  clinical?: Partial<PatientCase['clinical']>;
  imaging?: Partial<PatientCase['imaging']>;
} = {}): PatientCase {
  const base = structuredClone(DEFAULT_PATIENT_CASE);
  return {
    ...base,
    anamnesis: {
      ...base.anamnesis,
      age: 23,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      priorDislocationsCount: '2_3',
      rehabStatus: 'completed_ineffective',
      ...overrides.anamnesis,
    },
    clinical: {
      ...base.clinical,
      apprehensionTest: 'positive',
      jSign: 'absent',
      passiveTiltCorrectability: 'correctable',
      patellarGlide: 'normal',
      hyperlaxityStatus: 'negative',
      clinicalValgusStatus: 'negative',
      suspectedTorsionStatus: 'negative',
      romStatus: 'full',
      effusion: 'none',
      ...overrides.clinical,
    },
    imaging: {
      ...base.imaging,
      catonDeschampsIndex: 1.06,
      speRatio: null,
      ttTgModality: 'ct',
      ttTgMm: 14,
      ttPclMm: 20,
      trochlearGrooveMedialization: 'absent',
      tibiofemoralRotationDeg: 4,
      trochlearDysplasia: 'none',
      sulcusAngleDeg: 140,
      lateralTrochlearInclinationDeg: 19,
      trochlearBumpMm: 2,
      osteochondralFracture: 'none',
      mpflStatus: 'attenuated_chronic',
      chondralLesionStatus: 'absent',
      pfOsteoarthritisStatus: 'absent',
      cartilageStatus: 'normal',
      mechanicalValgusDeg: null,
      femoralAnteversionDeg: null,
      externalTibialTorsionDeg: null,
      ...overrides.imaging,
    },
  };
}

test('Auditní případ 1: TT–TG 23 mm na CT, jinak normální anatomie a minimální maltracking -> TTO nesmí být automaticky indikována', () => {
  // Očekávaný výsledek:
  // - MPFL rekonstrukce zůstává primární stabilizací.
  // - Medializační TTO (tto_elmslie_trillat) NESMÍ mít status 'supported' ani sílu 'adjunctive'/'primary';
  //   zůstává pouze 'conditional' (Podmíněně zvažovat) s odkazem na přehled PMC10722933 (Guevel 2023).
  const c = buildAuditCase({
    clinical: {
      jSign: 'mild', // minimální klinický maltracking
    },
    imaging: {
      ttTgModality: 'ct',
      ttTgMm: 23,
      ttPclMm: 26, // pravá lateralizace TT, ale jinak normální anatomie
      trochlearGrooveMedialization: 'absent',
      tibiofemoralRotationDeg: 4,
      catonDeschampsIndex: 1.06,
      trochlearDysplasia: 'none',
      trochlearBumpMm: 2,
      sulcusAngleDeg: 140,
      lateralTrochlearInclinationDeg: 19,
    },
  });

  const decision = evaluateClinicalCase(c);
  const ttoEval = decision.procedureEvaluations.find(
    (p) => p.procedureId === 'tto_elmslie_trillat'
  )!;
  const ttoRec = decision.recommendedProcedures.find(
    (p) => p.procedureId === 'tto_elmslie_trillat'
  );
  const mpflRec = decision.recommendedProcedures.find(
    (p) => p.procedureId === 'mpfl_reconstruction'
  )!;

  assert.equal(mpflRec.strength, 'primary');
  assert.notEqual(ttoEval.status, 'supported');
  assert.equal(ttoEval.status, 'conditional');
  assert.ok(ttoRec && ttoRec.strength === 'conditional');
  assert.ok(decision.referencedEvidenceIds.includes('guevel_2023_tto_mpfl'));
  assert.match(ttoEval.rationaleCs, /PMC10722933/i);
});

test('Auditní případ 2: CDI 1,35 a pozitivní J-sign -> varování na riziko selhání izolované MPFLR, posouzení distalizace a doplnění SPE', () => {
  // Očekávaný výsledek:
  // - clinicalAlertsCs upozorňuje na zvýšené riziko selhání izolované MPFLR (CDI > 1,3 dle Dandu 2025 OR 2,72; J-sign OR 3,04 dle PMID 33954219).
  // - tto_distalization je aktivně posouzena ('conditional' u mírného / 'supported' u výrazného J-signu).
  // - diagnosticWorkupGapsCs i podmíněný panel SPE doporučují doplnit sagitální MRI engagement (SPE).
  for (const jSign of ['mild', 'marked'] as const) {
    const c = buildAuditCase({
      clinical: { jSign },
      imaging: {
        catonDeschampsIndex: 1.35,
        speRatio: null,
      },
    });

    const decision = evaluateClinicalCase(c);
    const condPlan = evaluateConditionalDiagnostics(c, true);
    const distEval = decision.procedureEvaluations.find(
      (p) => p.procedureId === 'tto_distalization'
    )!;

    assert.ok(
      decision.clinicalAlertsCs.some(
        (a) => /selhání izolované rekonstrukce MPFL/i.test(a) && /1[.,]35/.test(a) && /J-sign/i.test(a)
      ),
      `Chybí varování selhání izolované MPFLR pro jSign=${jSign}`
    );
    assert.ok(
      decision.diagnosticWorkupGapsCs.some((g) => /SPE|engagement/i.test(g)),
      `Chybí doporučení doplnit SPE v diagnosticWorkupGapsCs pro jSign=${jSign}`
    );
    assert.equal(condPlan.speEngagement.visible, true);
    assert.equal(distEval.status, jSign === 'marked' ? 'supported' : 'conditional');
    assert.equal(distEval.isBonyCorrection, true);
    assert.equal(distEval.bonyCorrectionEvidenceBasis, 'observational_studies');
  }
});

test('Auditní případ 3: Dejour B nebo D s prominujícím bumpem -> varování na vyšší riziko selhání izolované MPFLR a podmíněné zvážení trochleoplastiky', () => {
  // Očekávaný výsledek:
  // - U Dejour B i Dejour D s prominujícím bumpem (≥ 5 mm) upozorní na vyšší riziko selhání izolované MPFLR (Dandu 2025: OR 3,28).
  // - Bez výrazného J-signu (nebo před potvrzením kompletní triády) je trochleoplastika zařazena podmíněně ('conditional').
  for (const dysplasia of ['dejour_B', 'dejour_D'] as const) {
    const c = buildAuditCase({
      clinical: { jSign: 'mild' },
      imaging: {
        trochlearDysplasia: dysplasia,
        trochlearBumpMm: 6.5,
        sulcusAngleDeg: 162,
        lateralTrochlearInclinationDeg: 11,
      },
    });

    const decision = evaluateClinicalCase(c);
    const trochEval = decision.procedureEvaluations.find(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )!;
    const trochRec = decision.recommendedProcedures.find(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )!;

    assert.ok(
      decision.clinicalAlertsCs.some(
        (a) => /selhání izolované rekonstrukce MPFL/i.test(a) && /Dejour B\/D.*3,28/i.test(a)
      ),
      `Chybí varování Dandu 2025 (OR 3,28) pro ${dysplasia}`
    );
    assert.equal(trochEval.status, 'conditional');
    assert.equal(trochRec.strength, 'conditional');
    assert.equal(trochEval.bonyCorrectionEvidenceBasis, 'comparative_studies');
  }
});

test('Auditní případ 4: Patologický SA nebo LTI bez významného bumpu -> nevytváří automatickou indikaci trochleoplastiky', () => {
  // Očekávaný výsledek:
  // - Patologické SA ≥ 157° a/nebo LTI < 14° při nízkém centrálním bumpu (< 5 mm) odpovídají Dejour 3.0 typu 1.
  // - Trochleoplastika NESMÍ být automaticky indikována ('contraindicated', nikoli 'supported' a není v recommendedProcedures).
  const cases = [
    buildAuditCase({
      clinical: { jSign: 'marked' },
      imaging: {
        sulcusAngleDeg: 162,
        lateralTrochlearInclinationDeg: 16,
        trochlearBumpMm: 2.5,
      },
    }),
    buildAuditCase({
      clinical: { jSign: 'marked' },
      imaging: {
        sulcusAngleDeg: 152,
        lateralTrochlearInclinationDeg: 10,
        trochlearBumpMm: 3,
      },
    }),
  ];

  for (const c of cases) {
    const decision = evaluateClinicalCase(c);
    const trochEval = decision.procedureEvaluations.find(
      (p) => p.procedureId === 'trochleoplasty_bereiter_dejour'
    )!;
    assert.equal(computeAutoDejourV3(c.imaging).computedGrade, 'grade_1');
    assert.equal(trochEval.status, 'contraindicated');
    assert.ok(
      !decision.recommendedProcedures.some((p) => p.procedureId === 'trochleoplasty_bereiter_dejour')
    );
  }
});

test('Auditní případ 5: Normální CDI a patologický SPE -> identifikuje nedostatečný engagement, ale neindikuje automaticky distalizaci', () => {
  // Očekávaný výsledek:
  // - Anatomický faktor SPE má status 'pathologic' a výslovně identifikuje nedostatečný engagement při normálním CDI.
  // - Distalizační osteotomie TT NESMÍ být automaticky indikována ('not_supported' bez výrazného J-signu; maximálně 'conditional' při výrazném J-signu).
  // - Citována studie Pintore et al. 2026.
  const cNoMarkedJ = buildAuditCase({
    clinical: { jSign: 'absent' },
    imaging: {
      catonDeschampsIndex: 1.08,
      speRatio: 0.34,
    },
  });

  const decision = evaluateClinicalCase(cNoMarkedJ);
  const speFactor = decision.anatomicalFactors.find((f) => f.id === 'spe')!;
  const distEval = decision.procedureEvaluations.find(
    (p) => p.procedureId === 'tto_distalization'
  )!;

  assert.equal(speFactor.status, 'pathologic');
  assert.match(speFactor.driverSummaryCs, /Normální CDI nevylučuje abnormální SPE/i);
  assert.ok(decision.clinicalAlertsCs.some((a) => /odchylka engagementu/i.test(a)));
  assert.equal(distEval.status, 'not_supported');
  assert.ok(!decision.recommendedProcedures.some((p) => p.procedureId === 'tto_distalization'));
  assert.ok(decision.referencedEvidenceIds.includes('pintore_2026_spe_distalization'));

  const cMarkedJ = buildAuditCase({
    clinical: { jSign: 'marked' },
    imaging: {
      catonDeschampsIndex: 1.08,
      speRatio: 0.34,
    },
  });
  const decisionMarkedJ = evaluateClinicalCase(cMarkedJ);
  const distEvalMarkedJ = decisionMarkedJ.procedureEvaluations.find(
    (p) => p.procedureId === 'tto_distalization'
  )!;
  assert.notEqual(distEvalMarkedJ.status, 'supported');
  assert.equal(distEvalMarkedJ.status, 'conditional');
});

test('Auditní případ 6: První luxace s osteochondrální lézí v kontaktní zóně ≥ 1 cm² -> zohledňuje doporučení ESSKA k reparačnímu výkonu', () => {
  // Očekávaný výsledek (pokryty obě klinické varianty zadání):
  // 6A) Dislokovaný OCF fragment (≥ 10 mm / ≥ 1 cm²) v kontaktní zóně -> urgentní/časná refixace (ocf_fixation 'supported' / 'primary') dle ESSKA 2024 Part 2.
  const displacedCase = buildAuditCase({
    anamnesis: {
      dislocationPattern: 'first_time',
      priorDislocationsCount: '1',
      rehabStatus: 'not_done',
    },
    imaging: {
      osteochondralFracture: 'displaced_fragment',
      ocfSizeMm: 12,
      ocfLocation: 'patella_medial',
      chondralLesionStatus: 'present',
      chondralSeverity: 'icrs_4',
      chondralSizeCm2: 1.2,
      chondralLocation: 'patella_medial_odd',
    },
  });

  const displacedDecision = evaluateClinicalCase(displacedCase);
  assert.equal(displacedDecision.strategy, 'surgical_urgent_osteochondral');
  assert.equal(
    displacedDecision.procedureEvaluations.find((p) => p.procedureId === 'ocf_fixation')!.status,
    'supported'
  );
  assert.match(
    displacedDecision.therapeuticPlan.osteochondralAssessment.rationaleCs,
    /ESSKA 2024 Part 2.*≥ 1 cm².*kontaktní zóně/i
  );

  // 6B) Nedislokovaný plnotloušťkový defekt v kontaktní zóně ≥ 1 cm² po první luxaci -> navržena a zdůvodněna biologická/reparační obnova chrupavky dle ESSKA 2024 Part 2.
  const inSituContactCase = buildAuditCase({
    anamnesis: {
      dislocationPattern: 'first_time',
      priorDislocationsCount: '1',
      rehabStatus: 'not_done',
    },
    imaging: {
      osteochondralFracture: 'none',
      chondralLesionStatus: 'present',
      chondralSeverity: 'icrs_4',
      chondralSizeCm2: 1.2,
      chondralLocation: 'patella_lateral',
    },
  });

  const inSituDecision = evaluateClinicalCase(inSituContactCase);
  const cartEval = inSituDecision.procedureEvaluations.find(
    (p) => p.procedureId === 'cartilage_restoration'
  )!;
  const cartRec = inSituDecision.recommendedProcedures.find(
    (p) => p.procedureId === 'cartilage_restoration'
  )!;
  assert.equal(cartEval.status, 'conditional');
  assert.match(cartEval.rationaleCs, /ESSKA 2024 Part 2/i);
  assert.match(cartEval.rationaleCs, /kontaktní zóně/i);
  assert.ok(cartRec && cartRec.strength === 'conditional');
  assert.match(
    inSituDecision.therapeuticPlan.osteochondralAssessment.isolatedTreatmentNeedCs,
    /≥ 1 cm² v kontaktní zóně/i
  );
});

test('Auditní případ 7: Antetorze femuru > 25° nebo zevní torze tibie > 30° -> posoudí klinickou relevanci, metodiku a kombinované deformity bez automatické derotační osteotomie', () => {
  // Očekávaný výsledek:
  // 7A) Antetorze femuru 28° (> 25°) bez uvedené metodiky či bez jasné klinické korelace:
  //     - derotation_dfo je pouze 'conditional' (NIKDY 'supported' ani 'adjunctive').
  //     - diagnosticWorkupGapsCs upozorní na nutnost uvést CT metodiku (Waidelich vs. Murphy/Hernandez).
  //     - combinedDeformityAssessment vyhodnotí souběžné deformity (interakci derotace femuru s TT–TG).
  const femoralCase = buildAuditCase({
    clinical: {
      suspectedTorsionStatus: 'positive',
      jSign: 'mild',
    },
    imaging: {
      femoralAnteversionDeg: 28,
      torsionMeasurementMethod: 'not_specified',
      ttTgModality: 'ct',
      ttTgMm: 21,
      ttPclMm: 19,
    },
  });

  const femoralDecision = evaluateClinicalCase(femoralCase);
  const dfoEval = femoralDecision.procedureEvaluations.find(
    (p) => p.procedureId === 'derotation_dfo'
  )!;
  const dfoRec = femoralDecision.recommendedProcedures.find(
    (p) => p.procedureId === 'derotation_dfo'
  )!;

  assert.notEqual(dfoEval.status, 'supported');
  assert.equal(dfoEval.status, 'conditional');
  assert.equal(dfoRec.strength, 'conditional');
  assert.ok(
    femoralDecision.diagnosticWorkupGapsCs.some((g) => /metodiku CT měření|Waidelich/i.test(g))
  );
  assert.equal(femoralDecision.combinedDeformityAssessment.hasCombinedDeformities, true);
  assert.ok(
    femoralDecision.combinedDeformityAssessment.interactions.some(
      (i) => i.id === 'INT_DDFO_TT_TG'
    )
  );

  // 7B) Zevní torze tibie 34° (> 30°, v šedé zóně < 40°):
  //     - derotation_tibial je pouze 'conditional' (NIKDY automaticky 'supported' ani 'adjunctive').
  const tibialCase = buildAuditCase({
    clinical: {
      suspectedTorsionStatus: 'positive',
      jSign: 'mild',
    },
    imaging: {
      externalTibialTorsionDeg: 34,
      torsionMeasurementMethod: 'murphy',
      ttTgModality: 'ct',
      ttTgMm: 21,
      ttPclMm: 25,
    },
  });

  const tibialDecision = evaluateClinicalCase(tibialCase);
  const tibEval = tibialDecision.procedureEvaluations.find(
    (p) => p.procedureId === 'derotation_tibial'
  )!;
  const tibRec = tibialDecision.recommendedProcedures.find(
    (p) => p.procedureId === 'derotation_tibial'
  )!;

  assert.notEqual(tibEval.status, 'supported');
  assert.equal(tibEval.status, 'conditional');
  assert.equal(tibRec.strength, 'conditional');
  assert.match(tibEval.rationaleCs, /metodiky měření/i);
});
