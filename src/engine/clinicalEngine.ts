import { validateImagingMeasurements } from '../data/measurementMethodologies';
import {
  AnatomicalFactorStatus,
  ClinicalDecisionResult,
  ClinicalTestTriState,
  ConservativeProtocol,
  DejourV3Grade,
  PassiveTiltCorrectability,
  PatientCase,
  PopulationCohortOutcome,
  RomStatus,
  RuleTraceItem,
  RehabStatus,
  TreatmentStrategy,
} from '../models/clinical';
import { assessCombinedDeformities } from '../procedures/combinedDeformityAssessor';
import { evaluateAllSurgicalProcedures } from '../procedures/procedureEvaluationMatrix';
import { selectSurgicalProcedures } from '../procedures/procedureSelector';
import { evaluateDecisionRules, RULES_DATABASE_VERSION } from '../rules/decisionRulesDb';
import { evaluateConditionalDiagnostics } from './conditionalDiagnostics';
import { computeAutoDejourV3, formatDejourV3GradeCs } from './dejourV3';
import {
  classifyClinicalPhenotype,
  evaluateRiskStratificationFirstStage,
  evaluateUrgentTriage,
} from './firstStageAssessment';
import {
  buildTherapeuticAlgorithmPlan,
  resolvePatientPreference,
} from './therapeuticAlgorithm';

export function resolveRehabStatus(anamnesis: PatientCase['anamnesis']): RehabStatus {
  if (anamnesis.rehabStatus === 'completed_effective') return 'completed_effective';
  if (anamnesis.rehabStatus === 'in_progress') return 'in_progress';
  if (anamnesis.rehabCompleted) return 'completed_ineffective';
  return anamnesis.rehabStatus ?? 'not_done';
}

export function resolveContralateralPositive(anamnesis: PatientCase['anamnesis']): boolean {
  if (anamnesis.contralateralStatus === 'unknown') return false;
  return anamnesis.contralateralInstability || anamnesis.contralateralStatus === 'yes';
}

export function resolvePassiveTiltStatus(
  clinical: PatientCase['clinical']
): PassiveTiltCorrectability {
  if (clinical.passiveTiltCorrectability) return clinical.passiveTiltCorrectability;
  return clinical.lateralRetinaculumTightness ? 'not_correctable' : 'correctable';
}

export function resolveHyperlaxityStatus(
  clinical: PatientCase['clinical']
): ClinicalTestTriState {
  if (clinical.hyperlaxityStatus) return clinical.hyperlaxityStatus;
  return clinical.hyperlaxityBeighton ? 'positive' : 'negative';
}

export function resolveValgusStatus(clinical: PatientCase['clinical']): ClinicalTestTriState {
  if (clinical.clinicalValgusStatus) return clinical.clinicalValgusStatus;
  return clinical.suspectedValgus ? 'positive' : 'negative';
}

export function resolveTorsionStatus(clinical: PatientCase['clinical']): ClinicalTestTriState {
  if (clinical.suspectedTorsionStatus) return clinical.suspectedTorsionStatus;
  return clinical.suspectedTorsion ? 'positive' : 'negative';
}

export function resolveRomStatus(clinical: PatientCase['clinical']): RomStatus {
  return clinical.romStatus ?? 'full';
}

function getEffectiveDejourV3Grade(imaging: PatientCase['imaging']): DejourV3Grade | null {
  if (imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none') {
    return imaging.dejourV3Direct;
  }
  const auto = computeAutoDejourV3(imaging);
  if (
    auto.computedGrade === 'grade_0' ||
    auto.computedGrade === 'grade_1' ||
    auto.computedGrade === 'grade_2' ||
    auto.computedGrade === 'grade_3'
  ) {
    return auto.computedGrade;
  }
  return null;
}

function evaluateAnatomicalFactors(patientCase: PatientCase): AnatomicalFactorStatus[] {
  const { anamnesis, clinical, imaging } = patientCase;
  const factors: AnatomicalFactorStatus[] = [];

  // 1. Skeletal maturity
  factors.push({
    id: 'physis',
    labelCs: 'Skeletální zralost (fýzy)',
    measuredValueCs:
      anamnesis.physealStatus === 'open'
        ? `Otevřené (${anamnesis.age} let)`
        : anamnesis.physealStatus === 'closing'
        ? `Uzavírající se (${anamnesis.age} let)`
        : anamnesis.physealStatus === 'unknown'
        ? `Neznámé (${anamnesis.age} let)`
        : `Uzavřené (${anamnesis.age} let)`,
    referenceRangeCs: 'Rozhoduje o kostních výkonech',
    status:
      anamnesis.physealStatus === 'open' || anamnesis.physealStatus === 'unknown'
        ? 'borderline'
        : 'normal',
    driverSummaryCs:
      anamnesis.physealStatus === 'open'
        ? 'Otevřené růstové ploténky kontraindikují TTO a trochleoplastiku; nutné fyze šetřící techniky.'
        : anamnesis.physealStatus === 'unknown'
        ? 'Stav růstových plotének je neznámý – před případným kostním výkonem je nutné jejich ověření na RTG/MRI.'
        : 'Růstové ploténky umožňují v případě indikace i kostní korekční osteotomie.',
  });

  // 2. Trochlear dysplasia (Dejour A-D and/or Dejour 3.0 without cross-conversion)
  const tdMap: Record<string, string> = {
    none: 'Dejour A–D: bez dysplazie / nezadáno',
    dejour_A: 'Dejour A',
    dejour_B: 'Dejour B',
    dejour_C: 'Dejour C',
    dejour_D: 'Dejour D',
  };
  const validation = validateImagingMeasurements(imaging);
  const sulcus = validation.saState === 'valid' ? imaging.sulcusAngleDeg ?? null : null;
  const lti =
    validation.ltiState === 'valid' ? imaging.lateralTrochlearInclinationDeg ?? null : null;
  const bump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const autoV3 = computeAutoDejourV3(imaging);
  const directV3 =
    imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none' ? imaging.dejourV3Direct : null;
  const effectiveV3 = getEffectiveDejourV3Grade(imaging);

  const quantParts = [
    imaging.sulcusAngleUnmeasurable
      ? 'SA neměřitelný'
      : imaging.sulcusAngleDeg !== undefined && imaging.sulcusAngleDeg !== null
      ? `SA ${imaging.sulcusAngleDeg}°${
          validation.saState === 'out_of_range' ? ' (mimo rozsah)' : ''
        }`
      : null,
    imaging.ltiUnmeasurable
      ? 'LTI neměřitelná'
      : imaging.lateralTrochlearInclinationDeg !== undefined &&
        imaging.lateralTrochlearInclinationDeg !== null
      ? `LTI ${imaging.lateralTrochlearInclinationDeg}°${
          validation.ltiState === 'out_of_range' ? ' (mimo rozsah)' : ''
        }`
      : null,
    imaging.trochlearBumpMm !== undefined && imaging.trochlearBumpMm !== null
      ? `bump ${imaging.trochlearBumpMm} mm${
          validation.bumpState === 'out_of_range' ? ' (mimo rozsah)' : ''
        }`
      : null,
  ].filter(Boolean);

  const isQuantPathologic =
    (bump !== null && bump >= 5) ||
    Boolean(imaging.sulcusAngleUnmeasurable) ||
    Boolean(imaging.ltiUnmeasurable) ||
    (sulcus !== null && sulcus >= 157) ||
    (lti !== null && lti < 14);

  const hasTrochleaAssessment =
    imaging.trochlearDysplasia !== 'none' || directV3 !== null || autoV3.hasAnyMetric;

  const trochleaStatus: AnatomicalFactorStatus['status'] = !hasTrochleaAssessment
    ? 'missing'
    : autoV3.computedGrade === 'out_of_range'
    ? 'out_of_range'
    : autoV3.computedGrade === 'unclassifiable'
    ? 'unclassifiable'
    : imaging.trochlearDysplasia === 'dejour_B' ||
      imaging.trochlearDysplasia === 'dejour_C' ||
      imaging.trochlearDysplasia === 'dejour_D' ||
      effectiveV3 === 'grade_2' ||
      effectiveV3 === 'grade_3' ||
      (bump !== null && bump >= 5)
    ? 'pathologic'
    : imaging.trochlearDysplasia === 'dejour_A' ||
      effectiveV3 === 'grade_1' ||
      isQuantPathologic
    ? 'borderline'
    : 'normal';

  const labelSegments: string[] = [];
  if (imaging.trochlearDysplasia !== 'none') {
    labelSegments.push(tdMap[imaging.trochlearDysplasia]);
  }
  if (directV3 !== null) {
    labelSegments.push(`Přímé zadání: ${formatDejourV3GradeCs(directV3)}`);
  } else if (autoV3.hasAnyMetric) {
    labelSegments.push(`Auto: ${autoV3.shortLabelCs}`);
  }
  if (quantParts.length > 0) {
    labelSegments.push(quantParts.join(' · '));
  }

  factors.push({
    id: 'trochlea',
    labelCs: 'Trochlea femoris (Dejour A–D / Dejour 3.0)',
    measuredValueCs:
      labelSegments.length > 0 ? labelSegments.join(' · ') : 'Nehodnoceno / nezadáno',
    referenceRangeCs: 'Dejour 3.0: SA < 157° · LTI ≥ 14° · bump < 5 mm',
    status: trochleaStatus,
    driverSummaryCs: !hasTrochleaAssessment
      ? 'Trochlea nebyla hodnocena – nedostupnost vyšetření či měření nelze interpretovat jako normální anatomii.'
      : autoV3.computedGrade === 'out_of_range' || autoV3.computedGrade === 'unclassifiable'
      ? autoV3.detailCs
      : (bump !== null && bump >= 5) || effectiveV3 === 'grade_3'
      ? 'Výrazná trochleární dysplazie s bumpem ≥ 5 mm (Dejour 3.0 typ 3) predikuje selhání izolovaného MPFL (Dandu 2025).'
      : effectiveV3 === 'grade_2'
      ? 'Střední MRI dysplazie (Dejour 3.0 typ 2 – neměřitelný SA/LTI bez bumpu ≥ 5 mm).'
      : effectiveV3 === 'grade_1'
      ? 'Lehká MRI dysplazie (Dejour 3.0 typ 1) – prohlubující trochleoplastika není indikována.'
      : isQuantPathologic
      ? autoV3.detailCs
      : imaging.trochlearDysplasia === 'dejour_A'
      ? 'Mělký sulkus (Dejour A) – kostní trochleoplastika není nutná.'
      : imaging.trochlearDysplasia !== 'none'
      ? 'Těžká dysplazie se ztrátou kostěného vedení pately v časné flexi.'
      : 'Zachovaná kostěná stabilita trochley.',
  });

  // 3. Patellar height (CDI – sole routine anatomical index) + optional SPE nuance
  const cdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const spe = validation.speState === 'valid' ? imaging.speRatio ?? null : null;
  const cdiDisplay =
    validation.cdiState === 'out_of_range'
      ? `${
          imaging.catonDeschampsIndex !== null ? imaging.catonDeschampsIndex.toFixed(2) : 'Neplatné'
        } (mimo rozsah 0,40–2,50)`
      : cdi !== null
      ? imaging.cdiInputMode === 'distances' &&
        imaging.cdiAtMm !== null &&
        imaging.cdiAtMm !== undefined &&
        imaging.cdiApMm !== null &&
        imaging.cdiApMm !== undefined
        ? `${cdi.toFixed(2)} (AT ${imaging.cdiAtMm} / AP ${imaging.cdiApMm} mm)`
        : cdi.toFixed(2)
      : 'Nezadáno';

  factors.push({
    id: 'patellar_height',
    labelCs: 'Výška pately (Caton-Deschampsův index)',
    measuredValueCs: cdiDisplay,
    referenceRangeCs: 'Diagnostická: > 1,20 · Prognostická (Dandu 2025): > 1,30',
    status:
      validation.cdiState === 'out_of_range'
        ? 'out_of_range'
        : cdi === null
        ? 'missing'
        : cdi >= 1.3
        ? 'pathologic'
        : cdi > 1.2 || cdi < 0.8
        ? 'borderline'
        : 'normal',
    driverSummaryCs:
      validation.cdiState === 'out_of_range'
        ? 'Hodnota CDI nebo vstupní vzdálenosti AT/AP jsou mimo validní rozsah – zkontrolujte měření na bočném snímku.'
        : cdi === null
        ? 'Chybí hodnota CDI z bočného RTG/MRI v 30° flexi.'
        : cdi >= 1.3
        ? 'Prognostický práh patella alta (> 1,30; Dandu 2025 OR 2,72 pro selhání izolované MPFL) – ani tato hodnota sama o sobě automaticky neindikuje distalizaci bez J-signu/SPE.'
        : cdi > 1.2
        ? 'Diagnostická hranice patella alta (> 1,20) – sama neindikuje distalizaci; posoudit SPE (Pintore 2026) a J-sign.'
        : cdi < 0.8
        ? 'Patella baja – kontraindikace další distalizace.'
        : 'Normální výška pately.',
  });

  // 3B. Optional functional SPE (if measured or out of range)
  if (spe !== null || validation.speState === 'out_of_range') {
    factors.push({
      id: 'spe',
      labelCs: 'Sagitální engagement (SPE – cílené funkční měření)',
      measuredValueCs:
        validation.speState === 'out_of_range'
          ? `${
              imaging.speRatio !== null && imaging.speRatio !== undefined
                ? imaging.speRatio.toFixed(2)
                : 'Neplatné'
            } (mimo rozsah 0,00–1,50)`
          : imaging.speInputMode === 'distances' &&
            imaging.speTlMm !== null &&
            imaging.speTlMm !== undefined &&
            imaging.spePlMm !== null &&
            imaging.spePlMm !== undefined
          ? `${spe!.toFixed(2)} (TL ${imaging.speTlMm} / PL ${imaging.spePlMm} mm)`
          : spe!.toFixed(2),
      referenceRangeCs: 'Norma ≥ 0,45 · Nedostatečný < 0,45 (Pintore 2026: hodnocení efektu distalizace)',
      status:
        validation.speState === 'out_of_range'
          ? 'out_of_range'
          : spe! < 0.45
          ? 'pathologic'
          : 'normal',
      driverSummaryCs:
        validation.speState === 'out_of_range'
          ? 'Hodnota SPE nebo vstupní vzdálenosti TL/PL jsou mimo validní rozsah – zkontrolujte sagitální MRI řezy.'
          : spe! < 0.45
          ? cdi !== null && cdi <= 1.2
            ? 'Normální CDI nevylučuje abnormální SPE (< 0,45) při krátké trochlee; dle Pintore et al. (2026) SPE slouží k hodnocení výsledku distalizace, avšak samotné neprokazuje operační indikaci.'
            : 'Snížený funkční kontakt chrupavky (SPE < 0,45): Pintore et al. (2026) podporuje SPE ke kvantifikaci změny po distalizaci, samostatnou indikací bez J-signu však není.'
          : 'Dostatečný sagitální patelofemorální engagement (SPE ≥ 0,45).',
    });
  }

  // 4. TT-TG & TT-PCL (modality selection REQUIRED per Dejour 2021)
  const ttTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgModality = imaging.ttTgModality ?? null;
  const ttPcl = imaging.ttPclMm;

  if (validation.ttTgState === 'out_of_range') {
    factors.push({
      id: 'tt_tg',
      labelCs: 'TT-TG vzdálenost',
      measuredValueCs: `${imaging.ttTgMm} mm (mimo rozsah 0–45 mm)`,
      referenceRangeCs: 'Validní rozsah: 0–45 mm',
      status: 'out_of_range',
      driverSummaryCs:
        'Zadaná hodnota TT-TG je mimo fyziologický/validní rozsah (0–45 mm) – zkontrolujte měření a jednotky.',
    });
  } else if (ttTg !== null && ttTgModality === null) {
    factors.push({
      id: 'tt_tg',
      labelCs: 'TT-TG vzdálenost (modalita nezvolena)',
      measuredValueCs: `${ttTg} mm (nutno zvolit CT / MRI)`,
      referenceRangeCs: 'CT ≥ 20 mm · MRI ≥ 15 mm (práh > 13–14 mm)',
      status: 'borderline',
      driverSummaryCs:
        'Chybí povinný výběr modality (CT vs. MRI) – bez určení modality nelze TT-TG správně interpretovat.',
    });
  } else {
    const activeMod = ttTgModality ?? 'ct';
    const ttTgPatho = activeMod === 'mri' ? 15 : 20;
    const ttTgBorder = activeMod === 'mri' ? 13 : 15;
    const grooveMed = imaging.trochlearGrooveMedialization === 'present';
    const tfRot = imaging.tibiofemoralRotationDeg ?? null;
    const highTfRot = tfRot !== null && tfRot > 10;

    const ttTgExtraParts = [
      ttPcl !== null ? `TT-PCL ${ttPcl} mm` : null,
      grooveMed ? 'medializace žlábku' : null,
      tfRot !== null ? `TF rotace ${tfRot}°` : null,
    ].filter(Boolean);

    factors.push({
      id: 'tt_tg',
      labelCs: ttTgModality ? `TT-TG vzdálenost (${ttTgModality.toUpperCase()})` : 'TT-TG vzdálenost',
      measuredValueCs:
        ttTg !== null
          ? `${ttTg} mm (${activeMod.toUpperCase()})${
              ttTgExtraParts.length > 0 ? ` · ${ttTgExtraParts.join(' · ')}` : ''
            }`
          : ttTgModality
          ? `Nezadáno (${ttTgModality.toUpperCase()})`
          : 'Nezadáno (vyberte CT / MRI)',
      referenceRangeCs:
        ttTgModality === 'mri'
          ? 'MRI (chrupavčité body): norma ≤ 13 · patol. ≥ 15 mm'
          : ttTgModality === 'ct'
          ? 'CT (kostní body): norma < 15 · patol. ≥ 20 mm'
          : 'Nutno zvolit CT (< 15 / ≥ 20 mm) nebo MRI (≤ 13 / ≥ 15 mm)',
      status:
        ttTg === null
          ? 'missing'
          : ttTg >= ttTgPatho
          ? 'pathologic'
          : ttTg >= ttTgBorder
          ? 'borderline'
          : 'normal',
      driverSummaryCs:
        ttTg === null
          ? 'Chybí hodnota TT-TG z CT/MRI.'
          : ttTg >= ttTgPatho
          ? (ttPcl !== null && ttPcl < 21) || grooveMed || highTfRot
            ? `Zvýšené ${activeMod.toUpperCase()} TT-TG při ${
                grooveMed
                  ? 'medializovaném žlábku'
                  : highTfRot
                  ? `zevní TF rotaci (${tfRot}°)`
                  : 'normálním TT-PCL (< 21 mm)'
              } – slepá medializace TT nemusí řešit primární příčinu.`
            : `Patologická hodnota na ${activeMod.toUpperCase()} (rizikový faktor; samotné TT–TG dle PMC10722933 neprokazuje rozdíl reluxací při přidání TTO k MPFLR bez korelujícího maltrackingu).`
          : ttTg >= ttTgBorder
          ? `Hraniční hodnota TT-TG na ${activeMod.toUpperCase()}.`
          : 'Normální mediolaterální postavení tuberositas tibiae.',
    });
  }

  // 5. Patellar tilt (secondary optional measurement)
  const tilt = imaging.patellarTiltDeg;
  if (tilt !== null) {
    factors.push({
      id: 'patellar_tilt',
      labelCs: 'Patelární tilt (doplňkový parametr)',
      measuredValueCs: `${tilt}°`,
      referenceRangeCs: 'Číselný tilt neindikuje zásah na LR (pouze klinická kontraktura)',
      status: tilt >= 20 ? 'pathologic' : tilt >= 15 ? 'borderline' : 'normal',
      driverSummaryCs:
        tilt >= 20
          ? 'Statický tilt (sekundární důsledek dysplazie / insuficience MPFL); číselná hodnota nikdy neindikuje uvolnění či prodloužení laterálního retinakula bez klinické kontraktury.'
          : 'Bez významného statického laterálního tiltu.',
    });
  }

  // 6. Torsion & Coronal axis (explicitly distinguishes negative screening vs. not_examined vs. imaging proof)
  const ant = imaging.femoralAnteversionDeg;
  const tib = imaging.externalTibialTorsionDeg;
  const val = imaging.mechanicalValgusDeg;
  const mldfa = imaging.mldfaDeg ?? null;
  const mpta = imaging.mptaDeg ?? null;
  const valgusClinical = resolveValgusStatus(clinical);
  const torsionClinical = resolveTorsionStatus(clinical);
  const hasTorsionOrValgusData =
    ant !== null || tib !== null || val !== null || mldfa !== null || mpta !== null;
  const isTorsionOrValgusPathologic =
    (ant !== null && ant > 25) ||
    (tib !== null && tib > 35) ||
    (val !== null && val > 5) ||
    (mldfa !== null && mldfa < 85) ||
    (mpta !== null && mpta > 90);
  const hasPositiveClinicalSuspicion =
    valgusClinical === 'positive' || torsionClinical === 'positive';
  const hasUnexaminedClinicalScreen =
    valgusClinical === 'not_examined' || torsionClinical === 'not_examined';

  factors.push({
    id: 'torsion_axis',
    labelCs: 'Rotační a frontální osa DK',
    measuredValueCs: hasTorsionOrValgusData
      ? [
          ant !== null ? `Anteverze ${ant}°` : null,
          tib !== null ? `Zevní torze tibie ${tib}°` : null,
          val !== null ? `HKA valgus ${val}°` : null,
          mldfa !== null ? `mLDFA ${mldfa}°` : null,
          mpta !== null ? `MPTA ${mpta}°` : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : hasPositiveClinicalSuspicion
      ? 'Klinické podezření (CT/dlouhá osa neprovedeny)'
      : hasUnexaminedClinicalScreen
      ? 'Klinicky nevyšetřeno'
      : 'Klinický screening negativní (CT/HKA neindikováno)',
    referenceRangeCs: 'Anteverze ≤ 25° · Torze tibie ≤ 35° · HKA ≤ 5° · mLDFA 85–90° · MPTA 85–90°',
    status: isTorsionOrValgusPathologic
      ? 'pathologic'
      : hasPositiveClinicalSuspicion
      ? 'borderline'
      : hasTorsionOrValgusData
      ? 'normal'
      : hasUnexaminedClinicalScreen
      ? 'missing'
      : 'normal',
    driverSummaryCs: isTorsionOrValgusPathologic
      ? mpta !== null && mpta > 90 && (mldfa === null || mldfa >= 85)
        ? `Významná deformita osy s tibiální dominancí (MPTA ${mpta}° > 90°) – zohlednit etáž při osteotomii.`
        : 'Významná torzní či osová deformita zvyšuje dynamický Q-úhel (Klasan 2024 / Dickschas 2017).'
      : hasPositiveClinicalSuspicion
      ? 'Klinicky suspektní osová/torzní odchylka – doplnit rtg dlouhé osy DK nebo CT torzní profil (ESSKA 2024 Part 1).'
      : hasUnexaminedClinicalScreen && !hasTorsionOrValgusData
      ? 'Klinické genu valgum nebo torzní vyšetření neprovedeno – nelze hodnotit jako negativní.'
      : !hasTorsionOrValgusData
      ? 'Klinické vyšetření bez suspekce; doplňkové CT/RTG osy nebylo požadováno (nelze vydávat za přístrojový důkaz normy).'
      : 'Bez prokázané významné rotační či valgozní deformity.',
  });

  // 7. MPFL MRI status (always assessable; unavailability != intact)
  const mpflStatus = imaging.mpflStatus ?? 'not_evaluated';
  const mpflLocLabel: Record<string, string> = {
    femoral: 'femorální úpon',
    patellar: 'patelární úpon',
    midsubstance: 'střední část',
    multifocal: 'multifokální',
  };
  const mpflCharLabel: Record<string, string> = {
    acute_avulsion: 'akutní avulze',
    intrasubstance_tear: 'intraligamentózní ruptura',
    chronic_scarring: 'chronické jizvení / elongace',
  };
  const mpflDetails = [
    imaging.mpflTearLocation && imaging.mpflTearLocation !== 'unknown'
      ? mpflLocLabel[imaging.mpflTearLocation]
      : null,
    imaging.mpflLesionCharacter ? mpflCharLabel[imaging.mpflLesionCharacter] : null,
  ].filter(Boolean);

  factors.push({
    id: 'mpfl',
    labelCs: 'Stav MPFL (MRI)',
    measuredValueCs:
      mpflStatus === 'not_evaluated'
        ? 'MRI nehodnoceno'
        : mpflStatus === 'intact'
        ? 'Intaktní MPFL'
        : `${
            mpflStatus === 'sprain_partial'
              ? 'Parciální léze / distenze'
              : mpflStatus === 'complete_tear'
              ? 'Kompletní ruptura / avulze'
              : 'Chronická insuficience'
          }${mpflDetails.length > 0 ? ` (${mpflDetails.join(', ')})` : ''}`,
    referenceRangeCs: 'Hodnotí se na axiální MRI (u všech pacientů)',
    status:
      mpflStatus === 'not_evaluated'
        ? 'missing'
        : mpflStatus === 'intact'
        ? 'normal'
        : mpflStatus === 'sprain_partial'
        ? 'borderline'
        : 'pathologic',
    driverSummaryCs:
      mpflStatus === 'not_evaluated'
        ? 'Stav MPFL na MRI nebyl hodnocen – nedostupnost MRI nepředstavuje důkaz intaktního vazu.'
        : mpflStatus === 'intact'
        ? 'MPFL na MRI bez přerušení kontinuity.'
        : 'Poškození či chronická insuficience MPFL podporuje indikaci anatomické rekonstrukce při objektivní instabilitě.',
  });

  // 8. Cartilage / Osteochondral / PF OA MRI findings
  const chondralMissing =
    imaging.chondralLesionStatus === undefined || imaging.chondralLesionStatus === 'not_evaluated';
  const pfOaMissing =
    imaging.pfOsteoarthritisStatus === undefined || imaging.pfOsteoarthritisStatus === 'not_evaluated';
  const cartilageTotallyUnassessed =
    imaging.osteochondralFracture === 'none' &&
    imaging.cartilageStatus === 'normal' &&
    chondralMissing &&
    pfOaMissing;

  const hasAdvancedPfOa =
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    (imaging.pfOsteoarthritisStatus === 'present' &&
      (imaging.pfOaSeverity === 'iwano_3' ||
        imaging.pfOaSeverity === 'iwano_4' ||
        !imaging.pfOaSeverity));
  const hasFullThicknessChondral =
    imaging.cartilageStatus === 'focal_full_thickness' ||
    (imaging.chondralLesionStatus === 'present' &&
      (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4'));
  const hasPartialChondral =
    imaging.cartilageStatus === 'focal_partial' || imaging.chondralLesionStatus === 'present';

  const lesionSummaryParts: string[] = [];
  if (imaging.osteochondralFracture === 'displaced_fragment') {
    lesionSummaryParts.push(
      `Dislokovaný OCF fragment${
        imaging.ocfSizeMm !== undefined && imaging.ocfSizeMm !== null
          ? ` (${imaging.ocfSizeMm} mm)`
          : ''
      }`
    );
  } else if (imaging.osteochondralFracture === 'small_avulsion') {
    lesionSummaryParts.push('Drobná mediální avulze');
  }
  if (imaging.pfOsteoarthritisStatus === 'present' || imaging.cartilageStatus === 'advanced_pf_oa') {
    lesionSummaryParts.push(
      `PF artróza${
        imaging.pfOaSeverity
          ? ` (${imaging.pfOaSeverity.replace('iwano_', 'Iwano ').replace('_', '–')})`
          : ''
      }`
    );
  }
  if (
    imaging.chondralLesionStatus === 'present' ||
    imaging.cartilageStatus === 'focal_full_thickness' ||
    imaging.cartilageStatus === 'focal_partial'
  ) {
    lesionSummaryParts.push(
      `${
        hasFullThicknessChondral ? 'Fokální defekt ICRS III–IV' : 'Chondropatie ICRS I–II'
      }${
        imaging.chondralSizeCm2 !== undefined && imaging.chondralSizeCm2 !== null
          ? ` (${imaging.chondralSizeCm2} cm²)`
          : ''
      }`
    );
  }

  factors.push({
    id: 'cartilage',
    labelCs: 'Chrupavka, OCF a PF artróza (MRI)',
    measuredValueCs: cartilageTotallyUnassessed
      ? 'MRI chrupavky / artrózy nehodnoceno'
      : lesionSummaryParts.length > 0
      ? lesionSummaryParts.join(' · ')
      : 'Bez OCF, chondrální léze i PF artrózy',
    referenceRangeCs: 'Defekt ≥ 1 cm² (≥ 10 mm) v kontaktní zóně -> refixace/obnova',
    status: cartilageTotallyUnassessed
      ? 'missing'
      : imaging.osteochondralFracture === 'displaced_fragment' ||
        hasAdvancedPfOa ||
        hasFullThicknessChondral
      ? 'pathologic'
      : hasPartialChondral || imaging.osteochondralFracture === 'small_avulsion'
      ? 'borderline'
      : 'normal',
    driverSummaryCs: cartilageTotallyUnassessed
      ? 'MRI chrupavky a PF artrózy nebylo hodnoceno – nedostupnost vyšetření nelze brát jako normální nález.'
      : imaging.osteochondralFracture === 'displaced_fragment'
      ? 'Dislokovaný fragment představuje indikaci k refixaci/rekonstrukci před prostou exstirpací (ESSKA 2024 Part 2).'
      : hasAdvancedPfOa
      ? 'Významná PF artróza kontraindikuje prohlubující trochleoplastiku.'
      : 'Stav chrupavky ovlivňuje volbu TTO (Fulkerson vs. Elmslie-Trillat) a biologické ošetření.',
  });

  return factors;
}

function buildConservativeProtocol(
  patientCase: PatientCase,
  strategy: TreatmentStrategy
): ConservativeProtocol {
  const isPrimary = strategy === 'conservative_primary';
  const isFirstDislocation = patientCase.anamnesis.dislocationPattern === 'first_time';

  return {
    indicatedAsPrimary: isPrimary,
    prehabOrRehabTitleCs: isPrimary
      ? 'Strukturovaný konzervativní protokol (ESSKA 2024 Part 2)'
      : 'Předoperační optimalizace a pooperační rehabilitační rámec',
    immobilizationCs: isFirstDislocation
      ? 'Dle ESSKA 2024 (Part 2) nemá ortézování jasný dlouhodobý benefit v prevenci recidivy. Krátkodobá ortéza v 0–20° flexi je vhodná jen k úlevě v akutní bolestivé fázi (max. 1–2 týdny); základem je časná strukturovaná fyzioterapie.'
      : 'Dlouhodobé ortézování není přínosné; základem je cílená aktivní rehabilitace a neuromuskulární kontrola.',
    mainGoalsCs: [
      'Ústup bolesti, otoku/hemartru a obnova plného bezbolestného rozsahu pohybu bez kloubní blokády',
      'Obnova časné aktivace a síly m. quadriceps femoris (zejména VMO) bez reflexní inhibice',
      'Posílení abduktorů a zevních rotátorů kyčle a korekce dynamického valgózního kolapsu kolene',
      'Zlepšení propriocepce, dynamického vedení pately v časné flexi (0–30°) a bezpečný návrat ke sportu',
    ],
    phasesCs: [
      {
        phase: 'Fáze 1 (0.–2. týden): Akutní kontrola a rozsah pohybu',
        goalsCs: 'Redukce otoku/hemartru, časná bezbolestná mobilizace, prevence útlumu kvadricepsu.',
        exercisesCs:
          'Kryoterapie, elevace, izometrická aktivace m. quadriceps (VMO) v extenzi, časná asistovaná flexe dle tolerance.',
        progressionCriteriaCs:
          'Minimální či ustupující výpotek, plná aktivní extenze 0°, flexe ≥ 90° a bezbolestný straight-leg raise bez zpoždění extenze.',
      },
      {
        phase: 'Fáze 2 (3.–6. týden): Neuromuskulární kontrola kyčle a kolene',
        goalsCs: 'Korekce dynamického valgózního kolapsu kolene, symetrický rozsah pohybu.',
        exercisesCs:
          'Posilování abduktorů a zevních rotátorů kyčle (m. gluteus medius), uzavřený kinematický řetězec (mini-dřepy 0–45° bez mediálního propadu kolene), stabilizace trupu.',
        progressionCriteriaCs:
          'Plný symetrický rozsah pohybu, chůze bez kulhání, kontrolovaná osa kolene při podřepu na jedné noze v 0–45° flexi.',
      },
      {
        phase: 'Fáze 3 (7.–12.+ týden): Silová vytrvalost a sportovní návrat',
        goalsCs: 'Excentrická kontrola kvadricepsu, propriocepce a bezpečný návrat ke sportu.',
        exercisesCs:
          'Jednonohé dřepy s kontrolou osy, výpady, postupná plyometrie a změny směru pod dohledem fyzioterapeuta.',
        progressionCriteriaCs:
          'Symetrie síly kvadricepsu a zevních rotátorů kyčle (LSI ≥ 90 %), negativní či stabilní klinický test při dopadech.',
      },
    ],
    progressionCriteriaCs: [
      'Přechod do fáze 2: plná aktivní extenze, minimální výpotek a zvládnutý straight-leg raise bez extensor lag',
      'Přechod do fáze 3: plný bezbolestný ROM, stabilní osa pánve a kolene v uzavřeném řetězci (mini-dřep bez valgu)',
      'Přechod ke sportovní zátěži: LSI ≥ 90 % a čistý drop-jump test bez dynamického valgu či nejistoty',
    ],
    reassessmentReasonsCs: [
      'Recidiva luxace nebo opakované bolestivé subluxace během rehabilitačního programu',
      'Přetrvávající výrazně pozitivní apprehension test a subjektivní „giving-way“ omezující denní či sportovní aktivity po 12 týdnech cílené RHB',
      'Nedosažení funkční kompenzace (LSI < 90 % nebo přetrvávající omezení) po 3–6 měsících vedené fyzioterapie',
      'Nová mechanická blokáda, opakovaný kloubní výpotek nebo progrese bolesti (podezření na přehlédnutou chondrální/OCF lézi)',
    ],
    returnToSportCriteriaCs: [
      'Negativní apprehension test a absence pocitu nejistoty při funkčních testech',
      'Síla kvadricepsu a zevních rotátorů kyčle ≥ 90 % kontralaterální končetiny (LSI ≥ 90 %)',
      'Čistá osa kolene bez dynamického valgu při seskoku (drop-jump test) a bez výpotku',
    ],
    evidenceIds: ['esska_2024_part2', 'dejour_2025_current', 'balcarek_2014_piss'],
  };
}

export function evaluateClinicalCase(patientCase: PatientCase): ClinicalDecisionResult {
  const { anamnesis, clinical, imaging } = patientCase;
  const urgentTriage = evaluateUrgentTriage(patientCase);
  const phenotype = classifyClinicalPhenotype(patientCase);
  const riskStratification = evaluateRiskStratificationFirstStage(patientCase, urgentTriage);
  const anatomicalFactors = evaluateAnatomicalFactors(patientCase);
  const ruleTrace: RuleTraceItem[] = [];
  const diagnosticWorkupGapsCs: string[] = [];
  const clinicalAlertsCs: string[] = [];

  if (urgentTriage.isUrgent) {
    urgentTriage.detectedConditions.forEach((cond) => {
      clinicalAlertsCs.push(`URGENTNÍ NÁLEZ (${cond.labelCs}): ${cond.immediateActionCs}`);
    });
  }
  if (phenotype.morphologyOnlyWarningCs) {
    clinicalAlertsCs.push(phenotype.morphologyOnlyWarningCs);
  }

  const rehabStatus = resolveRehabStatus(anamnesis);
  const rehabFailed = rehabStatus === 'completed_ineffective';
  const rehabEffective = rehabStatus === 'completed_effective';

  const valgusStatus = resolveValgusStatus(clinical);
  const torsionStatus = resolveTorsionStatus(clinical);
  const passiveTiltStatus = resolvePassiveTiltStatus(clinical);
  const romStatus = resolveRomStatus(clinical);

  const validation = validateImagingMeasurements(imaging);
  const autoV3 = computeAutoDejourV3(imaging);
  const ttTgModality = imaging.ttTgModality ?? null;
  const ttTgPathoThreshold = ttTgModality === 'mri' ? 15 : 20;
  const spe = validation.speState === 'valid' ? imaging.speRatio ?? null : null;
  const cdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const validTtTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const validBump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const effectiveV3 = getEffectiveDejourV3Grade(imaging);

  if (validation.hasAnyOutOfRange) {
    validation.outOfRangeMessagesCs.forEach((msg) => {
      clinicalAlertsCs.push(`Hodnota mimo validní rozsah – nutná kontrola měření: ${msg}`);
    });
    diagnosticWorkupGapsCs.push(
      'Opravit hodnoty zadané mimo validní rozsah a zkontrolovat metodiku měření i jednotky.'
    );
  }
  if (autoV3.computedGrade === 'unclassifiable') {
    clinicalAlertsCs.push(`Dejour 3.0 – neklasifikovatelná kombinace: ${autoV3.detailCs}`);
    diagnosticWorkupGapsCs.push(
      'Kontrola měření SA, LTI a centrálního bumpu na standardizovaných MPR MRI řezech (kombinace nesplňuje definici Typu 0–3 dle Dejour 3.0).'
    );
  }

  if (anamnesis.physealStatus === 'unknown') {
    diagnosticWorkupGapsCs.push(
      'Stav růstových plotének je neznámý – před případnou indikací kostních korekcí (TTO, trochleoplastika) doplnit RTG/MRI k ověření uzávěru fýz.'
    );
  }
  if (validation.cdiState === 'missing') {
    diagnosticWorkupGapsCs.push(
      'Doplnit bočný RTG snímek kolene v 30° flexi nebo sagitální MRI ke stanovení Caton-Deschampsova indexu (jediný rutinní index výšky pately).'
    );
  }
  if (validation.ttTgState === 'missing') {
    diagnosticWorkupGapsCs.push(
      'Doplnit MRI (primární modalita) nebo CT ke stanovení vzdálenosti TT-TG s jednoznačným uvedením modality.'
    );
  } else if (validTtTg !== null && ttTgModality === null) {
    diagnosticWorkupGapsCs.push(
      `U zadané hodnoty TT-TG (${validTtTg} mm) je nutné vybrat modalitu CT nebo MRI – kostní (CT ≥ 20 mm) a chrupavčité (MRI ≥ 15 mm) referenční hodnoty se liší.`
    );
  }
  if (
    ttTgModality !== null &&
    validTtTg !== null &&
    validTtTg >= ttTgPathoThreshold &&
    imaging.ttPclMm === null &&
    (!imaging.trochlearGrooveMedialization || imaging.trochlearGrooveMedialization === 'not_assessed') &&
    (imaging.tibiofemoralRotationDeg === null || imaging.tibiofemoralRotationDeg === undefined)
  ) {
    diagnosticWorkupGapsCs.push(
      `Při zvýšeném ${ttTgModality.toUpperCase()} TT-TG (${validTtTg} mm) doporučeno doplnit TT-PCL (> 21–24 mm), posouzení medializace žlábku a tibiofemorální rotaci k rozlišení pravé lateralizace TT (Seitlinger 2012).`
    );
  }
  if (imaging.trochlearGrooveMedialization === 'present') {
    clinicalAlertsCs.push(
      'Medializace trochleárního žlábku falešně zvyšuje TT-TG – slepá kostní medializace TT nemusí být indikována (korigovat primárně trochleu / MPFL).'
    );
  }
  if (
    imaging.tibiofemoralRotationDeg !== null &&
    imaging.tibiofemoralRotationDeg !== undefined &&
    imaging.tibiofemoralRotationDeg > 10
  ) {
    clinicalAlertsCs.push(
      `Zvýšená zevní tibiofemorální rotace (${imaging.tibiofemoralRotationDeg}° > 10°) nadhodnocuje TT-TG – před případnou TTO vyloučit torzní vadu na CT.`
    );
  }
  if (
    (torsionStatus === 'positive' ||
      (ttTgModality !== null &&
        validTtTg !== null &&
        validTtTg >= ttTgPathoThreshold &&
        imaging.ttPclMm !== null &&
        imaging.ttPclMm < 21)) &&
    (imaging.femoralAnteversionDeg === null || imaging.externalTibialTorsionDeg === null)
  ) {
    diagnosticWorkupGapsCs.push(
      'Při klinickém podezření na torzní vadu nebo diskrepanci TT-TG/TT-PCL doplnit CT torzní profil dolních končetin (antetorze femuru, zevní torze tibie).'
    );
  }
  if (valgusStatus === 'positive' && imaging.mechanicalValgusDeg === null) {
    diagnosticWorkupGapsCs.push(
      'Doplnit dlouhý RTG snímek dolních končetin ve stoje (mechanická osa HKA) k objektivizaci valgozity.'
    );
  }
  if (
    imaging.femoralAnteversionDeg !== null &&
    imaging.femoralAnteversionDeg > 25 &&
    (!imaging.torsionMeasurementMethod || imaging.torsionMeasurementMethod === 'not_specified')
  ) {
    diagnosticWorkupGapsCs.push(
      `Při femorální anteverzi ${imaging.femoralAnteversionDeg}° (> 25°) doplnit metodiku CT měření (Waidelich vs. Murphy/Hernandez) pro rozdíl až 10° mezi metodikami (Klasan 2024).`
    );
  }

  // Explicit handling of "not_examined" clinical tests — never interpreted as negative
  if (clinical.apprehensionTest === 'not_examined') {
    diagnosticWorkupGapsCs.push(
      'Apprehension test nebyl vyšetřen (nelze jej hodnotit jako negativní) – doplnit k posouzení objektivity instability.'
    );
  }
  if (clinical.jSign === 'not_examined') {
    diagnosticWorkupGapsCs.push(
      'J-sign nebyl vyšetřen (nelze jej hodnotit jako nepřítomný) – doplnit vyšetření terminální dráhy pately v 0–30° flexi.'
    );
  }
  if (
    (valgusStatus === 'not_examined' && imaging.mechanicalValgusDeg === null) ||
    (torsionStatus === 'not_examined' &&
      imaging.femoralAnteversionDeg === null &&
      imaging.externalTibialTorsionDeg === null)
  ) {
    diagnosticWorkupGapsCs.push(
      'Klinický screening osy (genu valgum) či torzní deformity nebyl proveden – před zvažováním stabilizace doplnit.'
    );
  }
  if (
    anamnesis.dislocationPattern === 'first_time' &&
    clinical.effusion === 'not_examined' &&
    imaging.osteochondralFracture === 'none'
  ) {
    diagnosticWorkupGapsCs.push(
      'Výpotek/hemartros u první luxace nebyl zaznamenán – při přítomnosti akutního hemartru indikovat MRI k vyloučení OCF.'
    );
  }

  if (romStatus === 'limited') {
    clinicalAlertsCs.push(
      'Omezený rozsah pohybu (ROM) či kloubní blokáda – vyloučit mechanickou překážku (volný OCF fragment) a před elektivní stabilizací obnovit plnou hybnost (prevence artrofibrózy).'
    );
  } else if (romStatus === 'not_examined') {
    diagnosticWorkupGapsCs.push(
      'Rozsah pohybu (ROM) nebyl vyšetřen – ověřit plnou extenzi a flexi kolene bez kloubní blokády.'
    );
  }

  if (
    anamnesis.dislocationPattern === 'first_time' &&
    clinical.effusion === 'acute_hemarthrosis' &&
    imaging.osteochondralFracture === 'none'
  ) {
    clinicalAlertsCs.push(
      'Akutní traumatická luxace s hemartrem vyžaduje MRI k vyloučení skrytého osteochondrálního fragmentu (ESSKA 2024 Part 1).'
    );
  }

  // Revision instability alert + structured revision diagnostic findings after prior surgery
  if (anamnesis.previousStabilizationSurgery && anamnesis.previousStabilizationSurgery !== 'none') {
    if (anamnesis.dislocationPattern !== 'pain_without_instability') {
      clinicalAlertsCs.push(
        'Recidiva po předchozí stabilizační operaci (revizní případ) – před dalším výkonem cíleně vyloučit přehlédnuté kostní drivery (trochleární bump, patella alta, TT-TG, torzi) a zkontrolovat polohu původního MPFL tunelu.'
      );
    }
    const rev = patientCase.revisionDiagnostics;
    if (
      !rev ||
      ((!rev.femoralTunnelPosition || rev.femoralTunnelPosition === 'not_evaluated') &&
        (!rev.graftStatus || rev.graftStatus === 'not_evaluated') &&
        (!rev.missedBonyDrivers || rev.missedBonyDrivers === 'not_evaluated'))
    ) {
      diagnosticWorkupGapsCs.push(
        'V revizním diagnostickém panelu doplnit hodnocení polohy původního femorálního tunelu MPFL, stavu štěpu a přehlédnutých kostních driverů.'
      );
    } else {
      if (rev.femoralTunnelPosition === 'malpositioned_anterior_proximal') {
        clinicalAlertsCs.push(
          'Revizní nález: chybná přední/proximální poloha femorálního tunelu MPFL – nutná revizní korekce tunelu do Schöttleho bodu.'
        );
      } else if (rev.femoralTunnelPosition === 'widened_osteolysis') {
        clinicalAlertsCs.push(
          'Revizní nález: rozšířený femorální tunel / osteolýza – zvážit dvoudobou revizi se spongioplastikou před definitivním kotvením.'
        );
      }
      if (rev.priorHardwareConflict === 'hardware_in_situ_conflict') {
        clinicalAlertsCs.push(
          'Revizní nález: kolidující osteosyntetický materiál in situ – naplánovat extrakci či modifikaci dráhy tunelu/osteotomie.'
        );
      }
    }
  }

  // Quantitative trochlear bump / CDI > 1.3 / positive J-sign alert for isolated MPFL (Dandu 2025 + PMID 33954219)
  const hasBumpWarning =
    imaging.trochlearDysplasia === 'dejour_B' ||
    imaging.trochlearDysplasia === 'dejour_D' ||
    (validBump !== null && validBump >= 5) ||
    effectiveV3 === 'grade_3';
  const hasCdiOver13Warning = cdi !== null && cdi > 1.3;
  const hasPositiveJSignWarning = clinical.jSign === 'mild' || clinical.jSign === 'marked';

  if (
    (hasBumpWarning || hasCdiOver13Warning || hasPositiveJSignWarning) &&
    anamnesis.dislocationPattern !== 'first_time' &&
    anamnesis.dislocationPattern !== 'pain_without_instability'
  ) {
    const mpflWarningParts: string[] = [];
    if (hasBumpWarning) {
      mpflWarningParts.push(
        imaging.trochlearDysplasia === 'dejour_B' || imaging.trochlearDysplasia === 'dejour_D'
          ? 'Dejour B/D s bumpem (OR 3,28, Dandu 2025)'
          : 'těžká trochleární dysplazie / bump (OR 3,28, Dandu 2025)'
      );
    }
    if (hasCdiOver13Warning) mpflWarningParts.push(`CDI ${cdi!.toFixed(2)} > 1,3 (OR 2,72, Dandu 2025)`);
    if (hasPositiveJSignWarning) mpflWarningParts.push('pozitivní preoperační J-sign (OR 3,04, PMID 33954219)');

    clinicalAlertsCs.push(
      `Prediktory selhání izolované rekonstrukce MPFL (${mpflWarningParts.join(
        '; '
      )}): vedou k důkladnějšímu posouzení potřeby kombinované korekce (včetně klinického maltrackingu a J-signu), nikoliv však k její automatické indikaci. Samotné TT–TG v Dandu et al. (AJSM 2025) ani v přehledu PMC10722933 neprokázalo samostatný rozdíl v reluxacích.`
    );
  } else if (
    cdi !== null &&
    cdi > 1.2 &&
    anamnesis.dislocationPattern !== 'first_time' &&
    anamnesis.dislocationPattern !== 'pain_without_instability'
  ) {
    clinicalAlertsCs.push(
      `Diagnostická patella alta (CDI ${cdi.toFixed(
        2
      )} > 1,20): prognostický práh selhání izolovaného MPFL v Dandu 2025 je až CDI > 1,30 (OR 2,72); ani jedna hranice automaticky neindikuje distalizaci bez posouzení J-signu a SPE.`
    );
  }

  if (clinical.jSign === 'marked') {
    clinicalAlertsCs.push(
      'Výrazný J-sign je zásadním klinickým znakem maltrackingu a nezávislým prediktorem selhání izolované MPFL rekonstrukce (PMID 33954219, OR 3,04) – pečlivě zhodnotit proximální dysplazii, patella alta (CDI/SPE), TT–TG a torzi před volbou izolované MPFL.'
    );
  }

  // SPE functional engagement nuances
  if (spe !== null) {
    if (spe < 0.45 && (cdi === null || cdi <= 1.2)) {
      clinicalAlertsCs.push(
        `Funkční odchylka engagementu: snížené SPE (${spe.toFixed(
          2
        )} < 0,45) při normálním CDI. Studie Pintore et al. (2026) podporuje SPE pro hodnocení výsledku distalizace, samotné však neprokazuje indikaci osteotomie bez výrazného J-signu.`
      );
    } else if (cdi !== null && cdi >= 1.3 && spe >= 0.45) {
      clinicalAlertsCs.push(
        `CDI ${cdi.toFixed(2)} ≥ 1,30 při zachovaném SPE (${spe.toFixed(
          2
        )} ≥ 0,45) – ani prognostická hranice > 1,30 automaticky neindikuje distalizaci TT; postupovat obezřetně dle J-signu a délky trochley.`
      );
    }
  }

  const hasDisplacedOcf = imaging.osteochondralFracture === 'displaced_fragment';
  const isAcuteEmergencyHalt = urgentTriage.fullElectiveHalt;
  const isRevisionWithClinicalInstability =
    phenotype.phenotypeId === 'revision_instability' &&
    (anamnesis.dislocationPattern === 'recurrent' ||
      anamnesis.dislocationPattern === 'habitual_or_fixed' ||
      (anamnesis.dislocationPattern === 'first_time' && clinical.apprehensionTest === 'positive'));

  const isRecurrentOrHabitual =
    !isAcuteEmergencyHalt &&
    !hasDisplacedOcf &&
    (anamnesis.dislocationPattern === 'recurrent' ||
      anamnesis.dislocationPattern === 'habitual_or_fixed' ||
      isRevisionWithClinicalInstability);

  const isSubluxationOrSubjective =
    anamnesis.dislocationPattern === 'recurrent_subluxation' ||
    anamnesis.dislocationPattern === 'subjective_instability';
  const isPainWithoutInstabilityPattern =
    anamnesis.dislocationPattern === 'pain_without_instability';
  const isIsolatedPain =
    phenotype.phenotypeId === 'painful_patellar_syndrome' ||
    (phenotype.phenotypeId === 'potential_patellar_instability' &&
      clinical.apprehensionTest !== 'positive');

  let strategy: TreatmentStrategy = 'conservative_primary';
  let strategyLabelCs = 'Primární konzervativní léčba';
  let urgencyLabelCs = 'Elektívní ambulantní vedení';
  let summaryCs = '';

  // Rule 0: Acute Trauma / Emergency Triage Interruption
  ruleTrace.push({
    ruleId: 'R0_URGENT_ACUTE_TRIAGE',
    titleCs: 'Pravidlo 0: Screening akutních urgentních stavů před elektivním plánem',
    triggered: urgentTriage.isUrgent,
    conditionSummaryCs:
      'Kontrola nereponované luxace, mechanické blokády, dislokovaného OCF, suspektní zlomeniny a poranění extenzorového aparátu.',
    outcomeCs: urgentTriage.fullElectiveHalt
      ? `PŘERUŠENÍ ELEKTIVNÍHO ALGORITMU: ${urgentTriage.detectedConditions
          .map((c) => c.labelCs)
          .join(', ')} – vyžadováno okamžité akutní ortopedické vyšetření.`
      : urgentTriage.isUrgent
      ? 'Dislokovaný OCF přerušuje elektivní kostní algoritmus – vyžadováno akutní ortopedické vyšetření a časná refixace.'
      : 'Bez akutní urgentní překážky; pokračuje standardní klasifikace fenotypu a elektivní rozvaha.',
    evidenceIds: ['esska_2024_part1', 'esska_2024_part2'],
  });

  // Rule 1: Displaced OCF -> Urgent/early surgical repair
  ruleTrace.push({
    ruleId: 'R1_URGENT_OCF',
    titleCs: 'Pravidlo 1: Dislokovaný osteochondrální / chondrální fragment',
    triggered: !isAcuteEmergencyHalt && hasDisplacedOcf,
    conditionSummaryCs:
      'Přítomen dislokovaný osteochondrální fragment (≥ 1 cm² či v kontaktní zóně dle ESSKA 2024).',
    outcomeCs: isAcuteEmergencyHalt
      ? 'Pozastaveno prioritním akutním traumatologickým vyšetřením.'
      : hasDisplacedOcf
      ? 'Indikace k časné operační revizi s refixací/obnovou fragmentu a stabilizací MPFL (elektivní kostní korekce přerušeny).'
      : 'Dislokovaný fragment neprokázán.',
    evidenceIds: ['esska_2024_part1', 'esska_2024_part2'],
  });

  // Rule 2: Recurrent / Habitual dislocation (OPI) -> Surgical indication
  ruleTrace.push({
    ruleId: 'R2_RECURRENT_INSTABILITY',
    titleCs: 'Pravidlo 2: Objektivní recidivující nebo habituální/obligátní instabilita (OPI)',
    triggered: !isAcuteEmergencyHalt && !hasDisplacedOcf && isRecurrentOrHabitual,
    conditionSummaryCs:
      'Klinicky potvrzená OPI (opakované luxace či subluxace s pozitivním apprehension testem) nebo habituální/revizní instabilita; morfologie na MRI samotná OPI neprokazuje.',
    outcomeCs: isAcuteEmergencyHalt
      ? 'Elektivní algoritmus přerušen akutním stavem.'
      : isRecurrentOrHabitual
      ? 'Indikována operační stabilizace dle anatomických faktorů („menu à la carte“).'
      : 'Nejedná se o klinicky prokázanou OPI či habituální luxaci.',
    evidenceIds: ['dejour_2021_guidelines', 'dejour_2025_current', 'dejour_1994'],
  });

  // Rule 3: First-time dislocation risk stratification (population-gated PISS + ESSKA 2024 + patient preference)
  const patientPreference = resolvePatientPreference(anamnesis);
  const isHighRiskFirstTimeBase =
    !isAcuteEmergencyHalt &&
    !hasDisplacedOcf &&
    phenotype.phenotypeId === 'first_time_dislocation' &&
    ((riskStratification.pissApplicable &&
      riskStratification.pissEnabled &&
      (riskStratification.pissScore >= 4 ||
        (riskStratification.pissScore >= 3 &&
          anamnesis.activityLevel === 'pivoting_competitive' &&
          clinical.apprehensionTest === 'positive'))) ||
      ((patientPreference === 'open_to_early_surgery' ||
        patientPreference === 'requests_definitive_stabilization') &&
        ((riskStratification.pissEnabled && riskStratification.pissScore >= 2) ||
          (anamnesis.activityLevel === 'pivoting_competitive' &&
            anamnesis.functionalLimitation === 'severe'))));

  const isHighRiskFirstTime =
    isHighRiskFirstTimeBase && patientPreference !== 'prefers_conservative';

  ruleTrace.push({
    ruleId: 'R3_FIRST_TIME_PISS',
    titleCs: 'Pravidlo 3: Stratifikace první luxace (validované PISS + ESSKA 2024)',
    triggered:
      !isAcuteEmergencyHalt &&
      phenotype.phenotypeId === 'first_time_dislocation' &&
      !hasDisplacedOcf,
    conditionSummaryCs:
      phenotype.phenotypeId === 'first_time_dislocation' && riskStratification.pissEnabled
        ? `První luxace bez OCF; validované PISS = ${riskStratification.pissScore}/7.`
        : phenotype.phenotypeId === 'first_time_dislocation'
        ? 'První luxace bez OCF; volitelné PISS skóre neaktivováno (hodnocení dle rizikových faktorů).'
        : 'PISS není aplikovatelné mimo populaci první luxace pately.',
    outcomeCs: isAcuteEmergencyHalt
      ? 'Elektivní algoritmus přerušen akutním stavem.'
      : isHighRiskFirstTimeBase && patientPreference === 'prefers_conservative'
      ? 'Vysoké riziko reluxace bez automatické operace – v souladu s preferencí pacienta zvolen primárně strukturovaný konzervativní postup.'
      : isHighRiskFirstTime
      ? 'Vysoce riziková či vysoce symptomatická první luxace (PISS ≥ 4 / rizikové faktory + preference pacienta) – zvážit časnou primární MPFL stabilizaci vs. intenzivní RHB.'
      : phenotype.phenotypeId === 'first_time_dislocation'
      ? 'Nízké/střední riziko reluxace – primárně doporučen konzervativní postup (strukturovaná RHB, bez dlouhodobé ortézy).'
      : 'Nerelevantní (nejedná se o první luxaci).',
    evidenceIds: ['balcarek_2014_piss', 'esska_2024_part2'],
  });

  // Rule 4: PPI / PPS vs. Pain without objective instability
  const isRefractorySubjectiveInstability =
    !isAcuteEmergencyHalt &&
    !hasDisplacedOcf &&
    !isRecurrentOrHabitual &&
    (isSubluxationOrSubjective || phenotype.phenotypeId === 'revision_instability') &&
    !isIsolatedPain &&
    !rehabEffective &&
    rehabFailed &&
    clinical.apprehensionTest === 'positive';

  ruleTrace.push({
    ruleId: 'R4_SUBJECTIVE_INSTABILITY',
    titleCs: 'Pravidlo 4: Odlišení OPI od PPI a PPS (Dejour 2025)',
    triggered:
      !isAcuteEmergencyHalt &&
      (isSubluxationOrSubjective || isPainWithoutInstabilityPattern) &&
      !hasDisplacedOcf,
    conditionSummaryCs:
      'Morfologická dysplazie na MRI bez luxace a pozitivity apprehension testu znamená PPI či PPS, nikoli objektivní instabilitu (OPI).',
    outcomeCs: isIsolatedPain
      ? 'PPI/PPS bez prokázané OPI – neindikovat stabilizaci MPFL, preferovat cílenou RHB.'
      : isPainWithoutInstabilityPattern && clinical.apprehensionTest === 'not_examined'
      ? 'Apprehension test nebyl vyšetřen – doplnit vyšetření před vyloučením objektivity instability; zatím konzervativní postup.'
      : rehabEffective
      ? 'Rehabilitace měla dobrý klinický efekt – pokračovat konzervativně.'
      : isRefractorySubjectiveInstability
      ? 'Refrakterní symptomatická instabilita po neefektivní RHB s pozitivním apprehension testem – indikována operační stabilizace.'
      : 'Doporučen primární 3–6měsíční cyklus strukturované fyzioterapie před zvažováním operace.',
    evidenceIds: ['dejour_2025_current', 'fulkerson_1990_amz'],
  });

  // Rule 5: Skeletal immaturity protection
  ruleTrace.push({
    ruleId: 'R5_PHYSEAL_PROTECTION',
    titleCs: 'Pravidlo 5: Ochrana otevřených či neověřených růstových plotének',
    triggered: anamnesis.physealStatus === 'open' || anamnesis.physealStatus === 'unknown',
    conditionSummaryCs:
      anamnesis.physealStatus === 'open'
        ? 'Růstové ploténky jsou otevřené.'
        : anamnesis.physealStatus === 'unknown'
        ? 'Stav růstových plotének je neznámý.'
        : 'Růstové ploténky jsou uzavřené.',
    outcomeCs:
      anamnesis.physealStatus === 'open'
        ? 'Kontraindikovány kostní osteotomie TT a trochleoplastika; volba fyze šetřící MPFL a případné měkkotkáňové či růstem řízené korekce.'
        : anamnesis.physealStatus === 'unknown'
        ? 'Kostní výkony podmíněny RTG/MRI ověřením uzávěru fýz.'
        : 'Růstové ploténky jsou uzavírající se či uzavřené.',
    evidenceIds: ['nelitz_2013_pediatric', 'doyle_2025_pediatric_mpfl', 'esska_2024_part2'],
  });

  if (isAcuteEmergencyHalt) {
    strategy = 'urgent_acute_evaluation';
    strategyLabelCs = 'PŘERUŠENÍ ELEKTIVNÍHO ALGORITMU – Akutní ortopedické vyšetření';
    urgencyLabelCs = 'URGENTNÍ PŘERUŠENÍ – elektivní stabilizace pozastavena';
    summaryCs = `${urgentTriage.bannerSummaryCs} Nutné akutní kroky: ${urgentTriage.detectedConditions
      .map((c) => c.immediateActionCs)
      .join(' ')}`;
  } else if (hasDisplacedOcf) {
    strategy = 'surgical_urgent_osteochondral';
    strategyLabelCs = 'Urgentní ortopedické vyšetření & časná refixace OCF';
    urgencyLabelCs = 'URGENTNÍ STAV – elektivní kostní algoritmus přerušen';
    summaryCs =
      'Dislokovaný osteochondrální fragment přerušuje elektivní kostní plánování a vyžaduje akutní ortopedické vyšetření s časnou revizí a refixací či biologickou obnovou defektu (ESSKA 2024 Part 2) společně s rekonstrukcí MPFL.';
  } else if (isRecurrentOrHabitual) {
    strategy = 'surgical_indicated';
    strategyLabelCs = 'Operační léčba indikována';
    urgencyLabelCs = 'Plánovaný elektivní operační výkon';
    summaryCs =
      anamnesis.physealStatus === 'open'
        ? `${phenotype.labelCs} při otevřených růstových ploténkách vyžaduje fyze šetřící rekonstrukci MPFL bez porušení růstových chrupavek.`
        : `${phenotype.labelCs} je indikována k personalizované stabilizaci („menu à la carte“) cílené na přítomné anatomické odchylky.`;
    if (!rehabFailed && !rehabEffective) {
      clinicalAlertsCs.push(
        'Do termínu operace zahájit strukturovanou předoperační fyzioterapii (ESSKA 2024 Part 2).'
      );
    }
  } else if (isRefractorySubjectiveInstability) {
    strategy = 'surgical_indicated';
    strategyLabelCs = 'Operační léčba indikována (po selhání RHB)';
    urgencyLabelCs = 'Plánovaný elektivní operační výkon';
    summaryCs =
      'Symptomatická instabilita s pozitivním apprehension testem nereagující na strukturovanou fyzioterapii je indikována ke stabilizačnímu výkonu.';
  } else if (isHighRiskFirstTime) {
    strategy = 'surgical_consider_high_risk';
    strategyLabelCs = 'Zvážit časnou operační stabilizaci (vysoce riziková 1. luxace)';
    urgencyLabelCs = 'Individuální konzultace s pacientem';
    summaryCs = riskStratification.pissEnabled && riskStratification.pissScore >= 4
      ? `Po první luxaci bez osteochondrálního fragmentu zůstává základem rehabilitace, avšak validované PISS skóre (${riskStratification.pissScore}/7, Balcarek 2014) a konsenzus ESSKA 2024 odůvodňují individuální diskusi o časné rekonstrukci MPFL s důrazem na riziko reluxace oproti operační morbiditě.`
      : `První luxace s výraznou sportovní zátěží a funkčním omezením při otevřeném postoji pacienta k časné operaci opravňuje individuální konzultaci primární rekonstrukce MPFL oproti izolované rehabilitaci (ESSKA 2024 Part 2 – observační/konsenzuální opora bez RCT jistoty).`;
  } else {
    strategy = 'conservative_primary';
    strategyLabelCs = 'Primární konzervativní léčba';
    urgencyLabelCs = 'Zahájit strukturovanou rehabilitaci';
    summaryCs =
      phenotype.phenotypeId === 'potential_patellar_instability'
        ? 'Potential patellar instability (PPI) bez dokumentované luxace a bez pozitivity apprehension testu se léčí primárně konzervativně strukturovanou rehabilitací (samotná morfologická dysplazie na MRI neindikuje operaci MPFL).'
        : isIsolatedPain
        ? 'Painful patellar syndrome (PPS) bez objektivní instability a s negativním apprehension testem – stabilizační operace MPFL není indikována (Dejour 2025). Základem je cílená fyzioterapie.'
        : isPainWithoutInstabilityPattern && clinical.apprehensionTest === 'not_examined'
        ? 'Předběžně konzervativní postup; apprehension test nebyl vyšetřen a je nutné jej doplnit pro spolehlivé vyloučení objektivity instability.'
        : isHighRiskFirstTimeBase && patientPreference === 'prefers_conservative'
        ? 'Přes přítomné rizikové faktory první luxace není operace automatická – v souladu s preferencí pacienta je zahájen strukturovaný konzervativní protokol s jasnými kritérii pro případné přehodnocení.'
        : rehabEffective
        ? 'Dosavadní rehabilitace přinesla klinický efekt – pokračovat v cíleném konzervativním programu.'
        : 'První nekomplikovaná luxace nebo dosud nerehabilitovaná subluxace bez dislokovaného OCF se léčí primárně konzervativně strukturovanou fyzioterapií (ESSKA 2024 Part 2).';
  }

  const isSurgicalStrategy =
    strategy !== 'conservative_primary' && strategy !== 'urgent_acute_evaluation';
  const conditionalPlan = evaluateConditionalDiagnostics(patientCase, isSurgicalStrategy);

  if (isSurgicalStrategy && passiveTiltStatus === 'not_examined') {
    diagnosticWorkupGapsCs.push(
      'Pasivní korigovatelnost laterálního tiltu nebyla vyšetřena – před operací ověřit pro posouzení indikace laterálního retinakulárního prodloužení.'
    );
  }
  if (
    conditionalPlan.coronalValgus.showMldfaMpta &&
    (imaging.mldfaDeg === null || imaging.mldfaDeg === undefined) &&
    (imaging.mptaDeg === null || imaging.mptaDeg === undefined)
  ) {
    diagnosticWorkupGapsCs.push(
      'Při zvažování osové korekce valgozity (HKA > 5°) doplnit mLDFA a MPTA k rozlišení femorální vs. tibiální deformity.'
    );
  }
  if (
    isSurgicalStrategy &&
    (!imaging.mpflStatus ||
      imaging.mpflStatus === 'not_evaluated' ||
      !imaging.chondralLesionStatus ||
      imaging.chondralLesionStatus === 'not_evaluated' ||
      !imaging.pfOsteoarthritisStatus ||
      imaging.pfOsteoarthritisStatus === 'not_evaluated')
  ) {
    diagnosticWorkupGapsCs.push(
      'Strukturované MRI hodnocení (stav MPFL, chondrální léze, PF artróza) není kompletní – nedostupnost vyšetření nelze interpretovat jako normální nález.'
    );
  }
  if (
    spe === null &&
    ((cdi !== null && cdi > 1.2) ||
      clinical.jSign === 'marked' ||
      clinical.jSign === 'mild' ||
      imaging.suspectedInsufficientEngagement)
  ) {
    diagnosticWorkupGapsCs.push(
      'Při patella alta (CDI > 1,20), pozitivním J-signu či podezření na poruchu engagementu doporučeno doplnit sagitální patelofemorální engagement (SPE, norma ≥ 0,45) k funkčnímu zhodnocení před a po případné distalizaci (Pintore 2026).'
    );
  }

  const hasAdvancedPfOa =
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    (imaging.pfOsteoarthritisStatus === 'present' &&
      (imaging.pfOaSeverity === 'iwano_3' ||
        imaging.pfOaSeverity === 'iwano_4' ||
        !imaging.pfOaSeverity));
  if (hasAdvancedPfOa) {
    clinicalAlertsCs.push(
      'Významná patelofemorální artróza kontraindikuje trochleoplastiku a omezuje předvídatelnost osteotomií.'
    );
  }

  if (anamnesis.age !== undefined && anamnesis.age <= 14 && anamnesis.physealStatus === 'closed') {
    clinicalAlertsCs.push(
      'Nekonzistence zadání: u věku ≤ 14 let bývají růstové ploténky ještě otevřené – ověřte fyzární status na RTG!'
    );
  }

  const { recommendedProcedures, contraindicatedProcedures } = selectSurgicalProcedures(
    patientCase,
    strategy
  );

  const conservativeProtocol = buildConservativeProtocol(patientCase, strategy);

  const therapeuticPlan = buildTherapeuticAlgorithmPlan({
    patientCase,
    phenotype,
    urgentTriage,
    strategy,
    riskStratification,
    recommendedProcedures,
    diagnosticWorkupGapsCs,
    rehabStatus,
    isHighRiskFirstTime,
    isRecurrentOrHabitual,
    isRefractorySubjectiveInstability,
    isIsolatedPain,
  });

  const procedureEvaluations = evaluateAllSurgicalProcedures({
    patientCase,
    phenotype,
    urgentTriage,
    strategy,
    riskStratification,
    rehabStatus,
    isHighRiskFirstTime,
    isRecurrentOrHabitual,
    isRefractorySubjectiveInstability,
    isIsolatedPain,
  });

  const combinedDeformityAssessment = assessCombinedDeformities(
    patientCase,
    strategy
  ).assessment;

  const evidenceSet = new Set<string>();
  ruleTrace.forEach((r) => {
    if (r.triggered) r.evidenceIds.forEach((id) => evidenceSet.add(id));
  });
  recommendedProcedures.forEach((p) => p.evidenceIds.forEach((id) => evidenceSet.add(id)));
  contraindicatedProcedures.forEach((p) => p.evidenceIds.forEach((id) => evidenceSet.add(id)));
  procedureEvaluations.forEach((pe) => {
    if (pe.status === 'supported' || pe.status === 'conditional' || pe.status === 'alternative') {
      pe.evidenceIds.forEach((id) => evidenceSet.add(id));
    }
  });
  combinedDeformityAssessment.interactions.forEach((inter) =>
    inter.evidenceIds.forEach((id) => evidenceSet.add(id))
  );
  conservativeProtocol.evidenceIds.forEach((id) => evidenceSet.add(id));
  therapeuticPlan.tracks.forEach((t) => {
    if (t.status !== 'not_indicated') {
      t.evidenceIds.forEach((id) => evidenceSet.add(id));
    }
  });
  if (therapeuticPlan.osteochondralAssessment.hasLesion) {
    therapeuticPlan.osteochondralAssessment.evidenceIds.forEach((id) => evidenceSet.add(id));
  }
  therapeuticPlan.ambiguousEvidenceAlternatives.forEach((alt) =>
    alt.evidenceIds.forEach((id) => evidenceSet.add(id))
  );

  if (
    (imaging.sulcusAngleDeg !== undefined && imaging.sulcusAngleDeg !== null) ||
    imaging.sulcusAngleUnmeasurable ||
    (imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none')
  ) {
    evidenceSet.add('dejour_2025_mri_v3');
  }
  if (
    (imaging.lateralTrochlearInclinationDeg !== undefined &&
      imaging.lateralTrochlearInclinationDeg !== null) ||
    imaging.ltiUnmeasurable
  ) {
    evidenceSet.add('dejour_2025_mri_v3');
    evidenceSet.add('barbosa_2023_imaging');
  }
  if (
    (imaging.trochlearBumpMm !== undefined && imaging.trochlearBumpMm !== null) ||
    imaging.trochlearDysplasia === 'dejour_B' ||
    imaging.trochlearDysplasia === 'dejour_D'
  ) {
    evidenceSet.add('dejour_2025_mri_v3');
    evidenceSet.add('dandu_2025_mpfl_failure');
  }
  if (clinical.jSign === 'mild' || clinical.jSign === 'marked') {
    evidenceSet.add('pmid_33954219_jsign');
  }
  if (phenotype.phenotypeId === 'first_time_dislocation') {
    evidenceSet.add('huntington_2020_recurrence');
  }
  if (spe !== null) {
    evidenceSet.add('dejour_2021_guidelines');
    evidenceSet.add('pintore_2026_spe_distalization');
  }
  if (validation.ttTgState === 'valid' && imaging.ttTgMm !== null) {
    evidenceSet.add('guevel_2023_tto_mpfl');
  }

  phenotype.sourceEvidenceIds.forEach((id) => evidenceSet.add(id));

  const evaluatedRules = evaluateDecisionRules({
    patientCase,
    pissScore: riskStratification.pissScore,
    isIsolatedPainWithoutInstability: isIsolatedPain,
    hasDisplacedOcf: !isAcuteEmergencyHalt && hasDisplacedOcf,
    isRecurrentOrHabitual,
    isRefractorySubjectiveInstability,
    isHighRiskFirstTime,
  });

  evaluatedRules.forEach((rule) => {
    if (rule.activeInEngine && rule.triggered) {
      rule.evidenceIds.forEach((id) => evidenceSet.add(id));
    }
  });

  const hasCombinedBonyOption = procedureEvaluations.some(
    (pe) =>
      pe.procedureId !== 'mpfl_reconstruction' &&
      pe.procedureId !== 'mpfl_physeal_sparing' &&
      pe.procedureId !== 'mqtfl_reconstruction' &&
      pe.procedureId !== 'ocf_refixation' &&
      pe.procedureId !== 'cartilage_restoration' &&
      (pe.status === 'supported' || pe.status === 'conditional')
  );

  const populationOutcomes: PopulationCohortOutcome[] = [
    {
      cohortId: 'first_time_dislocation',
      titleCs: '1. Výsledky po první luxaci pately',
      relevanceForCurrentCase:
        phenotype.phenotypeId === 'first_time_dislocation' ? 'primary_applicable' : 'not_applicable',
      relevanceLabelCs:
        phenotype.phenotypeId === 'first_time_dislocation'
          ? 'Aktuálně relevantní kohorta'
          : 'Odlišná populace – nepřenášet automaticky',
      clinicalOutcomesSummaryCs:
        phenotype.phenotypeId === 'first_time_dislocation'
          ? hasDisplacedOcf
            ? 'Aktuální případ (1. luxace + dislokovaný OCF): klinická priorita je záchrana chrupavky/fragmentu a stabilizace MPFL pro záchranu funkce kloubu.'
            : isHighRiskFirstTime
            ? `Aktuální případ (1. luxace, PISS ${riskStratification.pissScore}/7): prognostická metaanalýza 17 studií (Huntington 2020: dysplazie OR 4,15; TT–TG OR 2,87; otevřené fýzy OR 2,72; mladší věk OR 2,61; alta OR 2,38) a PISS (Balcarek 2014) umožňují sdílenou úvahu o časné MPFL, 3–6měs. RHB však zůstává plnohodnotnou alternativou (OR nelze sčítat ani převádět na procentuální riziko).`
            : 'Aktuální případ (1. luxace bez OCF): většina pacientů bez masivního rizika dosahuje stabilní funkce strukturovanou rehabilitací; faktory Huntington 2020 (OR 2,38–4,15) ani PISS automaticky neindikují operaci.'
          : 'Tato kohorta hodnotí přirozený průběh po 1. luxaci (Huntington 2020, Balcarek 2014 PISS); u chronické recidivující nebo revizní instability se její OR ani PISS nepoužívají.',
      applicableRiskFactorsCs: [
        'Trochleární dysplazie (OR 4,15, Huntington 2020)',
        'Zvýšené TT–TG (OR 2,87, Huntington 2020)',
        'Otevřené fýzy (OR 2,72) & mladší věk (OR 2,61)',
        'Patella alta (OR 2,38) & PISS (Balcarek 2014)',
      ],
      evidenceBasisLabelCs:
        'Metaanalýza 17 studií po 1. luxaci (Huntington 2020 – Level III) + prospektivní kohorta PISS (Balcarek 2014 – Level II) + expertní konsenzus ESSKA 2024 Part 2 (OR nesčítat/nenásobit).',
      nonTransferWarningCs:
        'OR z metaanalýzy 1. luxace (Huntington 2020) nevyjadřují absolutní pravděpodobnost v procentech, nesčítají se a nelze je přenášet do indikace kostních korekcí ani zaměňovat s výsledky po izolovaném MPFL (kde TT–TG v Dandu 2025 nebylo významné).',
      evidenceIds: ['huntington_2020_recurrence', 'balcarek_2014_piss', 'esska_2024_part2'],
    },
    {
      cohortId: 'isolated_mpfl',
      titleCs: '2. Výsledky po izolované rekonstrukci MPFL',
      relevanceForCurrentCase:
        phenotype.phenotypeId === 'objective_patellar_instability' ||
        phenotype.phenotypeId === 'habitual_or_obligatory_dislocation' ||
        phenotype.phenotypeId === 'revision_instability' ||
        strategy === 'surgical_consider_high_risk' ||
        strategy === 'surgical_urgent_osteochondral'
          ? 'primary_applicable'
          : phenotype.phenotypeId === 'first_time_dislocation'
          ? 'conditional_reference'
          : 'not_applicable',
      relevanceLabelCs:
        phenotype.phenotypeId === 'objective_patellar_instability' ||
        phenotype.phenotypeId === 'habitual_or_obligatory_dislocation' ||
        phenotype.phenotypeId === 'revision_instability'
          ? 'Aktuálně relevantní kohorta'
          : phenotype.phenotypeId === 'first_time_dislocation' ||
            strategy === 'surgical_consider_high_risk' ||
            strategy === 'surgical_urgent_osteochondral'
          ? 'Orientační srovnání pro zvažovanou stabilizaci'
          : 'Odlišná populace – nepřenášet automaticky',
      clinicalOutcomesSummaryCs:
        phenotype.phenotypeId === 'revision_instability'
          ? 'Aktuální revizní případ: selhání předchozí izolované stabilizace vyžaduje analýzu technické příčiny (malpozice Schöttleho tunelu, napětí, přehlédnuté faktory jako bump/CDI > 1,3/J-sign) s prioritou klinické stability a funkce.'
          : hasCombinedBonyOption ||
            riskStratification.prognosticStudyContext?.isolatedMpflNeedsThoroughCombinedReview
          ? 'Aktuální případ má faktory vyššího selhání izolované MPFL (Dandu 2025: trochleární dysplazie typu B/D s bumpem OR 3,28, CDI > 1,3 OR 2,72; PMID 33954219: pozitivní J-sign OR 3,04). To vede k důkladnějšímu posouzení potřeby kombinované korekce (nikoliv k její automatické indikaci). Samotné TT–TG v Dandu 2025 nebylo statisticky významné.'
          : 'U objektivní instability bez bumpu, CDI > 1,3 a pozitivního J-signu vykazuje izolovaná anatomická MPFL rekonstrukce dobrou stabilitu s nízkou zátěží; zvýšené TT–TG samo o sobě v Dandu 2025 nepredikovalo její selhání.',
      applicableRiskFactorsCs: [
        'Dejour B/D s bumpem (OR 3,28, Dandu 2025)',
        'CDI > 1,3 (OR 2,72, Dandu 2025)',
        'Pozitivní preoperační J-sign (OR 3,04, PMID 33954219)',
        'TT–TG v Dandu 2025 statisticky nevýznamné',
      ],
      evidenceBasisLabelCs:
        'Metaanalýza Dandu et al. (AJSM 2025 – Level III), studie PMID 33954219 (Level IV) a konsenzus ESSKA 2024 (Level V); bez RCT dokazujících fixní prahy kombinované operace.',
      nonTransferWarningCs:
        'CDI > 1,3, dysplazie s bumpem ani pozitivní J-sign automaticky neindikují kombinovanou operaci (pouze důkladnější posouzení její potřeby); hodnoty OR nelze sčítat, násobit ani převádět na absolutní procentuální riziko.',
      evidenceIds: [
        'dandu_2025_mpfl_failure',
        'pmid_33954219_jsign',
        'esska_2024_part2',
        'dejour_2025_mri_v3',
      ],
    },
    {
      cohortId: 'combined_procedures',
      titleCs: '3. Výsledky po kombinovaných výkonech (MPFL + kostní korekce)',
      relevanceForCurrentCase: hasCombinedBonyOption ? 'primary_applicable' : 'not_applicable',
      relevanceLabelCs: hasCombinedBonyOption
        ? 'Aktuálně relevantní kohorta'
        : 'Odlišná populace – nepřenášet automaticky',
      clinicalOutcomesSummaryCs: hasCombinedBonyOption
        ? 'Aktuální případ zvažuje kombinovanou korekci: prioritou je rovnováha mezi redukcí recidiv a funkcí vůči morbiditě kostních výkonů (artrofibróza, pakloub osteotomie, patella baja, bolest osteosyntézy) – nikoli normalizace radiologických čísel.'
        : 'U tohoto případu není kombinovaný kostní výkon primárně nutný – vyhýbáme se tak zbytečné morbiditě osteotomie či trochleoplastiky.',
      applicableRiskFactorsCs: ['Potvrzená pravá lateralizace TT (TT–PCL)', 'Těžká dysplazie + výrazný J-sign + zachovalá chrupavka', 'Klinický torzní/osový maltracking'],
      evidenceBasisLabelCs:
        'Komparativní nerandomizované přehledy (Aljadaan 2025, Guevel 2023 PMC10722933), observační studie (Pintore 2026, Klasan 2024, Seitlinger 2012 – Level III–IV) a expertní konsenzus (Dejour 2025, ESSKA 2024 – Level V); bez přímých RCT srovnání.',
      nonTransferWarningCs:
        'Výsledky retrospektivních sérií kombinovaných operací nelze zobecňovat na první luxace nebo na izolovaná patologická čísla na CT/MRI bez klinické korelace (J-sign, apprehension, selhání RHB).',
      evidenceIds: ['aljadaan_2025_trochleoplasty', 'guevel_2023_tto_mpfl', 'pintore_2026_spe_distalization', 'klasan_2024_dfo', 'dejour_2021_guidelines'],
    },
  ];

  return {
    rulesDatabaseVersion: RULES_DATABASE_VERSION,
    phenotype,
    urgentTriage,
    strategy,
    strategyLabelCs,
    urgencyLabelCs,
    summaryCs,
    riskStratification,
    anatomicalFactors,
    recommendedProcedures,
    contraindicatedProcedures,
    procedureEvaluations,
    combinedDeformityAssessment,
    diagnosticWorkupGapsCs,
    clinicalAlertsCs,
    conservativeProtocol,
    therapeuticPlan,
    populationOutcomes,
    ruleTrace,
    evaluatedRules,
    referencedEvidenceIds: Array.from(evidenceSet),
  };
}
