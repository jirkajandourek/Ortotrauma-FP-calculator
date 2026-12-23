import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateClinicalCase } from '../engine/clinicalEngine';
import {
  buildDecisionTreePlan,
  createCleanDecisionTreeCase,
} from '../engine/decisionTreeSteps';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';

test('Rozhodovací strom: čistý výchozí případ nefabuluje kostní měření a všechny citace existují', () => {
  const c = createCleanDecisionTreeCase();
  const decision = evaluateClinicalCase(c);
  const plan = buildDecisionTreePlan(c, decision);

  assert.equal(c.imaging.catonDeschampsIndex, null);
  assert.equal(c.imaging.ttTgMm, null);
  assert.equal(c.imaging.ttTgModality, null);
  assert.equal(c.clinical.apprehensionTest, 'not_examined');
  assert.equal(plan.requiresTargetedWorkup, false);

  for (const node of plan.nodes) {
    for (const ref of node.evidenceRefs) {
      assert.ok(
        EVIDENCE_DATABASE[ref.evidenceId],
        `Chybějící citace ${ref.evidenceId} v EVIDENCE_DATABASE`
      );
    }
  }
});

test('Rozhodovací strom: izolovaná bolest bez instability (PPS) přeskočí zralost i kostní operace', () => {
  const c = createCleanDecisionTreeCase();
  c.anamnesis.dislocationPattern = 'pain_without_instability';
  c.anamnesis.dominantSymptom = 'anterior_pain';
  c.clinical.apprehensionTest = 'negative';

  const decision = evaluateClinicalCase(c);
  const plan = buildDecisionTreePlan(c, decision);

  assert.ok(plan.earlyExitReasonCs);
  assert.deepEqual(plan.activePathIds, [
    'phenotype',
    'osteochondral_cartilage',
    'result',
  ]);
  assert.equal(decision.phenotype.phenotypeId, 'painful_patellar_syndrome');
  assert.equal(decision.recommendedProcedures.length, 0);
});

test('Rozhodovací strom: dislokovaný OCF přeruší elektivní kostní větve', () => {
  const c = createCleanDecisionTreeCase();
  c.anamnesis.dislocationPattern = 'first_time';
  c.clinical.apprehensionTest = 'positive';
  c.imaging.osteochondralFracture = 'displaced_fragment';
  c.imaging.ocfSizeMm = 14;

  const decision = evaluateClinicalCase(c);
  const plan = buildDecisionTreePlan(c, decision);

  assert.ok(plan.earlyExitReasonCs?.includes('OCF'));
  assert.deepEqual(plan.activePathIds, [
    'phenotype',
    'osteochondral_cartilage',
    'skeletal_maturity',
    'result',
  ]);
  assert.equal(decision.strategy, 'surgical_urgent_osteochondral');
});

test('Rozhodovací strom: 1. nekomplikovaná luxace aktivuje rizikový uzel 1. luxace a bez spouštěčů přeskočí targeted_workup', () => {
  const c = createCleanDecisionTreeCase();
  c.anamnesis.dislocationPattern = 'first_time';
  c.anamnesis.age = 24;
  c.anamnesis.physealStatus = 'closed';
  c.clinical.apprehensionTest = 'positive';
  c.clinical.jSign = 'absent';
  c.imaging.catonDeschampsIndex = 1.08;
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 13;

  const decision = evaluateClinicalCase(c);
  const plan = buildDecisionTreePlan(c, decision);

  assert.ok(plan.activePathIds.includes('first_time_profile'));
  assert.equal(plan.activePathIds.includes('targeted_workup'), false);
  assert.equal(decision.strategy, 'conservative_primary');
});

test('Rozhodovací strom: TT-TG CT 23 mm aktivuje cílené došetření TT-PCL, ale bez maltrackingu neindikuje TTO', () => {
  const c = createCleanDecisionTreeCase();
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.rehabCompleted = true;
  c.anamnesis.rehabStatus = 'completed_ineffective';
  c.clinical.apprehensionTest = 'positive';
  c.clinical.jSign = 'absent';
  c.clinical.passiveTiltCorrectability = 'correctable';
  c.imaging.trochlearDysplasia = 'none';
  c.imaging.catonDeschampsIndex = 1.06;
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 23;

  const decision = evaluateClinicalCase(c);
  const plan = buildDecisionTreePlan(c, decision);

  assert.equal(plan.targetedTriggers.highTtTgWorkup, true);
  assert.ok(plan.activePathIds.includes('targeted_workup'));
  const ttoEval = decision.procedureEvaluations.find(
    (p) => p.procedureId === 'tto_medialization'
  );
  assert.notEqual(ttoEval?.status, 'supported');
});

test('Rozhodovací strom: CDI 1,35 + výrazný J-sign + Dejour B s bumpem upozorní na riziko selhání izolované MPFLR', () => {
  const c = createCleanDecisionTreeCase();
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.rehabCompleted = true;
  c.anamnesis.rehabStatus = 'completed_ineffective';
  c.clinical.apprehensionTest = 'positive';
  c.clinical.jSign = 'marked';
  c.clinical.passiveTiltCorrectability = 'correctable';
  c.clinical.clinicalValgusStatus = 'negative';
  c.clinical.suspectedTorsionStatus = 'negative';
  c.imaging.trochlearDysplasia = 'dejour_B';
  c.imaging.trochlearBumpMm = 6;
  c.imaging.catonDeschampsIndex = 1.35;
  c.imaging.ttTgModality = 'ct';
  c.imaging.ttTgMm = 14;

  const decision = evaluateClinicalCase(c);
  const plan = buildDecisionTreePlan(c, decision);

  assert.equal(plan.activePathIds.includes('targeted_workup'), false);
  assert.equal(
    decision.riskStratification.prognosticStudyContext?.isolatedMpflNeedsThoroughCombinedReview,
    true
  );
});

test('Rozhodovací strom: revize po předchozí MPFLR automaticky zapíná revizní cílený uzel', () => {
  const c = createCleanDecisionTreeCase();
  c.anamnesis.dislocationPattern = 'recurrent';
  c.anamnesis.previousStabilizationSurgery = 'mpfl';
  c.clinical.apprehensionTest = 'positive';

  const decision = evaluateClinicalCase(c);
  const plan = buildDecisionTreePlan(c, decision);

  assert.equal(plan.targetedTriggers.revisionWorkup, true);
  assert.ok(plan.activePathIds.includes('targeted_workup'));
  assert.equal(decision.phenotype.phenotypeId, 'revision_instability');
});
