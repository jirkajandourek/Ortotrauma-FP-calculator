import { getParameterInputState } from '../data/measurementMethodologies';
import {
  DejourV3Grade,
  ImagingParameters,
  MeasurementInputState,
} from '../models/clinical';

export type DejourV3EvaluationGrade =
  | DejourV3Grade
  | 'incomplete'
  | 'unclassifiable'
  | 'out_of_range';

export interface DejourV3ComputedResult {
  computedGrade: DejourV3EvaluationGrade;
  labelCs: string;
  shortLabelCs: string;
  detailCs: string;
  hasAnyMetric: boolean;
  isDysplastic: boolean;
  isHighGrade: boolean;
  requiresMeasurementCheck: boolean;
  parameterStates: {
    sa: MeasurementInputState;
    lti: MeasurementInputState;
    bump: MeasurementInputState;
  };
}

export function formatDejourV3GradeCs(grade: DejourV3Grade): string {
  switch (grade) {
    case 'grade_0':
      return 'Dejour 3.0 typ 0 (bez dysplazie)';
    case 'grade_1':
      return 'Dejour 3.0 typ 1 (nízký stupeň)';
    case 'grade_2':
      return 'Dejour 3.0 typ 2 (střední stupeň)';
    case 'grade_3':
      return 'Dejour 3.0 typ 3 (vysoký stupeň s bumpem)';
    default:
      return 'Nezadáno';
  }
}

/**
 * Automatická kvantitativní MRI klasifikace Dejour 3.0 dle Dejour et al. (KSSTA 2025, DOI: 10.1002/ksa.12539).
 * Striktně rozlišuje:
 * - anatomicky neměřitelný parametr (anatomically_unmeasurable)
 * - nezadanou hodnotu (missing)
 * - hodnotu mimo validní rozsah (out_of_range)
 * - neklasifikovatelnou kombinaci (unclassifiable -> vyžaduje kontrolu měření)
 *
 * Pravidla dle primární studie (DOI: 10.1002/ksa.12539):
 * - Typ 0: SA < 157° AND LTI ≥ 14° (při bumpu < 5 mm nebo bez bumpu ≥ 5 mm)
 * - Typ 1: (SA ≥ 157° OR LTI < 14°) při měřitelných hodnotách AND bump < 5 mm
 * - Typ 2: SA nebo LTI anatomicky neměřitelné AND bump < 5 mm
 * - Typ 3: Abnormální (SA ≥ 157° / LTI < 14°) nebo anatomicky neměřitelný SA či LTI AND bump ≥ 5 mm
 *
 * Nikdy nepoužívá klasické hranice SA 145° ani LTI 11° jako náhradu za metodiku Dejour 3.0
 * a nepřevádí kvalitativní typy A–D na 0–3.
 */
export function computeAutoDejourV3(imaging: ImagingParameters): DejourV3ComputedResult {
  const sa = imaging.sulcusAngleDeg ?? null;
  const saUnmeas = Boolean(imaging.sulcusAngleUnmeasurable);
  const lti = imaging.lateralTrochlearInclinationDeg ?? null;
  const ltiUnmeas = Boolean(imaging.ltiUnmeasurable);
  const bump = imaging.trochlearBumpMm ?? null;

  const saCheck = getParameterInputState(sa, saUnmeas, 'sa');
  const ltiCheck = getParameterInputState(lti, ltiUnmeas, 'lti');
  const bumpCheck = getParameterInputState(bump, false, 'central_bump');

  const parameterStates = {
    sa: saCheck.state,
    lti: ltiCheck.state,
    bump: bumpCheck.state,
  };

  const hasAnyMetric =
    saCheck.state !== 'missing' ||
    ltiCheck.state !== 'missing' ||
    bumpCheck.state !== 'missing';

  if (!hasAnyMetric) {
    return {
      computedGrade: 'incomplete',
      labelCs: 'Nezadána MRI měření (SA, LTI, bump)',
      shortLabelCs: 'Nezadáno',
      detailCs: 'Pro automatickou MRI klasifikaci Dejour 3.0 zadejte SA, LTI a centrální bump.',
      hasAnyMetric: false,
      isDysplastic: false,
      isHighGrade: false,
      requiresMeasurementCheck: false,
      parameterStates,
    };
  }

  // 1. Explicit out-of-range handling — never treat invalid numbers as normal or dysplastic
  const outOfRangeReasons = [saCheck.reasonCs, ltiCheck.reasonCs, bumpCheck.reasonCs].filter(
    (r): r is string => Boolean(r)
  );
  if (outOfRangeReasons.length > 0) {
    return {
      computedGrade: 'out_of_range',
      labelCs: 'Hodnota mimo validní rozsah – nutná kontrola měření',
      shortLabelCs: 'Mimo rozsah',
      detailCs: `${outOfRangeReasons.join(' ')} Zkontrolujte jednotky a MPR rovinu měření.`,
      hasAnyMetric: true,
      isDysplastic: false,
      isHighGrade: false,
      requiresMeasurementCheck: true,
      parameterStates,
    };
  }

  const saNormal = saCheck.state === 'valid' && sa! < 157;
  const ltiNormal = ltiCheck.state === 'valid' && lti! >= 14;
  const saAbnormal = saCheck.state === 'valid' && sa! >= 157;
  const ltiAbnormal = ltiCheck.state === 'valid' && lti! < 14;
  const saUnmeasurable = saCheck.state === 'anatomically_unmeasurable';
  const ltiUnmeasurable = ltiCheck.state === 'anatomically_unmeasurable';

  const hasUnmeasurable = saUnmeasurable || ltiUnmeasurable;
  const hasAbnormalOrUnmeasurable =
    saAbnormal || ltiAbnormal || saUnmeasurable || ltiUnmeasurable;

  const bumpLow = bumpCheck.state === 'valid' && bump! < 5;
  const bumpHigh = bumpCheck.state === 'valid' && bump! >= 5;

  // 2. Typ 0 vs. Unclassifiable contradiction when both SA and LTI are measurable and normal
  if (saNormal && ltiNormal) {
    if (bumpHigh) {
      return {
        computedGrade: 'unclassifiable',
        labelCs: 'Neklasifikovatelná kombinace (nutná kontrola měření)',
        shortLabelCs: 'Neklasifikovatelné',
        detailCs: `Kombinace SA ${sa}° (< 157°) a LTI ${lti}° (≥ 14°) při centrálním bumpu ${bump} mm (≥ 5 mm) nesplňuje definici Typu 0 ani Typu 3 dle Dejour 3.0. Zkontrolujte MPR rovinu (první kraniokaudální řez s chrupavkou) a opakujte měření.`,
        hasAnyMetric: true,
        isDysplastic: false,
        isHighGrade: false,
        requiresMeasurementCheck: true,
        parameterStates,
      };
    }

    return {
      computedGrade: 'grade_0',
      labelCs: 'Dejour 3.0 typ 0 (normální trochlea)',
      shortLabelCs: 'Dejour 3.0: Typ 0',
      detailCs:
        bumpCheck.state === 'valid'
          ? `Splněna kritéria typu 0 dle Dejour 3.0 (SA ${sa}° < 157°, LTI ${lti}° ≥ 14°, bump ${bump} mm < 5 mm).`
          : `Splněna podmínka typu 0 (SA ${sa}° < 157° a LTI ${lti}° ≥ 14°); centrální bump nebyl zadán.`,
      hasAnyMetric: true,
      isDysplastic: false,
      isHighGrade: false,
      requiresMeasurementCheck: false,
      parameterStates,
    };
  }

  // 3. Typ 3: Abnormální nebo anatomicky neměřitelný SA či LTI AND bump ≥ 5 mm
  if (
    saCheck.state !== 'missing' &&
    ltiCheck.state !== 'missing' &&
    hasAbnormalOrUnmeasurable &&
    bumpHigh
  ) {
    return {
      computedGrade: 'grade_3',
      labelCs: 'Dejour 3.0 typ 3 (těžká dysplazie s bumpem ≥ 5 mm)',
      shortLabelCs: 'Dejour 3.0: Typ 3',
      detailCs: `Splněna kritéria typu 3 dle Dejour 3.0 (centrální bump ${bump} mm ≥ 5 mm při ${
        hasUnmeasurable ? 'anatomicky neměřitelném' : 'abnormálním'
      } SA či LTI).`,
      hasAnyMetric: true,
      isDysplastic: true,
      isHighGrade: true,
      requiresMeasurementCheck: false,
      parameterStates,
    };
  }

  // 4. Typ 2: SA nebo LTI anatomicky neměřitelné AND bump < 5 mm
  if (
    saCheck.state !== 'missing' &&
    ltiCheck.state !== 'missing' &&
    hasUnmeasurable &&
    bumpLow
  ) {
    return {
      computedGrade: 'grade_2',
      labelCs: 'Dejour 3.0 typ 2 (střední dysplazie – neměřitelný SA/LTI, bump < 5 mm)',
      shortLabelCs: 'Dejour 3.0: Typ 2',
      detailCs: `Splněna kritéria typu 2 dle Dejour 3.0 (${
        saUnmeasurable && ltiUnmeasurable
          ? 'SA i LTI anatomicky neměřitelné'
          : saUnmeasurable
          ? 'SA anatomicky neměřitelný'
          : 'LTI anatomicky neměřitelná'
      } při centrálním bumpu ${bump} mm < 5 mm).`,
      hasAnyMetric: true,
      isDysplastic: true,
      isHighGrade: false,
      requiresMeasurementCheck: false,
      parameterStates,
    };
  }

  // 5. Typ 1: (SA ≥ 157° OR LTI < 14°) při měřitelných hodnotách AND bump < 5 mm
  if (
    saCheck.state === 'valid' &&
    ltiCheck.state === 'valid' &&
    (saAbnormal || ltiAbnormal) &&
    bumpLow
  ) {
    const reasons: string[] = [];
    if (saAbnormal) reasons.push(`SA ${sa}° ≥ 157°`);
    if (ltiAbnormal) reasons.push(`LTI ${lti}° < 14°`);

    return {
      computedGrade: 'grade_1',
      labelCs: 'Dejour 3.0 typ 1 (nízký stupeň – bez bumpu ≥ 5 mm)',
      shortLabelCs: 'Dejour 3.0: Typ 1',
      detailCs: `Splněna kritéria typu 1 dle Dejour 3.0 (${reasons.join(', ')}, oba parametry měřitelné, centrální bump ${bump} mm < 5 mm).`,
      hasAnyMetric: true,
      isDysplastic: true,
      isHighGrade: false,
      requiresMeasurementCheck: false,
      parameterStates,
    };
  }

  // 6. Missing parameter(s) -> incomplete (never treat missing as unmeasurable or normal)
  const missingLabels: string[] = [];
  if (saCheck.state === 'missing') missingLabels.push('SA');
  if (ltiCheck.state === 'missing') missingLabels.push('LTI');
  if (bumpCheck.state === 'missing') missingLabels.push('centrální bump');

  if (missingLabels.length > 0) {
    return {
      computedGrade: 'incomplete',
      labelCs: `Neúplná měření pro Dejour 3.0 (chybí: ${missingLabels.join(', ')})`,
      shortLabelCs: `Doplnit: ${missingLabels.join(', ')}`,
      detailCs: `Nezadané parametry (${missingLabels.join(', ')}) nelze vyhodnotit jako normální ani jako anatomicky neměřitelné. Zadejte hodnoty nebo označte parametr jako anatomicky neměřitelný.`,
      hasAnyMetric: true,
      isDysplastic: hasAbnormalOrUnmeasurable || bumpHigh,
      isHighGrade: bumpHigh,
      requiresMeasurementCheck: false,
      parameterStates,
    };
  }

  // Defensive fallback if any complete combination still didn't match Typ 0..3
  return {
    computedGrade: 'unclassifiable',
    labelCs: 'Neklasifikovatelná kombinace (nutná kontrola měření)',
    shortLabelCs: 'Neklasifikovatelné',
    detailCs:
      'Zadaná kombinace SA, LTI a centrálního bumpu nesplňuje definici žádného typu Dejour 3.0 – zkontrolujte správnost měření.',
    hasAnyMetric: true,
    isDysplastic: false,
    isHighGrade: false,
    requiresMeasurementCheck: true,
    parameterStates,
  };
}
