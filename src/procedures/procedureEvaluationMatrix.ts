import { validateImagingMeasurements } from '../data/measurementMethodologies';
import { computeAutoDejourV3 } from '../engine/dejourV3';
import {
  ClinicalPhenotypeClassification,
  DejourV3Grade,
  PatientCase,
  ProcedureEvaluationItem,
  ProcedureEvaluationStatus,
  RehabStatus,
  RiskStratification,
  TreatmentStrategy,
  UrgentTriageResult,
} from '../models/clinical';
import { PROCEDURE_CATALOG } from './procedureCatalog';
import { getBonyCorrectionEvidenceMeta } from './bonyCorrectionEvidence';
import { assessCombinedDeformities } from './combinedDeformityAssessor';
import { buildExpandableSurgicalPlan } from './surgicalPlanBuilder';

export const PROCEDURE_STATUS_LABELS: Record<ProcedureEvaluationStatus, string> = {
  supported: 'Podporováno dostupnými nálezy',
  conditional: 'Podmíněně zvažovat',
  alternative: 'Alternativní výkon',
  not_supported: 'Dostupné nálezy výkon nepodporují',
  contraindicated: 'Kontraindikováno',
  insufficient_data: 'Nelze posoudit bez doplnění údajů',
};

export interface ProcedureMatrixInput {
  patientCase: PatientCase;
  phenotype: ClinicalPhenotypeClassification;
  urgentTriage: UrgentTriageResult;
  strategy: TreatmentStrategy;
  riskStratification: RiskStratification;
  rehabStatus: RehabStatus;
  isHighRiskFirstTime: boolean;
  isRecurrentOrHabitual: boolean;
  isRefractorySubjectiveInstability: boolean;
  isIsolatedPain: boolean;
}

function getEffectiveV3(imaging: PatientCase['imaging']): DejourV3Grade | null {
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

function buildItem(
  procedureId: string,
  status: ProcedureEvaluationStatus,
  fields: {
    clinicalCauseCs: string;
    anatomicalCauseCs: string;
    rationaleCs: string;
    missingDataCs?: string | null;
    alternativeCs?: string;
    combinationRoleCs: string;
  },
  patientCase?: PatientCase
): ProcedureEvaluationItem {
  const cat = PROCEDURE_CATALOG[procedureId];
  const bonyMeta = getBonyCorrectionEvidenceMeta(cat.id, patientCase);
  return {
    procedureId: cat.id,
    nameCs: cat.nameCs,
    shortNameCs: cat.shortNameCs,
    category: cat.category,
    status,
    statusLabelCs: PROCEDURE_STATUS_LABELS[status],
    clinicalCauseCs: fields.clinicalCauseCs,
    anatomicalCauseCs: fields.anatomicalCauseCs,
    rationaleCs: fields.rationaleCs,
    missingDataCs: fields.missingDataCs ?? null,
    expectedBenefitMechanismCs:
      cat.expectedBenefitMechanismCs ?? 'Mechanická korekce cíleného patelofemorálního faktoru.',
    mainRisksCs: cat.mainRisksCs ?? cat.pitfallsCs,
    contraindicationsCs: cat.contraindicationsCs,
    alternativeCs: fields.alternativeCs ?? cat.alternativeSummaryCs ?? 'Konzervativní postup.',
    combinationRoleCs: fields.combinationRoleCs,
    evidenceIds: cat.evidenceIds,
    surgicalPlan: patientCase ? buildExpandableSurgicalPlan(cat.id, patientCase) : undefined,
    ...(bonyMeta ?? {}),
  };
}

export function evaluateAllSurgicalProcedures(
  input: ProcedureMatrixInput
): ProcedureEvaluationItem[] {
  const {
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
  } = input;

  const { anamnesis, clinical, imaging } = patientCase;
  const combinedSignals = assessCombinedDeformities(patientCase, strategy).signals;
  const overlapMedialReasons: string[] = [];
  if (combinedSignals.shouldDeferMedialTtoToDddfo) {
    overlapMedialReasons.push('derotační DFO měnící TT–TG');
  }
  if (combinedSignals.shouldDeferMedialTtoToTrochleoplasty) {
    overlapMedialReasons.push('trochleoplastika měnící polohu žlábku');
  }
  if (combinedSignals.shouldDeferMedialTtoToValgus) {
    overlapMedialReasons.push('osová varizační korekce snižující laterální tah');
  }
  const hasOverlappingMedialDeferral = overlapMedialReasons.length > 0;
  const buildForCase = (
    procedureId: string,
    status: ProcedureEvaluationStatus,
    fields: {
      clinicalCauseCs: string;
      anatomicalCauseCs: string;
      rationaleCs: string;
      missingDataCs?: string | null;
      alternativeCs?: string;
      combinationRoleCs: string;
    }
  ) => buildItem(procedureId, status, fields, patientCase);
  const validation = validateImagingMeasurements(imaging);
  const autoV3 = computeAutoDejourV3(imaging);
  const effectiveV3 = getEffectiveV3(imaging);

  const isImmature = anamnesis.physealStatus === 'open';
  const isClosing = anamnesis.physealStatus === 'closing';
  const isPhysisUnknown = anamnesis.physealStatus === 'unknown';
  const treatAsImmatureForMpfl = isImmature || (isPhysisUnknown && anamnesis.age <= 16);

  const hasAcuteEmergencyHalt = urgentTriage.fullElectiveHalt;
  const hasDisplacedOcf = imaging.osteochondralFracture === 'displaced_fragment';
  const rehabFailed = rehabStatus === 'completed_ineffective';

  const isApprehensionUnexamined = clinical.apprehensionTest === 'not_examined';
  const isSubjectiveAwaitingWorkup =
    (anamnesis.dislocationPattern === 'pain_without_instability' ||
      anamnesis.dislocationPattern === 'recurrent_subluxation' ||
      anamnesis.dislocationPattern === 'subjective_instability') &&
    isApprehensionUnexamined &&
    !isRecurrentOrHabitual;

  const hasPainOnly =
    !isSubjectiveAwaitingWorkup &&
    (isIsolatedPain ||
      (anamnesis.dislocationPattern === 'pain_without_instability' &&
        clinical.apprehensionTest !== 'positive'));

  // Clinical eligibility for instability stabilization (NEVER driven by numeric thresholds alone!)
  const hasConfirmedSurgicalInstability =
    !hasAcuteEmergencyHalt &&
    !hasPainOnly &&
    (isRecurrentOrHabitual || isRefractorySubjectiveInstability);
  const isFirstDislocationConditional =
    !hasAcuteEmergencyHalt &&
    !hasDisplacedOcf &&
    phenotype.phenotypeId === 'first_time_dislocation' &&
    isHighRiskFirstTime;
  const isFirstDislocationConservative =
    !hasAcuteEmergencyHalt &&
    !hasDisplacedOcf &&
    phenotype.phenotypeId === 'first_time_dislocation' &&
    !isHighRiskFirstTime;

  const clinicalInstabilitySummary = hasAcuteEmergencyHalt
    ? `Akutní urgentní stav (${urgentTriage.detectedConditions.map((c) => c.labelCs).join(', ')})`
    : hasDisplacedOcf
    ? `${phenotype.labelCs} + dislokovaný OCF`
    : hasPainOnly
    ? `${phenotype.labelCs} – bolest bez objektivní instability`
    : isSubjectiveAwaitingWorkup
    ? `${phenotype.labelCs} (apprehension test nevyšetřen)`
    : hasConfirmedSurgicalInstability
    ? `${phenotype.labelCs} (objektivní / refrakterní klinická instabilita)`
    : isFirstDislocationConditional
    ? `První luxace s vysokým rizikem či preferencí časné stabilizace`
    : isFirstDislocationConservative
    ? 'První nekomplikovaná luxace (primárně konzervativní indikace)'
    : `${phenotype.labelCs} (rehabilitace probíhá / efektivní)`;

  // Parsed valid anatomical values
  const cdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const spe = validation.speState === 'valid' ? imaging.speRatio ?? null : null;
  const ttTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgMod = imaging.ttTgModality ?? null;
  const ttPcl = imaging.ttPclMm ?? null;
  const bump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const tfRot = imaging.tibiofemoralRotationDeg ?? null;
  const ant = imaging.femoralAnteversionDeg ?? null;
  const torsionMethod = imaging.torsionMeasurementMethod ?? 'not_specified';
  const tibTor = imaging.externalTibialTorsionDeg ?? null;
  const valgus = imaging.mechanicalValgusDeg ?? null;
  const mldfa = imaging.mldfaDeg ?? null;
  const mpta = imaging.mptaDeg ?? null;

  const grooveMedialized = imaging.trochlearGrooveMedialization === 'present';
  const highTfRotation = tfRot !== null && tfRot > 10;

  const ttTgPathoThresh = ttTgMod === 'mri' ? 15 : 20;
  const ttTgBorderThresh = ttTgMod === 'mri' ? 13 : 17;
  const isTtTgPatho = ttTgMod !== null && ttTg !== null && ttTg >= ttTgPathoThresh;
  const isTtTgBorder =
    ttTgMod !== null && ttTg !== null && ttTg >= ttTgBorderThresh && ttTg < ttTgPathoThresh;
  const ttTgEtiologyAssessed =
    ttPcl !== null ||
    (Boolean(imaging.trochlearGrooveMedialization) &&
      imaging.trochlearGrooveMedialization !== 'not_assessed') ||
    tfRot !== null;
  const isTtTgConfounded =
    isTtTgPatho &&
    ((ttPcl !== null && ttPcl < 21) || grooveMedialized || highTfRotation);
  const isTrueTtTgPatho = isTtTgPatho && !isTtTgConfounded && ttTgEtiologyAssessed;
  const isTtTgUnverifiedCause = isTtTgPatho && !isTtTgConfounded && !ttTgEtiologyAssessed;

  const isPatellaBaja = cdi !== null && cdi < 0.8;
  const isCdiNormalOrLow = cdi !== null && cdi <= 1.2;
  const isCdiSevereAlta = cdi !== null && cdi >= 1.3;
  const isCdiModerateAlta = cdi !== null && cdi > 1.2 && cdi < 1.3;
  const isSpeImpaired = spe !== null && spe < 0.45;
  const needsDistalization =
    isCdiSevereAlta || (isCdiModerateAlta && (clinical.jSign === 'marked' || (isSpeImpaired && clinical.jSign !== 'absent')));

  const hasAnyChondropathy =
    imaging.cartilageStatus === 'focal_partial' ||
    imaging.cartilageStatus === 'focal_full_thickness' ||
    imaging.chondralLesionStatus === 'present';
  const hasFullThicknessChondral =
    imaging.cartilageStatus === 'focal_full_thickness' ||
    (imaging.chondralLesionStatus === 'present' &&
      (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4'));
  const hasAdvancedPfOa =
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    (imaging.pfOsteoarthritisStatus === 'present' &&
      (imaging.pfOaSeverity === 'iwano_3' ||
        imaging.pfOaSeverity === 'iwano_4' ||
        !imaging.pfOaSeverity));
  const hasMedialOnlyChondropathy =
    imaging.chondralLesionStatus === 'present' &&
    imaging.chondralLocation === 'patella_medial_odd';
  const hasCentralOrBipolarChondropathy =
    imaging.chondralLesionStatus === 'present' &&
    (imaging.chondralLocation === 'patella_central' ||
      imaging.chondralLocation === 'trochlea_central' ||
      imaging.chondralLocation === 'bipolar');
  const hasTrochlearFullThicknessChondral =
    imaging.chondralLesionStatus === 'present' &&
    (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4') &&
    (imaging.chondralLocation === 'trochlea_central' ||
      imaging.chondralLocation === 'trochlea_lateral' ||
      imaging.chondralLocation === 'bipolar');

  const hasHighGradeDysplasia =
    imaging.trochlearDysplasia === 'dejour_B' ||
    imaging.trochlearDysplasia === 'dejour_D' ||
    effectiveV3 === 'grade_3' ||
    (bump !== null && bump >= 5);
  const hasModerateDysplasia =
    !hasHighGradeDysplasia &&
    (imaging.trochlearDysplasia === 'dejour_C' || effectiveV3 === 'grade_2');
  const hasMildDysplasia =
    !hasHighGradeDysplasia &&
    !hasModerateDysplasia &&
    (imaging.trochlearDysplasia === 'dejour_A' || effectiveV3 === 'grade_1');
  const isTrochleaMissingOrInvalid =
    (imaging.trochlearDysplasia === 'none' &&
      (!imaging.dejourV3Direct || imaging.dejourV3Direct === 'none') &&
      !autoV3.hasAnyMetric) ||
    autoV3.computedGrade === 'out_of_range' ||
    autoV3.computedGrade === 'unclassifiable';

  const valgusClin =
    clinical.clinicalValgusStatus ?? (clinical.suspectedValgus ? 'positive' : 'negative');
  const torsionClin =
    clinical.suspectedTorsionStatus ?? (clinical.suspectedTorsion ? 'positive' : 'negative');
  const passiveTilt =
    clinical.passiveTiltCorrectability ??
    (clinical.lateralRetinaculumTightness ? 'not_correctable' : 'correctable');

  const antSevereThresh =
    torsionMethod === 'waidelich'
      ? 35
      : torsionMethod === 'murphy' || torsionMethod === 'hernandez'
      ? 28
      : 30;
  const antGreyThresh = torsionMethod === 'waidelich' ? 25 : 20;
  const hasClinicalMaltrackingForTorsion =
    torsionClin === 'positive' || clinical.jSign === 'marked' || clinical.jSign === 'mild';

  const isolatedMpflFailurePredictors: string[] = [];
  if (hasHighGradeDysplasia) {
    isolatedMpflFailurePredictors.push(
      imaging.trochlearDysplasia === 'dejour_B' || imaging.trochlearDysplasia === 'dejour_D'
        ? 'Dejour B/D s bumpem (Dandu 2025: OR 3,28)'
        : 'těžká dysplazie / bump ≥ 5 mm (Dandu 2025: OR 3,28)'
    );
  }
  if (cdi !== null && cdi > 1.3) {
    isolatedMpflFailurePredictors.push(`CDI ${cdi.toFixed(2)} > 1,3 (Dandu 2025: OR 2,72)`);
  }
  if (clinical.jSign === 'mild' || clinical.jSign === 'marked') {
    isolatedMpflFailurePredictors.push('pozitivní preoperační J-sign (PMID 33954219: OR 3,04)');
  }

  const uncorrectedBonyDrivers: string[] = [];
  if (hasHighGradeDysplasia) uncorrectedBonyDrivers.push('těžká trochleární dysplazie / bump');
  if (isCdiSevereAlta) uncorrectedBonyDrivers.push(`výrazná patella alta (CDI ${cdi!.toFixed(2)})`);
  if (isTrueTtTgPatho) uncorrectedBonyDrivers.push(`pravá lateralizace TT–TG (${ttTg} mm)`);
  if (ant !== null && ant >= antSevereThresh) uncorrectedBonyDrivers.push(`antetorze femuru ${ant}°`);
  if (tibTor !== null && tibTor >= 40) uncorrectedBonyDrivers.push(`zevní torze tibie ${tibTor}°`);
  if (valgus !== null && valgus > 5) uncorrectedBonyDrivers.push(`HKA valgus ${valgus}°`);

  const hasPriorSurgery =
    Boolean(anamnesis.previousStabilizationSurgery) &&
    anamnesis.previousStabilizationSurgery !== 'none';

  const mpflAnatomicalText =
    imaging.mpflStatus && imaging.mpflStatus !== 'not_evaluated'
      ? `Stav MPFL na MRI: ${
          imaging.mpflStatus === 'intact'
            ? 'intaktní'
            : imaging.mpflStatus === 'sprain_partial'
            ? 'parciální léze'
            : imaging.mpflStatus === 'complete_tear'
            ? 'kompletní ruptura'
            : 'chronická insuficience'
        }`
      : 'Stav MPFL na MRI nehodnocen (posuzuje se klinická stabilita mediálního aparátu)';

  const items: ProcedureEvaluationItem[] = [];

  // 1. Rekonstrukce MPFL
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;
    const hasUncorrectedBony = uncorrectedBonyDrivers.length > 0;
    const hasMpflFailureReviewTriggers = isolatedMpflFailurePredictors.length > 0;
    const isolatedTtTgOnlyWithoutFailurePredictors =
      isTrueTtTgPatho &&
      !hasMpflFailureReviewTriggers &&
      uncorrectedBonyDrivers.length === 1;

    if (hasAcuteEmergencyHalt) {
      status = 'insufficient_data';
      rationaleCs =
        'Elektivní či časná rekonstrukce MPFL je pozastavena do akutního ortopedického vyřešení urgentní komplikace.';
      missingDataCs = 'Akutní ortopedické vyšetření a repozice / vyloučení fraktury či blokády.';
    } else if (hasPainOnly) {
      status = 'contraindicated';
      rationaleCs =
        'U přední bolesti kolene bez objektivní instability a bez pozitivity apprehension testu není rekonstrukce MPFL indikována (Dejour 2025), a to ani při nálezu trochleární dysplazie na MRI.';
    } else if (isImmature) {
      status = 'contraindicated';
      rationaleCs =
        'Standardní anatomická rekonstrukce MPFL s trans-fyzárním nebo metafyzárním femorálním tunelem je u otevřených růstových plotének kontraindikována pro riziko poškození fýzy.';
    } else if (isPhysisUnknown && anamnesis.age <= 16) {
      status = 'insufficient_data';
      rationaleCs =
        'U pacienta ≤ 16 let s neznámým stavem růstových plotének nelze bezpečně schválit standardní trans-epifyzární/metafyzární MPFL tunel bez RTG/MRI verifikace uzávěru fýz.';
      missingDataCs = 'RTG/MRI ověření uzávěru distální femorální růstové ploténky.';
    } else if (isSubjectiveAwaitingWorkup) {
      status = 'insufficient_data';
      rationaleCs =
        'Chybí vyšetření apprehension testu k odlišení objektivní instability (OPI) od potenciální instability či izolovaného bolestivého syndromu.';
      missingDataCs = 'Klinické vyšetření apprehension testu.';
    } else if (hasAdvancedPfOa && (hasConfirmedSurgicalInstability || isFirstDislocationConditional)) {
      status = 'conditional';
      rationaleCs =
        'Pokročilá patelofemorální artróza (Iwano III–IV) výrazně snižuje vhodnost stabilizační rekonstrukce MPFL – zvýšení mediální komprese může zhoršit artrotickou bolest; nutno pečlivě zvážit poměr přínosu a rizika oproti konzervativní léčbě či PF artroplastice.';
    } else if (hasConfirmedSurgicalInstability || (hasDisplacedOcf && !hasPainOnly)) {
      status = 'supported';
      rationaleCs = hasMpflFailureReviewTriggers
        ? `Objektivní instabilita podporuje rekonstrukci MPFL; zároveň jsou přítomny prediktory vyššího selhání izolovaného MPFL (${isolatedMpflFailurePredictors.join(
            '; '
          )}). Tyto nálezy vedou k důkladnějšímu posouzení potřeby kombinované korekce${
            hasUncorrectedBony ? ` (${uncorrectedBonyDrivers.join(', ')})` : ''
          }, nikoliv však k její automatické indikaci.`
        : isolatedTtTgOnlyWithoutFailurePredictors
        ? `Objektivní instabilita podporuje rekonstrukci MPFL; systematický přehled PMC10722933 (Guevel 2023) neprokázal významný rozdíl v reluxacích mezi izolovanou MPFLR a MPFLR+TTO ani při TT–TG > 20 mm (s vědomím retrospektivních limitací) a v Dandu 2025 nebylo TT–TG statisticky významné. Bez klinického J-signu může stačit izolovaná MPFL rekonstrukce.`
        : hasUncorrectedBony
        ? `Objektivní instabilita podporuje rekonstrukci MPFL s individuálním posouzením souběžných odchylek (${uncorrectedBonyDrivers.join(
            ', '
          )}) podle klinického korelátu a morbidity případného kombinovaného výkonu.`
        : 'Objektivní instabilita bez závažných nekorigovaných kostních abnormalit a bez prediktorů selhání (CDI > 1,3, bump, pozitivní J-sign) přímo podporuje izolovanou anatomickou rekonstrukci MPFL (rekonstrukce > sutura dle ESSKA 2024).';
    } else if (isFirstDislocationConditional) {
      status = 'conditional';
      rationaleCs =
        'Vysoce riziková první luxace bez OCF – časnou rekonstrukci MPFL lze podmíněně zvážit po sdílené konzultaci s pacientem oproti strukturované rehabilitaci (prognostické faktory Huntington 2020 ani PISS operaci automaticky neindikují).';
    } else {
      status = 'not_supported';
      rationaleCs =
        'U nekomplikované první luxace s nízkým/středním rizikem, při efektivní RHB nebo dosud neabsolvované RHB u subluxace je primární konzervativní léčba.';
    }

    items.push(
      buildForCase('mpfl_reconstruction', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: `${mpflAnatomicalText}; fýzy: ${anamnesis.physealStatus}${
          hasMpflFailureReviewTriggers
            ? `; prediktory MPFL selhání: ${isolatedMpflFailurePredictors.join(', ')}`
            : hasUncorrectedBony
            ? `; kostní faktory: ${uncorrectedBonyDrivers.join(', ')}`
            : '; bez závažných kostních abnormalit'
        }`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs: hasMpflFailureReviewTriggers
          ? `V kombinaci s korekcí pouze při individuální klinické indikaci – nález (${isolatedMpflFailurePredictors.join(
              ', '
            )}) vede k důkladnějšímu posouzení potřeby kombinované korekce, nikoliv k automatické indikaci kostního výkonu.`
          : isolatedTtTgOnlyWithoutFailurePredictors
          ? `Rekonstrukce MPFL možná samostatně nebo s TTO dle klinického korelátu (TT–TG samo o sobě v Dandu 2025 nepredikovalo selhání izolovaného MPFL).`
          : hasUncorrectedBony
          ? `Posoudit v kombinaci s řešením klinicky významných kostních odchylek (${uncorrectedBonyDrivers.join(
              ', '
            )}).`
          : 'Izolovaná rekonstrukce MPFL při objektivní instabilitě bez závažných kostních abnormalit.',
      })
    );
  }

  // 2. Fýzu šetřící rekonstrukce
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (hasAcuteEmergencyHalt) {
      status = 'insufficient_data';
      rationaleCs = 'Odloženo do vyřešení akutního urgentního stavu.';
      missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'contraindicated';
      rationaleCs =
        'Bolest bez objektivní instability není indikací k rekonstrukci MPFL ani u rostoucího skeletu.';
    } else if (anamnesis.physealStatus === 'closed') {
      status = 'not_supported';
      rationaleCs =
        'Růstové ploténky jsou uzavřené – přednost má standardní anatomická rekonstrukce MPFL v Schöttleho bodě.';
    } else if (isSubjectiveAwaitingWorkup) {
      status = 'insufficient_data';
      rationaleCs = 'Chybí vyšetření apprehension testu pro potvrzení objektivity instability.';
      missingDataCs = 'Vyšetření apprehension testu.';
    } else if (isImmature || isClosing || (isPhysisUnknown && anamnesis.age <= 16)) {
      if (hasAdvancedPfOa) {
        status = 'conditional';
        rationaleCs =
          'Pokročilá artróza významně omezuje přínos stabilizace MPFL – posoudit individuálně.';
      } else if (hasConfirmedSurgicalInstability || hasDisplacedOcf) {
        status = treatAsImmatureForMpfl || isClosing ? 'supported' : 'conditional';
        rationaleCs = isPhysisUnknown
          ? 'Při neznámém stavu fýz u věku ≤ 16 let je fyze šetřící epifyzární fixace bezpečnou prioritní volbou do RTG potvrzení uzávěru.'
          : 'Otevřené či uzavírající se růstové ploténky při objektivní instabilitě / OCF vyžadují fyze šetřící rekonstrukci MPFL distálně od distální femorální fýzy (Nelitz 2013), bez porušení růstové chrupavky dospělými kostními výkony.';
      } else if (isFirstDislocationConditional) {
        status = 'conditional';
        rationaleCs =
          'U vysoce rizikové první luxace s otevřenými fýzami lze fyze šetřící MPFL podmíněně zvážit oproti strukturované rehabilitaci.';
      } else {
        status = 'not_supported';
        rationaleCs =
          'U nekomplikované první luxace nebo při efektivní RHB je primární konzervativní léčba.';
      }
    } else {
      status = 'not_supported';
      rationaleCs =
        'Dospělý věk s neznámým statusem fýz nevyžaduje dětskou fyze šetřící modifikaci po potvrzení uzávěru.';
    }

    items.push(
      buildForCase('mpfl_physeal_sparing', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: `Fýzy: ${anamnesis.physealStatus} (${anamnesis.age} let); ${mpflAnatomicalText}`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'Základní mediální stabilizace u otevřených fýz – samostatně nebo v kombinaci s řízeným růstem či refixací OCF (bez dospělých kostních osteotomií).',
      })
    );
  }

  // 3. Rekonstrukce MQTFL
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (hasAcuteEmergencyHalt) {
      status = 'insufficient_data';
      rationaleCs = 'Odloženo do vyřešení akutního urgentního stavu.';
      missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'contraindicated';
      rationaleCs =
        'U bolesti bez objektivní instability není stabilizační rekonstrukce MQTFL indikována.';
    } else if (isSubjectiveAwaitingWorkup) {
      status = 'insufficient_data';
      rationaleCs = 'Chybí potvrzení objektivity instability (apprehension test).';
      missingDataCs = 'Vyšetření apprehension testu.';
    } else if (hasAdvancedPfOa) {
      status = 'conditional';
      rationaleCs =
        'Pokročilá patelofemorální artróza zvyšuje riziko pooperačního přetížení a bolesti i po MQTFL – zvážit pouze výjimečně.';
    } else if (
      hasConfirmedSurgicalInstability ||
      hasDisplacedOcf ||
      isFirstDislocationConditional
    ) {
      status = 'alternative';
      rationaleCs =
        'MQTFL je plnohodnotným alternativním měkkotkáňovým výkonem k MPFL (zejména u malé pately, otevřených fýz nebo při riziku zlomeniny či konfliktu předchozích tunelů v patele).';
    } else {
      status = 'not_supported';
      rationaleCs =
        'Při absenci indikace k operační stabilizaci není MQTFL potřeba.';
    }

    items.push(
      buildForCase('mqtfl_reconstruction', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: `${mpflAnatomicalText}; patelární fixace šetřící kostní tunely`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'Alternativa k rekonstrukci MPFL / fyze šetřící MPFL (samostatně bez kostních abnormalit nebo v kombinaci s jejich korekcí).',
      })
    );
  }

  // 4. Medializační osteotomie tuberositas tibiae (Elmslie–Trillat)
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (isImmature) {
      status = 'contraindicated';
      rationaleCs =
        'Otevřené růstové ploténky apofýzy tuberositas tibiae kontraindikují kostní TTO pro riziko předčasné epifyzeodézy a genu recurvatum.';
    } else if (hasAdvancedPfOa || hasMedialOnlyChondropathy) {
      status = 'contraindicated';
      rationaleCs =
        'Mediální či pokročilá difuzní patelofemorální artróza je kontraindikací čisté medializace TT pro přetížení poškozeného mediálního kompartmentu.';
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Elektivní TTO je přerušena akutním urgentním stavem.'
        : 'Při akutním dislokovaném OCF má přednost časná refixace fragmentu + MPFL; elektivní kostní realignace se odkládá.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'not_supported';
      rationaleCs =
        'U izolované bolesti bez objektivní instability není prostá medializace TT indikována (při laterální chondropatii po selhání RHB se případně zvažuje Fulkersonova AMZ).';
    } else if (isPhysisUnknown && hasConfirmedSurgicalInstability) {
      status = 'insufficient_data';
      rationaleCs =
        'Stav růstových plotének je neznámý – před kostní osteotomií TT je nutné ověřit uzávěr fýz.';
      missingDataCs = 'RTG/MRI potvrzení uzávěru apofyzární a fyzárních linií.';
    } else if (
      hasConfirmedSurgicalInstability &&
      (validation.ttTgState === 'missing' ||
        validation.ttTgState === 'out_of_range' ||
        (ttTg !== null && ttTgMod === null))
    ) {
      status = 'insufficient_data';
      rationaleCs =
        ttTg !== null && ttTgMod === null
          ? 'Pro posouzení prahu TT–TG chybí povinný výběr modality CT vs. MRI.'
          : 'Chybí validní měření TT–TG (CT nebo MRI) nutné k rozhodnutí o medializaci TT.';
      missingDataCs =
        ttTg !== null && ttTgMod === null
          ? 'Výběr modality TT–TG (CT nebo MRI).'
          : 'Validní měření TT–TG na CT nebo MRI.';
    } else if (!hasConfirmedSurgicalInstability) {
      status = isTtTgPatho && isFirstDislocationConditional ? 'conditional' : 'not_supported';
      rationaleCs =
        status === 'conditional'
          ? 'TT–TG > 20 mm na CT (či ≥ 15 mm na MRI) samo o sobě u první luxace neindikuje TTO; řeší se nejprve konzervativně či MPFL dle preference.'
          : 'TT–TG > 20 mm na CT (či ≥ 15 mm na MRI) bez klinické indikace operační stabilizace nesmí automaticky znamenat osteotomii TT.';
    } else if (isTtTgUnverifiedCause) {
      status = 'insufficient_data';
      rationaleCs = `Naměřené ${ttTgMod!.toUpperCase()} TT–TG (${ttTg} mm) samo o sobě nesmí automaticky znamenat osteotomii – nebyla ověřena jeho anatomická příčina (TT–PCL, medializace žlábku, tibiofemorální rotace).`;
      missingDataCs = 'Doplnit TT–PCL, posouzení medializace žlábku a tibiofemorální rotaci.';
    } else if (isTrueTtTgPatho) {
      if (isClosing) {
        status = 'conditional';
        rationaleCs = `Pravá lateralizace TT (${ttTg} mm na ${ttTgMod!.toUpperCase()}) u uzavírajících se fýz – osteotomii TT podmíněně zvážit až po RTG/MRI potvrzení úplného uzávěru apofýzy TT.`;
      } else if (hasOverlappingMedialDeferral) {
        status = 'conditional';
        rationaleCs = `TT–TG (${ttTg} mm na ${ttTgMod!.toUpperCase()}) se překrývá s primární korekcí (${overlapMedialReasons.join(
          ', '
        )}): nesčítat výkony mechanicky – medializaci TT ponechat podmíněně pro riziko nadbytečné mediální korekce.`;
      } else if (needsDistalization) {
        status = 'alternative';
        rationaleCs =
          'Je sice prokázána lateralizace TT, ale při současné patella alta/sníženém SPE je vhodnější kombinovaná TTO (medializace + distalizace), případně Fulkersonova AMZ při chondropatii.';
      } else if (hasAnyChondropathy) {
        status = 'alternative';
        rationaleCs =
          'Při patologickém TT–TG a současné fokální chondropatii má přednost Fulkersonova anteromedializace; čistá medializace je jen alternativou bez odlehčení.';
      } else if (clinical.jSign !== 'marked' && !hasPriorSurgery) {
        status = 'conditional';
        rationaleCs = `Zvýšené ${ttTgMod!.toUpperCase()} TT–TG (${ttTg} mm) je rizikovým faktorem, avšak samo o sobě při nepřítomném či pouze minimálním maltrackingu (bez výrazného J-signu či revize) neprokazuje potřebu medializace – systematický přehled PMC10722933 (Guevel 2023) neprokázal významný rozdíl v reluxacích mezi izolovanou MPFLR a MPFLR+TTO ani nad 20 mm (s vědomím retrospektivního výběrového zkreslení a malých podskupin).`;
      } else {
        status = 'supported';
        rationaleCs = `Potvrzená objektivní instabilita s výrazným klinickým maltrackingem (výrazný J-sign / revize) a pravou lateralizací TT (${ttTg} mm na ${ttTgMod!.toUpperCase()}, potvrzená TT–PCL / bez klamné rotace či medializace žlábku) bez patella alta podporuje medializační TTO s MPFL (komparativní nerandomizovaná data PMC10722933 bez RCT superiority).`;
      }
    } else if (isTtTgConfounded || (isTtTgBorder && clinical.jSign === 'marked')) {
      status = 'conditional';
      rationaleCs = isTtTgConfounded
        ? `Zvýšené TT–TG (${ttTg} mm) je zkresleno jiným driverem (normální TT–PCL, medializace žlábku či TF rotace > 10°) – samotné TT–TG > 20 mm na CT neindikuje slepou medializaci TT; řešit primárně rotaci či trochleu.`
        : `Hraniční TT–TG (${ttTg} mm na ${ttTgMod!.toUpperCase()}) s výrazným J-signem – medializaci TT zvažovat jen individuálně při kombinované či revizní korekci.`;
    } else {
      status = 'not_supported';
      rationaleCs = 'Hodnota TT–TG nevyžaduje kostní medializaci tuberositas tibiae.';
    }

    items.push(
      buildForCase('tto_elmslie_trillat', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs:
          ttTg !== null && ttTgMod
            ? `${ttTgMod.toUpperCase()} TT–TG ${ttTg} mm${ttPcl !== null ? ` · TT–PCL ${ttPcl} mm` : ''}${
                grooveMedialized ? ' · medializace žlábku' : ''
              }${highTfRotation ? ` · TF rotace ${tfRot}°` : ''}`
            : 'TT–TG / modalita nezadáno',
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'V kombinaci s rekonstrukcí MPFL (samostatně bez MPFL nestabilizuje mediální retinakulum).',
      })
    );
  }

  // 5. Distalizační osteotomie tuberositas tibiae
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (isImmature) {
      status = 'contraindicated';
      rationaleCs =
        'Otevřené růstové ploténky kontraindikují distalizaci tuberositas tibiae pro riziko poškození apofýzy.';
    } else if (hasAdvancedPfOa) {
      status = 'contraindicated';
      rationaleCs =
        'Pokročilá patelofemorální artróza (Iwano III–IV) kontraindikuje distalizační osteotomii TT pro riziko nárůstu kontaktních tlaků a progrese artrotické bolesti.';
    } else if (isPatellaBaja) {
      status = 'contraindicated';
      rationaleCs = `Patella baja (CDI ${cdi!.toFixed(2)} < 0,80) je absolutní kontraindikací další distalizace.`;
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Elektivní distalizace je přerušena akutním stavem.'
        : 'Při akutním dislokovaném OCF má přednost časná refixace fragmentu + MPFL.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'not_supported';
      rationaleCs =
        'U přední bolesti bez objektivní instability není distalizace TT pro samotné vysoké CDI ani pro abnormální SPE indikována.';
    } else if (isPhysisUnknown && hasConfirmedSurgicalInstability) {
      status = 'insufficient_data';
      rationaleCs =
        'Neznámý stav růstových plotének – před distalizací TT nutné ověření uzávěru fýz.';
      missingDataCs = 'RTG/MRI ověření uzávěru fýz.';
    } else if (
      hasConfirmedSurgicalInstability &&
      (validation.cdiState === 'missing' || validation.cdiState === 'out_of_range')
    ) {
      status = 'insufficient_data';
      rationaleCs = 'Chybí validní Caton–Deschampsův index (CDI) z bočného snímku / MRI.';
      missingDataCs = 'Validní měření Caton–Deschampsova indexu (CDI).';
    } else if (!hasConfirmedSurgicalInstability) {
      status =
        isCdiSevereAlta && isFirstDislocationConditional
          ? 'conditional'
          : 'not_supported';
      rationaleCs =
        'Samotné překročení prahu CDI nebo abnormální SPE (< 0,45) bez prokázané recidivující či refrakterní klinické instability neindikuje distalizační osteotomii.';
    } else if (isCdiNormalOrLow && isSpeImpaired) {
      if (clinical.jSign === 'marked') {
        status = 'conditional';
        rationaleCs = `Normální CDI (${cdi!.toFixed(
          2
        )} ≤ 1,20) nevylučuje patologický SPE (${spe!.toFixed(
          2
        )} < 0,45); studie Pintore et al. (2026) podporuje SPE pro hodnocení výsledku distalizace, samotné abnormální SPE však neprokazuje samostatnou indikaci – zvažovat pouze vysoce podmíněně při výrazném J-signu.`;
      } else {
        status = 'not_supported';
        rationaleCs = `Normální CDI (${cdi!.toFixed(
          2
        )} ≤ 1,20) nevylučuje abnormální SPE (${spe!.toFixed(
          2
        )} < 0,45), avšak studie Pintore et al. (2026) podporuje SPE k hodnocení výsledku distalizace, nikoli jako samostatnou operační indikaci bez patella alta a výrazného J-signu.`;
      }
    } else if (isCdiModerateAlta && clinical.jSign === 'not_examined' && spe === null) {
      status = 'insufficient_data';
      rationaleCs = `Diagnostická patella alta (CDI ${cdi!.toFixed(
        2
      )} > 1,20) – pro posouzení distalizace chybí vyšetření J-signu a funkčního engagementu SPE.`;
      missingDataCs = 'Vyšetření J-signu a sagitálního MRI engagementu (SPE).';
    } else if (isCdiSevereAlta) {
      const hasClinicalMaltrackingCorrelateForDist =
        clinical.jSign === 'marked' ||
        (isSpeImpaired && (clinical.jSign === 'mild' || hasPriorSurgery)) ||
        hasPriorSurgery;

      if (isClosing) {
        status = 'conditional';
        rationaleCs = `CDI ${cdi!.toFixed(
          2
        )} ≥ 1,30 při uzavírajících se fýzách – distalizaci TT zvažovat až po potvrzení uzávěru tibiální apofýzy.`;
      } else if (isTrueTtTgPatho) {
        status = 'alternative';
        rationaleCs = `Prognostická patella alta (CDI ${cdi!.toFixed(2)} ≥ 1,30) se vyskytuje současně s pravým patologickým TT–TG – v případě klinické potřeby preferována kombinovaná TTO (medializace + distalizace).`;
      } else if (spe !== null && spe >= 0.45) {
        status = 'conditional';
        rationaleCs = `Prognostická hranice CDI ${cdi!.toFixed(2)} ≥ 1,30 (Dandu 2025) je doprovázena zachovaným SPE (${spe.toFixed(2)} ≥ 0,45) – ani CDI > 1,30 automaticky neindikuje distalizaci; postupovat podmíněně jen při výrazném J-signu či selhání MPFL.`;
      } else if (!hasClinicalMaltrackingCorrelateForDist) {
        status = 'conditional';
        rationaleCs = `CDI ${cdi!.toFixed(
          2
        )} ≥ 1,30 je prognostickým rizikovým prahem selhání izolovaného MPFL (Dandu 2025, OR 2,72), nikoli však automatickou indikací distalizace – bez výrazného J-signu či revizního selhání zvážit jen podmíněně oproti izolované MPFL a ověřit SPE (Pintore 2026).`;
      } else {
        status = 'supported';
        rationaleCs = `Prognostická patella alta (CDI ${cdi!.toFixed(2)} ≥ 1,30, Dandu 2025)${
          spe !== null ? ` · SPE ${spe.toFixed(2)}` : ''
        } s výrazným klinickým maltrackingem (J-sign / revize) podporuje distalizaci TT s MPFL; SPE dle Pintore et al. (2026) následně kvantifikuje efekt korekce.`;
      }
    } else if (needsDistalization) {
      status = 'conditional';
      rationaleCs = isSpeImpaired
        ? `Diagnostická patella alta (CDI ${cdi!.toFixed(2)} > 1,20) + snížené SPE (${spe!.toFixed(2)} < 0,45) a J-sign: ani diagnostický práh CDI > 1,20 ani SPE (Pintore 2026) samy neindikují operaci – podmíněně zvážit jako doplněk MPFL.`
        : `Diagnostická patella alta (CDI ${cdi!.toFixed(2)} > 1,20) s výrazným J-signem – pod prognostickým prahem > 1,30 (Dandu 2025) zvažovat distalizaci výhradně podmíněně a posoudit SPE.`;
    } else {
      status = 'not_supported';
      rationaleCs = 'Normální výška pately (CDI i SPE) bez indikace ke kostní distalizaci.';
    }

    items.push(
      buildForCase('tto_distalization', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs:
          cdi !== null
            ? `CDI ${cdi.toFixed(2)}${spe !== null ? ` · SPE ${spe.toFixed(2)}` : ''} · J-sign: ${clinical.jSign}`
            : 'CDI nezadáno',
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'V kombinaci s rekonstrukcí MPFL (případně jako součást kombinované TTO s medializací).',
      })
    );
  }

  // 6. Kombinovaná osteotomie (medializace + distalizace TT)
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (isImmature) {
      status = 'contraindicated';
      rationaleCs = 'Otevřené růstové ploténky kontraindikují kombinovanou kostní osteotomii TT.';
    } else if (isPatellaBaja) {
      status = 'contraindicated';
      rationaleCs = 'Patella baja (CDI < 0,80) kontraindikuje distalizační složku kombinované TTO.';
    } else if (hasAdvancedPfOa || hasMedialOnlyChondropathy) {
      status = 'contraindicated';
      rationaleCs = 'Mediální nebo pokročilá difuzní PF artróza kontraindikuje medializační složku TTO.';
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Pozastaveno akutním urgentním stavem.'
        : 'Při akutním OCF má přednost refixace fragmentu + MPFL.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly || !hasConfirmedSurgicalInstability) {
      status = 'not_supported';
      rationaleCs =
        'Kombinovaná dvouplošná TTO vyžaduje klinicky potvrzenou objektivní či refrakterní instabilitu, nikoli pouhé překročení numerických prahů.';
    } else if (
      isPhysisUnknown ||
      validation.cdiState === 'missing' ||
      validation.cdiState === 'out_of_range' ||
      validation.ttTgState === 'missing' ||
      validation.ttTgState === 'out_of_range' ||
      (ttTg !== null && ttTgMod === null) ||
      (isTtTgPatho && !ttTgEtiologyAssessed)
    ) {
      status = 'insufficient_data';
      rationaleCs =
        'Pro posouzení potřeby kombinované osteotomie TT chybí ověření fýz, validní CDI, TT–TG s modalitou nebo potvrzení pravé příčiny TT–TG (TT–PCL / TF rotace).';
      missingDataCs = 'Stav fýz, validní CDI, TT–TG (CT/MRI) a TT–PCL / vyloučení rotace.';
    } else if (isTrueTtTgPatho && (isCdiSevereAlta || needsDistalization)) {
      if (isClosing) {
        status = 'conditional';
        rationaleCs =
          'Uzavírající se fýzy vyžadují potvrzení úplného uzávěru tibiální apofýzy před kombinovanou TTO.';
      } else if (hasOverlappingMedialDeferral) {
        status = 'conditional';
        rationaleCs = `Medializační složka se překrývá s dalším výkonem (${overlapMedialReasons.join(
          ', '
        )}) – kombinovanou TTO zvážit podmíněně bez mechanického sčítání korekcí (zvážit samostatnou distalizaci podle SPE).`;
      } else if (
        isCdiSevereAlta &&
        (spe === null || spe < 0.45) &&
        (clinical.jSign === 'marked' || hasPriorSurgery)
      ) {
        status = hasAnyChondropathy ? 'conditional' : 'supported';
        rationaleCs = hasAnyChondropathy
          ? 'Současná lateralizace TT i patella alta s chondropatií – kombinovaná TTO musí zohlednit lokalizaci léze a případný Fulkersonův ventrální posun.'
          : `Současná klinická instabilita s výrazným maltrackingem, pravá lateralizace TT (${ttTg} mm) a patella alta (CDI ${cdi!.toFixed(2)}) podporuje kombinovanou TTO s MPFL (při vědomí limitací PMC10722933 a bez RCT superiority).`;
      } else {
        status = 'conditional';
        rationaleCs =
          clinical.jSign !== 'marked' && !hasPriorSurgery
            ? `Ač jsou TT–TG (${ttTg} mm) i CDI (${cdi!.toFixed(2)}) zvýšené, nepřítomnost či jen minimální klinický J-sign bez revize neindikuje kombinovanou osteotomii automaticky (PMC10722933, Dandu 2025) – zvážit podmíněně oproti izolované MPFL.`
            : 'Jeden z obou distálních vektorů je hraniční nebo SPE je zachováno – pečlivě zvážit izolovanou medializaci/distalizaci oproti kombinované TTO.';
      }
    } else if (
      (isTtTgConfounded && needsDistalization) ||
      (isTrueTtTgPatho && isCdiModerateAlta)
    ) {
      status = 'conditional';
      rationaleCs =
        'Kombinovaná korekce je podmíněna potvrzením pravého distálního podílu TT–TG oproti torzní vadě a hodnocením SPE.';
    } else {
      status = 'not_supported';
      rationaleCs =
        'Není přítomna současná kombinace pravé lateralizace TT a klinicky významné patella alta.';
    }

    items.push(
      buildForCase('tto_combined_medial_distal', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: `TT–TG ${ttTg !== null && ttTgMod ? `${ttTg} mm (${ttTgMod.toUpperCase()})` : 'nezadáno'} + CDI ${cdi !== null ? cdi.toFixed(2) : 'nezadáno'}`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'Sdílená třídimenzionální distální korekce VŽDY v kombinaci s rekonstrukcí MPFL (případně doplněná o trochleoplastiku dle menu à la carte).',
      })
    );
  }

  // 7. Anteromedializační osteotomie podle Fulkersona
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;
    const missingChondralLocation =
      imaging.chondralLesionStatus === 'present' && !imaging.chondralLocation;

    if (isImmature) {
      status = 'contraindicated';
      rationaleCs = 'Otevřené růstové ploténky kontraindikují Fulkersonovu AMZ osteotomii.';
    } else if (hasAdvancedPfOa || hasMedialOnlyChondropathy) {
      status = 'contraindicated';
      rationaleCs = hasMedialOnlyChondropathy
        ? 'Mediální patelární chondropatie kontraindikuje anteromedializaci (zvyšuje kontaktní tlak na mediální facetu).'
        : 'Pokročilá difuzní PF artróza (Iwano III–IV) kontraindikuje Fulkersonovu AMZ pro nepředvídatelné přetížení zbývající chrupavky.';
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Pozastaveno akutním urgentním stavem.'
        : 'Při akutním OCF má přednost časná refixace fragmentu + MPFL.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (isPhysisUnknown && (hasConfirmedSurgicalInstability || (hasPainOnly && rehabFailed))) {
      status = 'insufficient_data';
      rationaleCs = 'Nutno ověřit uzávěr růstových plotének před zvažováním osteotomie TT.';
      missingDataCs = 'RTG/MRI ověření uzávěru fýz.';
    } else if (
      hasAnyChondropathy &&
      missingChondralLocation &&
      (hasConfirmedSurgicalInstability || (hasPainOnly && rehabFailed))
    ) {
      status = 'insufficient_data';
      rationaleCs =
        'Při přítomné chondrální lézi chybí její lokalizace – před indikací Fulkersonovy AMZ nutno vyloučit mediální či centrální/proximální postižení a zhodnotit kontaktní poměry.';
      missingDataCs = 'Lokalizace chondrální léze na MRI (laterální vs. mediální/centrální/bipolární).';
    } else if (
      hasAnyChondropathy &&
      (hasConfirmedSurgicalInstability || (hasPainOnly && rehabFailed)) &&
      (validation.ttTgState === 'missing' ||
        validation.ttTgState === 'out_of_range' ||
        (ttTg !== null && ttTgMod === null))
    ) {
      status = 'insufficient_data';
      rationaleCs = 'Při chondropatii chybí validní TT–TG (s volbou modality) pro posouzení indikace Fulkersonovy AMZ.';
      missingDataCs = 'Validní měření TT–TG a výběr modality CT/MRI.';
    } else if (hasPainOnly) {
      if (
        rehabFailed &&
        hasAnyChondropathy &&
        !hasCentralOrBipolarChondropathy &&
        !isPatellaBaja &&
        ttTgMod !== null &&
        ttTg !== null &&
        ttTg >= (ttTgMod === 'mri' ? 14 : 18)
      ) {
        status = 'conditional';
        rationaleCs =
          'Refrakterní přední bolest s korelující laterální/distální chondropatií po neefektivní RHB, zachovanými kontaktními poměry a zvýšeným TT–TG – zvážit odlehčující Fulkersonovu AMZ BEZ rekonstrukce MPFL.';
      } else {
        status = 'not_supported';
        rationaleCs = hasCentralOrBipolarChondropathy || isPatellaBaja
          ? 'Centrální/bipolární postižení chrupavky nebo patella baja zhoršuje kontaktní poměry pro odlehčující AMZ.'
          : 'Bez selhání ≥ 6měsíční RHB a korelující laterální/distální chondropatie při zvýšeném TT–TG není AMZ u izolované bolesti indikována.';
      }
    } else if (!hasConfirmedSurgicalInstability) {
      status = 'not_supported';
      rationaleCs =
        'U první nekomplikované luxace nebo efektivní RHB není osteotomie TT indikována.';
    } else if (isTtTgUnverifiedCause && hasAnyChondropathy) {
      status = 'insufficient_data';
      rationaleCs =
        'Při chondropatii a vysokém TT–TG chybí ověření pravé anatomické příčiny TT–TG (TT–PCL / TF rotace).';
      missingDataCs = 'Doplnit TT–PCL, medializaci žlábku a TF rotaci.';
    } else if (isTrueTtTgPatho && hasAnyChondropathy) {
      if (hasCentralOrBipolarChondropathy || isPatellaBaja || isClosing || hasOverlappingMedialDeferral) {
        status = 'conditional';
        rationaleCs = isPatellaBaja
          ? `Patella baja (CDI ${cdi!.toFixed(2)} < 0,80) mění patelofemorální kontaktní poměry – Fulkersonova AMZ může zvýšit proximální/dolní tlak.`
          : hasCentralOrBipolarChondropathy
          ? 'Centrální či bipolární chondrální léze vyžaduje individuální posouzení posunu kontaktní zóny – AMZ jen podmíněně.'
          : hasOverlappingMedialDeferral
          ? `Překrývající se korekce (${overlapMedialReasons.join(
              ', '
            )}): Fulkersonovu AMZ hodnotit podmíněně bez mechanického sčítání mediálního posunu pro riziko nadbytečné korekce.`
          : 'Uzavírající se fýzy – potvrdit uzávěr apofýzy TT před AMZ.';
      } else {
        status = 'supported';
        rationaleCs = `Patologická pravá lateralizace TT (${ttTg} mm) v kombinaci s laterální/distální chondropatií a příznivými kontaktními poměry podporuje Fulkersonovu AMZ k současnému odlehčení laterální facety i korekci osy (spolu s MPFL).`;
      }
    } else if (isTtTgConfounded && hasAnyChondropathy) {
      status = 'conditional';
      rationaleCs =
        'Chondropatie + vysoké TT–TG je přítomno, ale zjištěna torzní či žlábková odchylka – zvažovat až po posouzení CT torzního profilu.';
    } else if (isTrueTtTgPatho) {
      status = 'alternative';
      rationaleCs =
        'Při absenci dokumentované chondropatie je primární prostá medializace (Elmslie–Trillat), Fulkersonova AMZ slouží jako alternativa při suspektním přetížení laterální facety.';
    } else {
      status = 'not_supported';
      rationaleCs = 'TT–TG, lokalizace chrupavky ani kontaktní poměry nepodporují anteromedializaci.';
    }

    items.push(
      buildForCase('tto_fulkerson', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: `${
          ttTg !== null && ttTgMod ? `${ttTgMod.toUpperCase()} TT–TG ${ttTg} mm` : 'TT–TG nezadáno'
        } · chrupavka: ${
          imaging.chondralLocation
            ? `${imaging.chondralLocation}${isPatellaBaja ? ' · patella baja' : ''}`
            : hasAnyChondropathy
            ? 'chondropatie bez určené lokalizace'
            : 'bez chondropatie'
        }`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs: hasPainOnly
          ? 'Samostatný odlehčující výkon bez MPFL (při absenci objektivní instability).'
          : 'V kombinaci s MPFL (a případnou distalizací TT či ošetřením chrupavky).',
      })
    );
  }

  // 8. Sulcus-deepening trochleoplasty
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;
    const hasConfoundingMildBump = bump !== null && bump < 5;
    const hasStrongClinicalTriadForTrochlea =
      clinical.jSign === 'marked' ||
      anamnesis.dislocationPattern === 'habitual_or_fixed' ||
      hasPriorSurgery;

    if (isImmature) {
      status = 'contraindicated';
      rationaleCs =
        'Prohlubující trochleoplastika je u otevřených růstových plotének kontraindikována pro riziko poranění distální femorální fýzy.';
    } else if (hasAdvancedPfOa) {
      status = 'contraindicated';
      rationaleCs =
        'Pokročilá patelofemorální artróza je kontraindikací trochleoplastiky (riziko chondrolýzy a progrese bolesti).';
    } else if (hasTrochlearFullThicknessChondral) {
      status = 'contraindicated';
      rationaleCs =
        'Fokální defekt chrupavky trochley plné tloušťky (ICRS III–IV) kontraindikuje prohlubující trochleoplastiku pro vysoké riziko nekrózy osteochondrálního laloku a chondrolýzy.';
    } else if (hasPainOnly) {
      status = 'contraindicated';
      rationaleCs =
        'U izolované bolesti bez objektivní instability není prohlubující trochleoplastika indikována ani při nálezu těžké dysplazie na MRI.';
    } else if (hasMildDysplasia) {
      status = 'contraindicated';
      rationaleCs =
        'Lehká trochleární dysplazie (Dejour A nebo Dejour 3.0 typ 1 bez centrálního bumpu ≥ 5 mm) není indikací k trochleoplastice.';
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Elektivní trochleoplastika je pozastavena urgentním stavem.'
        : 'Při akutním OCF je elektivní trochleoplastika odložena.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (isPhysisUnknown && hasConfirmedSurgicalInstability) {
      status = 'insufficient_data';
      rationaleCs =
        'Před zvažováním prohlubující trochleoplastiky je nutné potvrdit uzávěr distální femorální fýzy.';
      missingDataCs = 'RTG/MRI ověření uzávěru distální femorální fýzy.';
    } else if (hasConfirmedSurgicalInstability && isTrochleaMissingOrInvalid) {
      status = 'insufficient_data';
      rationaleCs =
        autoV3.computedGrade === 'unclassifiable' || autoV3.computedGrade === 'out_of_range'
          ? 'Měření SA / LTI / bumpu jsou neklasifikovatelná či mimo validní rozsah – nutná kontrola MRI měření.'
          : 'Trochlea nebyla na MRI hodnocena – nelze posoudit indikaci trochleoplastiky.';
      missingDataCs = 'Standardizované MPR MRI hodnocení trochley (SA, LTI, centrální bump / Dejour A–D).';
    } else if (hasConfirmedSurgicalInstability && hasHighGradeDysplasia && clinical.jSign === 'not_examined') {
      status = 'insufficient_data';
      rationaleCs =
        'Při nálezu těžké dysplazie chybí vyšetření J-signu – samotný stupeň dysplazie bez posouzení J-signu nemůže indikovat trochleoplastiku.';
      missingDataCs = 'Klinické vyšetření J-signu (v 0–30° flexi).';
    } else if (!hasConfirmedSurgicalInstability) {
      status = hasHighGradeDysplasia && isFirstDislocationConditional ? 'conditional' : 'not_supported';
      rationaleCs =
        'Samotný vysoký stupeň trochleární dysplazie (ani centrální bump ≥ 5 mm) u první luxace bez objektivní recidivující/habituální instability nesmí automaticky znamenat indikaci trochleoplastiky.';
    } else if (hasHighGradeDysplasia) {
      const enteredDysplasiaLabel =
        bump !== null && bump >= 5
          ? `bump ${bump} mm ≥ 5 mm`
          : effectiveV3 === 'grade_3'
          ? 'Dejour 3.0 typ 3'
          : imaging.trochlearDysplasia.replace('dejour_', 'Dejour ');
      if (isClosing) {
        status = 'conditional';
        rationaleCs =
          'Uzavírající se růstová ploténka vyžaduje potvrzení úplného uzávěru distální femorální fýzy na MRI před případnou trochleoplastikou.';
      } else if (hasConfoundingMildBump || !hasStrongClinicalTriadForTrochlea) {
        status = 'conditional';
        rationaleCs = hasConfoundingMildBump
          ? `${enteredDysplasiaLabel} bez potvrzeného centrálního bumpu ≥ 5 mm (naměřen bump ${bump} mm) neznamená indikaci trochleoplastiky – klasifikace Dejour 3.0 byla validována především diagnosticky, nikoli jako prediktor přínosu operace; zvážit podmíněně oproti MPFL.`
          : `${enteredDysplasiaLabel} bez výrazného J-signu (nebo habituální/revizní instability) neznamená automaticky indikaci trochleoplastiky – klasifikace Dejour 3.0 byla validována diagnosticky, nikoli jako prediktor přínosu trochleoplastiky; zvážit podmíněně s ohledem na chrupavku a invazivitu výkonu.`;
      } else {
        status = 'supported';
        rationaleCs = `Současná objektivní instabilita, výrazný J-sign/habituální průběh (PMID 33954219), zachovalá chrupavka trochley, uzavřené fýzy a těžká dysplazie (${enteredDysplasiaLabel}) podporují trochleoplastiku s MPFL dle komparativních nerandomizovaných studií (Aljadaan 2025; Dejour 3.0 slouží k diagnostické klasifikaci, nikoli jako přímý prediktor přínosu).`;
      }
    } else if (hasModerateDysplasia) {
      status = 'conditional';
      rationaleCs =
        'Střední dysplazie (Dejour C / Dejour 3.0 typ 2 bez bumpu ≥ 5 mm) – trochleoplastiku zvažovat podmíněně při výrazném J-signu, velmi ploché laterální facetě nebo selhání předchozí MPFL.';
    } else {
      status = 'not_supported';
      rationaleCs = 'Bez významné kostěné dysplazie trochley (typ 0 / bez bumpu).';
    }

    items.push(
      buildForCase('trochleoplasty_bereiter_dejour', status, {
        clinicalCauseCs: `${clinicalInstabilitySummary} · J-sign: ${clinical.jSign}`,
        anatomicalCauseCs: `${
          bump !== null
            ? `Centrální bump ${bump} mm${effectiveV3 ? ` · ${effectiveV3.replace('grade_', 'Dejour 3.0 typ ')}` : ''}`
            : effectiveV3
            ? effectiveV3.replace('grade_', 'Dejour 3.0 typ ')
            : imaging.trochlearDysplasia !== 'none'
            ? imaging.trochlearDysplasia.replace('dejour_', 'Dejour typ ')
            : 'Trochlea nehodnocena / bez dysplazie'
        } · fýzy: ${anamnesis.physealStatus}`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'V kombinaci s rekonstrukcí MPFL (observační série a konsenzus Aljadaan 2025; neprovádět jako izolovaný výkon bez mediální stabilizace).',
      })
    );
  }

  // 9. Derotační osteotomie femuru
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;
    const methodLabel =
      torsionMethod === 'not_specified' ? 'CT metodika neuvedena' : `metoda ${torsionMethod}`;

    if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Pozastaveno akutním stavem.'
        : 'Elektivní derotace femuru se při akutním OCF neprovádí.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'not_supported';
      rationaleCs = 'Izolovaná bolest bez objektivní instability neindikuje derotační osteotomii pro samotný nález anteverze.';
    } else if (
      hasConfirmedSurgicalInstability &&
      ant === null &&
      (torsionClin === 'positive' || torsionClin === 'not_examined' || isTtTgConfounded)
    ) {
      status = 'insufficient_data';
      rationaleCs =
        torsionClin === 'not_examined'
          ? 'Klinické vyšetření torze nebylo provedeno – před vyloučením či indikací derotace femuru nutno doplnit vyšetření (a při suspekci CT torzní profil).'
          : 'Klinické podezření na torzní vadu či klamně zvýšené TT–TG vyžaduje doplnění CT měření femorální anteverze včetně uvedení metodiky měření.';
      missingDataCs =
        torsionClin === 'not_examined'
          ? 'Klinické vyšetření torze / CT anteverze femuru.'
          : 'CT měření femorální anteverze a metodika měření (Waidelich/Murphy/Hernandez).';
    } else if (isPhysisUnknown && ant !== null && ant >= antGreyThresh && hasConfirmedSurgicalInstability) {
      status = 'insufficient_data';
      rationaleCs = 'Neznámý stav růstových plotének při zvýšené anteverzi – nutné RTG ověření fýz.';
      missingDataCs = 'RTG ověření uzávěru fýz.';
    } else if (!hasConfirmedSurgicalInstability) {
      status = ant !== null && ant >= antSevereThresh && isFirstDislocationConditional ? 'conditional' : 'not_supported';
      rationaleCs =
        'Zvýšená anteverze bez recidivující/refrakterní klinické instability neindikuje automaticky derotační osteotomii femuru.';
    } else if (hasAdvancedPfOa && ant !== null && ant >= antGreyThresh) {
      status = 'conditional';
      rationaleCs =
        'Pokročilá PF artróza výrazně omezuje přínos invazivní derotační osteotomie femuru – zvážit pouze výjimečně.';
    } else if (ant !== null && ant >= antSevereThresh) {
      if (isImmature || isClosing) {
        status = 'conditional';
        rationaleCs = `Těžká femorální anteverze (${ant}° ≥ ${antSevereThresh}°, ${methodLabel}) při otevřených/uzavírajících se fýzách vyžaduje specializovanou pediatrickou konzultaci k prevenci poškození distální femorální fýzy.`;
      } else if (!hasClinicalMaltrackingForTorsion || torsionMethod === 'not_specified') {
        status = 'conditional';
        rationaleCs =
          torsionMethod === 'not_specified'
            ? `Naměřena zvýšená CT anteverze (${ant}°), avšak bez uvedené metodiky CT měření (Waidelich vs. Murphy/Hernandez se liší až o 10° dle Klasan 2024) – posoudit klinickou relevanci, metodiku a kombinované deformity bez automatické indikace derotační DFO.`
            : `Naměřena zvýšená CT anteverze (${ant}° ≥ ${antSevereThresh}°, ${methodLabel}), avšak bez klinických známek torzního maltrackingu (negativní klinický screening torze i bez J-signu) – derotaci zvažovat pouze podmíněně s ohledem na metodiku měření a ostatní kostní odchylky.`;
        if (torsionMethod === 'not_specified') {
          missingDataCs = 'Doplnit metodiku měření femorální anteverze na CT (Waidelich / Murphy / Hernandez).';
        }
      } else {
        status = 'supported';
        rationaleCs = `Závažná femorální anteverze (${ant}° ≥ ${antSevereThresh}° dle ${methodLabel}) v korelaci s klinickým maltrackingem${
          ttPcl !== null && ttPcl < 21 ? ' (při normálním TT–PCL vysvětlujícím zvýšené TT–TG)' : ''
        } podporuje zevně-derotační DFO v kombinaci s MPFL (Klasan 2024).`;
      }
    } else if (ant !== null && ant >= antGreyThresh) {
      status = 'conditional';
      rationaleCs = `Femorální anteverze ${ant}° (${methodLabel}) spadá do literární šedé zóny (${antGreyThresh}–${
        antSevereThresh - 1
      }°, rozdíl metod Waidelich/Murphy/Hernandez až 10° dle Klasan 2024) – rozhodovat dle klinického maltrackingu, squintingu a koexistujících abnormalit.`;
    } else if (ant !== null) {
      status = 'not_supported';
      rationaleCs = `Femorální anteverze (${ant}° < ${antGreyThresh}°, ${methodLabel}) je v normě – derotační DFO není indikována.`;
    } else {
      status = 'not_supported';
      rationaleCs = 'Klinický screening torze negativní; CT torzní profil neindikován.';
    }

    items.push(
      buildForCase('derotation_dfo', status, {
        clinicalCauseCs: `${clinicalInstabilitySummary} · torze klinicky: ${torsionClin}, J-sign: ${clinical.jSign}`,
        anatomicalCauseCs:
          ant !== null
            ? `Femorální anteverze ${ant}° (${methodLabel})`
            : torsionClin === 'positive'
            ? 'Klinické podezření na torzi (bez CT)'
            : torsionClin === 'not_examined'
            ? 'Torze klinicky nevyšetřena'
            : 'Klinický screening torze negativní',
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'V kombinaci s rekonstrukcí MPFL (přednostně před slepou medializací TT při normálním TT–PCL; u vícečetných abnormalit zohlednit etáž korekce).',
      })
    );
  }

  // 10. Derotační osteotomie tibie
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (isImmature) {
      status = tibTor !== null && tibTor > 30 ? 'contraindicated' : 'not_supported';
      rationaleCs =
        tibTor !== null && tibTor > 30
          ? 'Otevřené růstové ploténky kontraindikují derotační osteotomii proximální tibie před uzávěrem fýz.'
          : 'Otevřené fýzy bez indikace k tibiální derotaci.';
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Pozastaveno akutním stavem.'
        : 'Elektivní derotace tibie se při akutním OCF neprovádí.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'not_supported';
      rationaleCs = 'Izolovaná bolest bez objektivní instability neindikuje derotační osteotomii tibie.';
    } else if (
      hasConfirmedSurgicalInstability &&
      tibTor === null &&
      (torsionClin === 'positive' || torsionClin === 'not_examined' || isTtTgConfounded)
    ) {
      status = 'insufficient_data';
      rationaleCs =
        'Při podezření na torzní vadu či klamně zvýšeném TT–TG chybí CT měření zevní torze tibie.';
      missingDataCs = 'Klinické vyšetření torze / CT měření zevní torze tibie.';
    } else if (isPhysisUnknown && tibTor !== null && tibTor > 30 && hasConfirmedSurgicalInstability) {
      status = 'insufficient_data';
      rationaleCs = 'Nutno ověřit uzávěr růstových plotének před osteotomií tibie.';
      missingDataCs = 'RTG/MRI ověření uzávěru fýz.';
    } else if (!hasConfirmedSurgicalInstability) {
      status = tibTor !== null && tibTor >= 40 && isFirstDislocationConditional ? 'conditional' : 'not_supported';
      rationaleCs =
        'Bez klinicky indikované stabilizační operace se derotační osteotomie tibie neprovádí pouze podle CT čísla.';
    } else if (hasAdvancedPfOa && tibTor !== null && tibTor > 30) {
      status = 'conditional';
      rationaleCs =
        'Pokročilá PF artróza snižuje přínos invazivní tibiální derotace – posoudit individuálně.';
    } else if (tibTor !== null && tibTor >= 40) {
      if (isClosing || !hasClinicalMaltrackingForTorsion) {
        status = 'conditional';
        rationaleCs = isClosing
          ? `Zevní tibiální torze ${tibTor}° ≥ 40° při uzavírajících se fýzách – potvrdit uzávěr proximální tibiální fýzy.`
          : `Zevní torze tibie ${tibTor}° ≥ 40° bez klinického maltrackingu/pozitivního torzního screeningu – derotaci tibie posoudit podmíněně v kontextu ostatních abnormalit.`;
      } else {
        status = 'supported';
        rationaleCs = `Závažná zevní tibiální torze (${tibTor}° ≥ 40°) v korelaci s klinickým maltrackingem při objektivní instabilitě podporuje vnitřně-derotační osteotomii tibie s MPFL (Dickschas 2017).`;
      }
    } else if (tibTor !== null && tibTor > 30) {
      status = 'conditional';
      rationaleCs = `Hraniční až zvýšená zevní torze tibie (${tibTor}° v pásmu 31–39°) – zvážit podmíněně dle klinického maltrackingu, metodiky měření a poměru TT–TG/TT–PCL.`;
    } else if (tibTor !== null) {
      status = 'not_supported';
      rationaleCs = `Zevní tibiální torze (${tibTor}° ≤ 30°) je v fyziologickém rozmezí.`;
    } else {
      status = 'not_supported';
      rationaleCs = 'Klinický screening torze negativní; tibiální derotace neindikována.';
    }

    items.push(
      buildForCase('derotation_tibial', status, {
        clinicalCauseCs: `${clinicalInstabilitySummary} · torze klinicky: ${torsionClin}, J-sign: ${clinical.jSign}`,
        anatomicalCauseCs:
          tibTor !== null
            ? `Zevní torze tibie ${tibTor}°`
            : torsionClin === 'positive'
            ? 'Klinické podezření na torzi (bez CT)'
            : torsionClin === 'not_examined'
            ? 'Torze klinicky nevyšetřena'
            : 'Klinický screening torze negativní',
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'V kombinaci s rekonstrukcí MPFL (případně dle TT–PCL bez zbytečné medializace TT).',
      })
    );
  }

  // 11. Varizační osteotomie distálního femuru
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;
    const isTibialDominantValgus =
      valgus !== null && valgus > 5 && mpta !== null && mpta > 90 && (mldfa === null || mldfa >= 85);
    const isFemoralDominantValgus = valgus !== null && valgus > 5 && mldfa !== null && mldfa < 85;

    if (isImmature) {
      status = valgus !== null && valgus > 5 ? 'contraindicated' : 'not_supported';
      rationaleCs =
        valgus !== null && valgus > 5
          ? 'Otevřené růstové ploténky kontraindikují varizační osteotomii distálního femuru – volit řízený růst (mediální hemiepifyzeodézu).'
          : 'Otevřené fýzy bez indikace k varizační DFO.';
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Pozastaveno akutním stavem.'
        : 'Elektivní varizační osteotomie se při akutním OCF neprovádí.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'not_supported';
      rationaleCs =
        'U bolesti bez objektivní instability není stabilizační varizační DFO primárně indikována.';
    } else if (
      hasConfirmedSurgicalInstability &&
      valgus === null &&
      (valgusClin === 'positive' || valgusClin === 'not_examined')
    ) {
      status = 'insufficient_data';
      rationaleCs =
        valgusClin === 'not_examined'
          ? 'Klinické genu valgum nebylo vyšetřeno – nelze vyloučit koronární malalignitu.'
          : 'Klinické podezření na genu valgum vyžaduje dlouhý RTG snímek DK ve stoje (HKA, mLDFA, MPTA).';
      missingDataCs = 'Klinické vyšetření osy / dlouhý RTG snímek DK (HKA, mLDFA, MPTA).';
    } else if (isPhysisUnknown && valgus !== null && valgus > 5 && hasConfirmedSurgicalInstability) {
      status = 'insufficient_data';
      rationaleCs = 'Nutno ověřit uzávěr růstových plotének pro volbu mezi DFO a řízeným růstem.';
      missingDataCs = 'RTG ověření uzávěru fýz.';
    } else if (!hasConfirmedSurgicalInstability) {
      status = isFemoralDominantValgus && isFirstDislocationConditional ? 'conditional' : 'not_supported';
      rationaleCs =
        'Samotný nález HKA > 5° bez klinické indikace stabilizace neindikuje varizační DFO.';
    } else if (valgus !== null && valgus > 5) {
      if (isTibialDominantValgus) {
        status = 'not_supported';
        rationaleCs = `Valgozita (HKA ${valgus}°) vychází z proximální tibie (MPTA ${mpta}° > 90°, mLDFA ${mldfa ?? 'norma'}°) – místo femorální DFO je indikována varizační osteotomie proximální tibie.`;
      } else if (isFemoralDominantValgus) {
        if (hasAdvancedPfOa || isClosing) {
          status = 'conditional';
          rationaleCs = hasAdvancedPfOa
            ? `Femorální valgozita (HKA ${valgus}°, mLDFA ${mldfa}°) při pokročilé PF artróze – osovou korekci posoudit individuálně vzhledem k opotřebení chrupavky.`
            : `Femorální valgozita (HKA ${valgus}°, mLDFA ${mldfa}°) při uzavírajících se fýzách – potvrdit uzávěr distální femorální fýzy.`;
        } else {
          status = 'supported';
          rationaleCs = `Významná femorální valgozita (HKA ${valgus}° > 5°, mLDFA ${mldfa}° < 85°) při objektivní instabilitě podporuje varizační DFO v kombinaci s MPFL.`;
        }
      } else {
        status = 'insufficient_data';
        rationaleCs = `Naměřeno HKA valgus ${valgus}° > 5°, ale chybí hodnoty mLDFA a MPTA k rozlišení femorální vs. tibiální etáže deformity.`;
        missingDataCs = 'Měření mLDFA a MPTA na dlouhém RTG snímku DK.';
      }
    } else {
      status = 'not_supported';
      rationaleCs = 'Bez významné koronární valgozity (HKA ≤ 5° / klinický screening negativní).';
    }

    items.push(
      buildForCase('varus_dfo', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs:
          valgus !== null
            ? `HKA valgus ${valgus}°${mldfa !== null ? ` · mLDFA ${mldfa}°` : ''}${mpta !== null ? ` · MPTA ${mpta}°` : ''}`
            : valgusClin === 'positive'
            ? 'Klinické genu valgum (bez HKA)'
            : valgusClin === 'not_examined'
            ? 'Genu valgum nevyšetřeno'
            : 'Klinický screening valgozity negativní',
        rationaleCs,
        missingDataCs,
        combinationRoleCs: 'V kombinaci s rekonstrukcí MPFL (korekce koronární osy snižuje Q-úhel).',
      })
    );
  }

  // 12. Řízený růst
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (anamnesis.physealStatus === 'closed') {
      status = 'contraindicated';
      rationaleCs =
        'Růstové ploténky jsou uzavřené – řízený růst (hemiepifyzeodéza) nemá zbývající růstový potenciál.';
    } else if (hasAcuteEmergencyHalt || hasDisplacedOcf) {
      status = hasAcuteEmergencyHalt ? 'insufficient_data' : 'not_supported';
      rationaleCs = hasAcuteEmergencyHalt
        ? 'Pozastaveno akutním stavem.'
        : 'Při akutním OCF má přednost refixace fragmentu + MPFL.';
      if (hasAcuteEmergencyHalt) missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'not_supported';
      rationaleCs = 'U izolované bolesti bez instability se stabilizační hemiepifyzeodéza pro patelární dysplazii neindikuje.';
    } else if (isPhysisUnknown && (valgusClin === 'positive' || (valgus !== null && valgus > 5))) {
      status = 'insufficient_data';
      rationaleCs = 'Stav růstových plotének je neznámý – nutné RTG ověření zbývajícího růstového potenciálu.';
      missingDataCs = 'RTG posouzení otevření růstových plotének.';
    } else if (
      (isImmature || isClosing) &&
      valgus === null &&
      (valgusClin === 'positive' || valgusClin === 'not_examined') &&
      hasConfirmedSurgicalInstability
    ) {
      status = 'insufficient_data';
      rationaleCs =
        valgusClin === 'not_examined'
          ? 'Genu valgum nebylo klinicky vyšetřeno u rostoucího pacienta.'
          : 'Při podezření na valgozitu u otevřených fýz chybí HKA, mLDFA a MPTA na dlouhém snímku DK.';
      missingDataCs = 'Dlouhý RTG snímek DK ve stoje (HKA, mLDFA, MPTA).';
    } else if (isImmature && valgus !== null && valgus > 5 && hasConfirmedSurgicalInstability) {
      status = 'supported';
      rationaleCs = `Otevřené růstové ploténky a objektivní valgozita HKA ${valgus}° > 5° u instability podporují dočasnou mediální hemiepifyzeodézu (dle mLDFA/MPTA na femur či tibii) spolu s fyze šetřící MPFL.`;
    } else if (
      (isImmature || isClosing) &&
      ((valgus !== null && valgus >= 4) || valgusClin === 'positive') &&
      (hasConfirmedSurgicalInstability || isFirstDislocationConditional)
    ) {
      status = 'conditional';
      rationaleCs =
        'Hraniční valgozita či klinická suspekce před uzávěrem fýz – zvážit podle zbývajícího růstového potenciálu a HKA.';
    } else {
      status = 'not_supported';
      rationaleCs = 'Bez významné valgozity či růstového potenciálu vyžadujícího hemiepifyzeodézu.';
    }

    items.push(
      buildForCase('guided_growth_valgus', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: `Fýzy: ${anamnesis.physealStatus} · ${
          valgus !== null ? `HKA valgus ${valgus}°` : valgusClin === 'positive' ? 'klinické valgum' : 'bez valgozity'
        }`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'V kombinaci s fyze šetřící rekonstrukcí MPFL u dětí a adolescentů s otevřenými fýzami.',
      })
    );
  }

  // 13. Selektivní prodloužení laterálního retinakula
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (hasAcuteEmergencyHalt) {
      status = 'insufficient_data';
      rationaleCs = 'Pozastaveno akutním stavem.';
      missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'not_supported';
      rationaleCs =
        'U izolované přední bolesti bez instability není retinakulární prodloužení v kontextu MPFL indikováno (a izolovaný lateral release se nepoužívá).';
    } else if (!hasConfirmedSurgicalInstability && !isFirstDislocationConditional) {
      status = 'not_supported';
      rationaleCs =
        'Laterální retinakulární prodloužení se nikdy neprovádí jako samostatná stabilizační operace (izolovaný lateral release je kontraindikován dle Migliorini 2021).';
    } else if (passiveTilt === 'not_examined') {
      status = 'insufficient_data';
      rationaleCs =
        'Pasivní korigovatelnost laterálního tiltu nebyla vyšetřena – nelze odlišit sekundární patelární tilt od skutečné retinakulární kontraktury.';
      missingDataCs = 'Vyšetření pasivní korigovatelnosti laterálního tiltu.';
    } else if (
      passiveTilt === 'not_correctable' ||
      clinical.patellarGlide === 'fixed_lateral'
    ) {
      status = 'supported';
      rationaleCs =
        'Prokázaná skutečná retinakulární kontraktura (nekorigovatelný pasivní tilt či fixovaná lateralizace pately) podporuje selektivní Z-prodloužení laterálního retinakula výhradně jako doplněk rekonstrukce MPFL (nikoli izolovaný lateral release).';
    } else if (imaging.patellarTiltDeg !== null && imaging.patellarTiltDeg >= 20) {
      status = 'not_supported';
      rationaleCs = `Patelární tilt ${imaging.patellarTiltDeg}° ≥ 20° je pasivně korigovatelný – jde o sekundární důsledek dysplazie či insuficience MPFL, nikoli skutečnou retinakulární kontrakturu; retinakulární uvolnění není indikováno.`;
    } else {
      status = 'not_supported';
      rationaleCs =
        'Pasivní tilt je korigovatelný a bez fixované lateralizace (bez skutečné retinakulární kontraktury) – prodloužení laterálního retinakula není potřebné.';
    }

    items.push(
      buildForCase('lateral_lengthening', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: `Pasivní tilt: ${
          passiveTilt === 'not_correctable'
            ? 'nekorigovatelný (kontraktura LR)'
            : passiveTilt === 'not_examined'
            ? 'nevyšetřeno'
            : 'korigovatelný (bez kontraktury LR)'
        }${imaging.patellarTiltDeg !== null ? ` · CT/MRI tilt ${imaging.patellarTiltDeg}°` : ''} · glide: ${clinical.patellarGlide}`,
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'VŽDY pouze přídatný výkon k rekonstrukci MPFL (izolovaný lateral release se nikdy nepoužívá jako samostatná stabilizační operace!).',
      })
    );
  }

  // 14. Refixace osteochondrálního fragmentu
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;

    if (hasDisplacedOcf) {
      if (imaging.ocfSeverity === 'comminuted') {
        status = 'alternative';
        rationaleCs =
          'U tříštivého fragmentu je přímá osteosyntéza obtížná – alternativou k refixaci je biologická rekonstrukce defektu (AMIC/MACI).';
      } else {
        status = 'supported';
        rationaleCs = `Dislokovaný osteochondrální/chondrální fragment${
          imaging.ocfSizeMm ? ` (${imaging.ocfSizeMm} mm)` : ''
        } podporuje včasnou anatomickou refixaci před prostou exstirpací (ESSKA 2024 Part 2).`;
      }
    } else if (
      anamnesis.dislocationPattern === 'first_time' &&
      clinical.effusion === 'acute_hemarthrosis' &&
      imaging.chondralLesionStatus === 'not_evaluated'
    ) {
      status = 'insufficient_data';
      rationaleCs =
        'Akutní luxace s hemartrem bez hodnocení chrupavky na MRI – nutno vyloučit skrytý dislokovaný OCF fragment.';
      missingDataCs = 'MRI kolene k vyloučení osteochondrálního fragmentu.';
    } else if (imaging.osteochondralFracture === 'small_avulsion') {
      status = 'not_supported';
      rationaleCs =
        'Drobná marginální mediální avulze mimo kloubní plochu nevyžaduje osteosyntézu chrupavky.';
    } else {
      status = 'not_supported';
      rationaleCs = 'Bez dislokovaného osteochondrálního fragmentu.';
    }

    items.push(
      buildForCase('ocf_fixation', status, {
        clinicalCauseCs: hasDisplacedOcf
          ? 'Akutní dislokace či symptomatické volné kloubní těleso'
          : clinicalInstabilitySummary,
        anatomicalCauseCs:
          imaging.osteochondralFracture === 'displaced_fragment'
            ? `Dislokovaný OCF fragment${imaging.ocfSizeMm ? ` (${imaging.ocfSizeMm} mm)` : ''}`
            : imaging.osteochondralFracture === 'small_avulsion'
            ? 'Drobná mediální marginální avulze'
            : 'Bez prokázaného OCF fragmentu',
        rationaleCs,
        missingDataCs,
        combinationRoleCs: hasPainOnly
          ? 'Samostatné ošetření fragmentu bez MPFL při absenci instability a intaktním MPFL.'
          : 'V kombinaci se souběžnou rekonstrukcí MPFL při vzniku luxací pately.',
      })
    );
  }

  // 15. Rekonstrukční výkony na chrupavce
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;
    const area = imaging.chondralSizeCm2 ?? null;

    if (hasAdvancedPfOa) {
      status = 'contraindicated';
      rationaleCs =
        'Pokročilá difuzní patelofemorální artróza (Iwano III–IV) kontraindikuje fokální biologickou obnovu chrupavky (AMIC/MACI/OATS).';
    } else if (
      (hasConfirmedSurgicalInstability || strategy === 'surgical_urgent_osteochondral') &&
      imaging.chondralLesionStatus === 'not_evaluated' &&
      imaging.pfOsteoarthritisStatus === 'not_evaluated' &&
      imaging.cartilageStatus === 'normal'
    ) {
      status = 'insufficient_data';
      rationaleCs =
        'Chrupavka ani PF artróza nebyly na MRI hodnoceny – nelze posoudit potřebu ošetření defektu.';
      missingDataCs = 'MRI hodnocení chrupavky a stupně PF artrózy.';
    } else if (hasDisplacedOcf) {
      status = imaging.ocfSeverity === 'comminuted' || imaging.ocfCharacter === 'pure_chondral'
        ? 'alternative'
        : 'alternative';
      rationaleCs =
        'Biologická obnova chrupavky (AMIC/MACI) je připravenou alternativou pro případ, že dislokovaný fragment nebude technicky refixovatelný.';
    } else if (hasFullThicknessChondral) {
      if (hasPainOnly) {
        status = rehabFailed ? 'conditional' : 'not_supported';
        rationaleCs = rehabFailed
          ? 'Fokální defekt plné tloušťky ICRS III–IV po selhání RHB při bolesti bez instability – zvážit samostatnou biologickou rekonstrukci defektu bez MPFL.'
          : 'U izolované bolesti bez instability nejprve absolvovat strukturovanou RHB před biologickým výkonem na chrupavce.';
      } else if (hasConfirmedSurgicalInstability) {
        status = area !== null && area < 1.0 ? 'conditional' : 'supported';
        rationaleCs =
          area !== null && area < 1.0
            ? `Fokální defekt ICRS III–IV < 1 cm² (${area} cm²) – podmíněně zvážit debridement či mikrofraktury/AMIC současně se stabilizací.`
            : `Fokální defekt chrupavky plné tloušťky (ICRS III–IV${area ? `, ${area} cm²` : ''}) podporuje současnou biologickou obnovu chrupavky při stabilizaci pately.`;
      } else {
        status = 'conditional';
        rationaleCs =
          anamnesis.dislocationPattern === 'first_time' && (area === null || area >= 1.0)
            ? `První luxace s fokálním defektem chrupavky/osteochondrální lézí plné tloušťky (ICRS III–IV${
                area ? `, ${area} cm²` : ', ≥ 1 cm²'
              }) v kontaktní zóně: dle ESSKA 2024 Part 2 zohlednit reparační či biologický rekonstrukční výkon (refixace / AMIC / MACI / OATS) místo prosté exstirpace (časně nebo odloženě).`
            : 'Při defektu ICRS III–IV bez plánované stabilizace posoudit po skončení konzervativní fáze.';
      }
    } else {
      status = 'not_supported';
      rationaleCs = hasAnyChondropathy
        ? 'Povrchová chondropatie ICRS I–II nevyžaduje samostatnou rekonstrukční operaci chrupavky.'
        : 'Bez fokálního defektu chrupavky plné tloušťky.';
    }

    items.push(
      buildForCase('cartilage_restoration', status, {
        clinicalCauseCs: clinicalInstabilitySummary,
        anatomicalCauseCs: hasFullThicknessChondral
          ? `Fokální defekt ICRS III–IV${area ? ` (${area} cm²)` : ''}`
          : hasAdvancedPfOa
          ? 'Pokročilá PF artróza'
          : hasAnyChondropathy
          ? 'Parciální chondropatie ICRS I–II'
          : 'Intaktní chrupavka / nehodnoceno',
        rationaleCs,
        missingDataCs,
        combinationRoleCs: hasPainOnly
          ? 'Samostatně (nebo s odlehčující Fulkersonovou AMZ) bez MPFL při absenci instability.'
          : 'V kombinaci se stabilizací dráhy pately (MPFL / alignment), jinak hrozí přetížení výplně.',
      })
    );
  }

  // 16. Revizní výkony
  {
    let status: ProcedureEvaluationStatus;
    let rationaleCs: string;
    let missingDataCs: string | null = null;
    const rev = patientCase.revisionDiagnostics;
    const revEvaluated =
      Boolean(rev) &&
      ((rev!.femoralTunnelPosition && rev!.femoralTunnelPosition !== 'not_evaluated') ||
        (rev!.graftStatus && rev!.graftStatus !== 'not_evaluated') ||
        (rev!.missedBonyDrivers && rev!.missedBonyDrivers !== 'not_evaluated') ||
        (rev!.priorHardwareConflict && rev!.priorHardwareConflict !== 'not_evaluated'));

    if (!hasPriorSurgery) {
      status = 'not_supported';
      rationaleCs = 'Primární případ bez předchozí stabilizační operace.';
    } else if (hasAcuteEmergencyHalt) {
      status = 'insufficient_data';
      rationaleCs = 'Revizní rozvaha je pozastavena akutním urgentním stavem.';
      missingDataCs = 'Akutní ortopedické vyšetření.';
    } else if (hasPainOnly) {
      status = 'contraindicated';
      rationaleCs =
        'Po předchozí operaci s přední bolestí bez objektivity instability není revizní rekonstrukce MPFL indikována.';
    } else if (!revEvaluated) {
      status = 'insufficient_data';
      rationaleCs =
        'Je přítomna předchozí stabilizační operace, avšak v revizním panelu nebyla vyhodnocena poloha původního femorálního tunelu, stav štěpu ani opomenuté kostní drivery.';
      missingDataCs =
        'Vyhodnocení polohy femorálního tunelu MPFL, stavu štěpu, kolize implantátů a opomenutých kostních driverů.';
    } else if (hasConfirmedSurgicalInstability || hasDisplacedOcf) {
      if (hasAdvancedPfOa) {
        status = 'conditional';
        rationaleCs =
          'Pokročilá patelofemorální artróza významně snižuje předvídatelnost revizní stabilizace – zvážit pouze při dominující mechanické luxaci nad artrotickou bolestí.';
      } else {
        status = 'supported';
        rationaleCs =
          'Recidiva či perzistence objektivity instability po předchozí stabilizaci s vyhodnocenými technickými/kostními příčinami podporuje cílený revizní výkon (korekce tunelu / dvoudobá plastika + řešení opomenutých driverů).';
      }
    } else {
      status = 'conditional';
      rationaleCs =
        'Po předchozí operaci se subjektivními obtížemi bez selhání RHB posoudit revizní výkon až po cílené RHB a došetření příčiny.';
    }

    items.push(
      buildForCase('revision_stabilization', status, {
        clinicalCauseCs: hasPriorSurgery
          ? `Stav po předchozí stabilizaci (${anamnesis.previousStabilizationSurgery}) · ${clinicalInstabilitySummary}`
          : 'Bez předchozí stabilizační operace',
        anatomicalCauseCs: hasPriorSurgery
          ? revEvaluated
            ? [
                rev?.femoralTunnelPosition && rev.femoralTunnelPosition !== 'not_evaluated'
                  ? `tunel: ${rev.femoralTunnelPosition}`
                  : null,
                rev?.graftStatus && rev.graftStatus !== 'not_evaluated'
                  ? `štěp: ${rev.graftStatus}`
                  : null,
                rev?.missedBonyDrivers && rev.missedBonyDrivers !== 'not_evaluated'
                  ? `drivery: ${rev.missedBonyDrivers}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : 'Revizní diagnostika nehodnocena'
          : 'Primární anatomie',
        rationaleCs,
        missingDataCs,
        combinationRoleCs:
          'Vždy komplexní revize: anatomická korekce MPFL/MQTFL + cílené vyřešení přehlédnutých kostních příčin a konfliktu OS materiálu.',
      })
    );
  }

  return items;
}
