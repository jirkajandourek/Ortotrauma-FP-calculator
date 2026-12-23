import { validateImagingMeasurements } from '../data/measurementMethodologies';
import {
  ClinicalPhenotypeClassification,
  DejourV3Grade,
  PatientCase,
  PrognosticStudyContext,
  RecurrenceRiskFactorItem,
  RiskStratification,
  UrgentConditionItem,
  UrgentTriageResult,
} from '../models/clinical';
import { computeAutoDejourV3 } from './dejourV3';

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

function isContralateralPositive(anamnesis: PatientCase['anamnesis']): boolean {
  if (anamnesis.contralateralStatus === 'unknown') return false;
  return anamnesis.contralateralInstability || anamnesis.contralateralStatus === 'yes';
}

function getHyperlaxityStatus(clinical: PatientCase['clinical']) {
  if (clinical.hyperlaxityStatus) return clinical.hyperlaxityStatus;
  return clinical.hyperlaxityBeighton ? 'positive' : 'negative';
}

function getValgusClinicalStatus(clinical: PatientCase['clinical']) {
  if (clinical.clinicalValgusStatus) return clinical.clinicalValgusStatus;
  return clinical.suspectedValgus ? 'positive' : 'negative';
}

function getTorsionClinicalStatus(clinical: PatientCase['clinical']) {
  if (clinical.suspectedTorsionStatus) return clinical.suspectedTorsionStatus;
  return clinical.suspectedTorsion ? 'positive' : 'negative';
}

/**
 * 1. Urgentní screening před elektivním plánováním:
 *    nereponovaná luxace, mechanická blokáda, dislokovaný OCF, suspektní zlomenina,
 *    poranění extenzorového aparátu.
 */
export function evaluateUrgentTriage(patientCase: PatientCase): UrgentTriageResult {
  const { clinical, imaging } = patientCase;
  const detected: UrgentConditionItem[] = [];

  if (clinical.unreducedDislocation) {
    detected.push({
      id: 'unreduced_dislocation',
      labelCs: 'Nereponovaná luxace pately',
      clinicalReasonCs:
        'Patela zůstává luxována mimo trochleární žlábek s rizikem akutního poškození chrupavky a neurovaskulárního útlaku.',
      immediateActionCs:
        'Okamžité akutní ortopedické vyšetření, šetrná repozice pately v analgosedaci, kontrolní RTG a vyloučení OCF.',
    });
  }

  if (clinical.mechanicalBlock) {
    detected.push({
      id: 'mechanical_block',
      labelCs: 'Mechanická blokáda kolene',
      clinicalReasonCs:
        'Mechanická překážka pohybu kolene budí suspekci na interponovaný osteochondrální fragment či jinou nitrokloubní překážku.',
      immediateActionCs:
        'Akutní ortopedické vyšetření a urgentní MRI / artroskopické uvolnění blokády před jakýmkoli elektivním stabilizačním plánem.',
    });
  }

  if (imaging.osteochondralFracture === 'displaced_fragment') {
    detected.push({
      id: 'displaced_osteochondral_fragment',
      labelCs: 'Dislokovaný osteochondrální fragment',
      clinicalReasonCs:
        'Intraartikulární dislokovaný fragment ohrožuje životaschopnost chrupavky a vyžaduje časnou chirurgickou záchranu (ESSKA 2024 Part 2).',
      immediateActionCs:
        'Akutní/časné ortopedické vyšetření a urgentní naplánování refixace či biologické obnovy defektu.',
    });
  }

  if (clinical.suspectedFracture) {
    detected.push({
      id: 'suspected_fracture',
      labelCs: 'Suspektní zlomenina',
      clinicalReasonCs:
        'Klinické podezření na zlomeninu pately, kondylu femuru či proximální tibie vylučuje elektivní stabilizační algoritmus.',
      immediateActionCs:
        'Akutní ortopedické vyšetření, cílené RTG/CT vyšetření a primární traumatologické ošetření zlomeniny.',
    });
  }

  if (clinical.extensorMechanismInjury) {
    detected.push({
      id: 'extensor_mechanism_injury',
      labelCs: 'Poranění extenzorového aparátu',
      clinicalReasonCs:
        'Suspektní ruptura šlachy kvadricepsu či ligamentum patellae s výpadkem aktivní extenze je akutní chirurgická indikace.',
      immediateActionCs:
        'Okamžité akutní ortopedické vyšetření, UZ/MRI extenzorového aparátu a urgentní rekonstrukce kontinuity.',
    });
  }

  const hasAcuteTraumaRedFlag = Boolean(
    clinical.unreducedDislocation ||
      clinical.mechanicalBlock ||
      clinical.suspectedFracture ||
      clinical.extensorMechanismInjury
  );

  const isUrgent = detected.length > 0;
  const electiveAlgorithmInterrupted = isUrgent;
  const fullElectiveHalt = hasAcuteTraumaRedFlag;

  let bannerTitleCs = 'Bez akutní urgentní překážky elektivního hodnocení';
  let bannerSummaryCs =
    'Nebyly zaznamenány red flags vyžadující přerušení elektivního rozhodovacího algoritmu.';

  if (fullElectiveHalt) {
    bannerTitleCs =
      'PŘERUŠENÍ ELEKTIVNÍHO ALGORITMU – Vyžadováno akutní ortopedické vyšetření';
    bannerSummaryCs = `Identifikován akutní urgentní stav (${detected
      .map((d) => d.labelCs.toLowerCase())
      .join(', ')}). Elektivní stabilizační plánování (MPFL, TTO, trochleoplastika, osteotomie) je pozastaveno do vyřešení akutní situace.`;
  } else if (isUrgent) {
    bannerTitleCs =
      'URGENTNÍ STAV – Elektivní kostní algoritmus přerušen (akutní ortopedické vyšetření)';
    bannerSummaryCs =
      'Dislokovaný osteochondrální fragment přerušuje standardní elektivní postup „menu à la carte“ a vyžaduje akutní ortopedické vyšetření k časné refixaci fragmentu (se současnou rekonstrukcí MPFL).';
  }

  return {
    isUrgent,
    electiveAlgorithmInterrupted,
    fullElectiveHalt,
    acuteOrthopedicExamRequired: isUrgent,
    detectedConditions: detected,
    bannerTitleCs,
    bannerSummaryCs,
  };
}

/**
 * 2. Klasifikace klinického fenotypu (Dejour 2025, ESSKA 2024):
 *    - První luxace pately
 *    - Objective patellar instability (OPI)
 *    - Potential patellar instability (PPI)
 *    - Painful patellar syndrome (PPS)
 *    - Habituelní nebo obligátní luxace
 *    - Revizní instabilita
 *
 *    KRITICKÉ PRAVIDLO: Objektivní instabilita (OPI) nesmí být nikdy vyvozena
 *    pouze z morfologické dysplazie na MRI!
 */
export function classifyClinicalPhenotype(
  patientCase: PatientCase
): ClinicalPhenotypeClassification {
  const { anamnesis, clinical, imaging } = patientCase;
  const validation = validateImagingMeasurements(imaging);
  const validCdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const validTtTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const validBump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const ttTgModality = imaging.ttTgModality ?? null;
  const effectiveV3 = getEffectiveV3(imaging);

  const hasImagingMorphologicalDysplasia =
    imaging.trochlearDysplasia !== 'none' ||
    effectiveV3 === 'grade_1' ||
    effectiveV3 === 'grade_2' ||
    effectiveV3 === 'grade_3' ||
    (validBump !== null && validBump >= 5) ||
    (validCdi !== null && validCdi > 1.2) ||
    (ttTgModality !== null &&
      validTtTg !== null &&
      validTtTg >= (ttTgModality === 'mri' ? 15 : 20));

  const hasPriorStabilization =
    Boolean(anamnesis.previousStabilizationSurgery) &&
    anamnesis.previousStabilizationSurgery !== 'none';

  // 1. Revizní instabilita (přetrvávající/recidivující instabilita po předchozí stabilizační operaci)
  if (
    hasPriorStabilization &&
    (anamnesis.dislocationPattern !== 'pain_without_instability' ||
      clinical.apprehensionTest === 'positive')
  ) {
    return {
      phenotypeId: 'revision_instability',
      labelCs: 'Revizní patelární instabilita',
      shortBadgeCs: 'Revizní instabilita',
      rationaleCs:
        'Symptomatická či objektivní instabilita po předchozí stabilizační operaci pately. Vyžaduje cílené revizní zhodnocení polohy MPFL tunelu, stavu štěpu a nekorigovaných kostních driverů.',
      morphologyOnlyWarningCs: null,
      sourceEvidenceIds: ['esska_2024_part1', 'esska_2024_part2', 'dejour_2025_current'],
    };
  }

  // 2. Habituelní nebo obligátní luxace
  if (anamnesis.dislocationPattern === 'habitual_or_fixed') {
    return {
      phenotypeId: 'habitual_or_obligatory_dislocation',
      labelCs: 'Habituelní nebo obligátní luxace pately',
      shortBadgeCs: 'Habituelní / obligátní',
      rationaleCs:
        'Patela luxuje opakovaně při každém cyklu flexe či je fixovaně lateralizována – závažná forma instability vyžadující komplexní uvolnění extenzorového aparátu a stabilizaci.',
      morphologyOnlyWarningCs: null,
      sourceEvidenceIds: ['dejour_2025_current', 'esska_2024_part2'],
    };
  }

  // 3. První luxace pately
  if (anamnesis.dislocationPattern === 'first_time') {
    return {
      phenotypeId: 'first_time_dislocation',
      labelCs: 'První luxace pately',
      shortBadgeCs: 'První luxace',
      rationaleCs:
        'První dokumentovaná epizoda akutní luxace pately. Primární strategií bez dislokovaného OCF je strukturovaná rehabilitace s posouzením individuálního rizika recidivy.',
      morphologyOnlyWarningCs: null,
      sourceEvidenceIds: ['esska_2024_part2', 'balcarek_2014_piss'],
    };
  }

  // 4. Objective patellar instability (OPI) — vyžaduje klinicky dokumentovanou recidivující luxaci
  //    NEBO subluxaci s pozitivním apprehension testem (NIKDY pouze morfologie na MRI).
  const isSubluxationOrSubjective =
    anamnesis.dislocationPattern === 'recurrent_subluxation' ||
    anamnesis.dislocationPattern === 'subjective_instability';

  if (
    anamnesis.dislocationPattern === 'recurrent' ||
    (isSubluxationOrSubjective && clinical.apprehensionTest === 'positive')
  ) {
    return {
      phenotypeId: 'objective_patellar_instability',
      labelCs: 'Objective patellar instability (OPI)',
      shortBadgeCs: 'OPI (objektivní instabilita)',
      rationaleCs:
        anamnesis.dislocationPattern === 'recurrent'
          ? 'Objektivní patelární instabilita prokázaná opakovanými dokumentovanými luxacemi pately v anamnéze (Dejour 2025).'
          : 'Objektivní patelární instabilita potvrzená recidivujícími subluxacemi a pozitivním apprehension testem při klinickém vyšetření.',
      morphologyOnlyWarningCs: null,
      sourceEvidenceIds: ['dejour_2025_current', 'dejour_2021_guidelines', 'esska_2024_part1'],
    };
  }

  // 5 & 6. Potential patellar instability (PPI) vs. Painful patellar syndrome (PPS)
  // Ani jedna kategorie není OPI, i když je na MRI přítomna těžká trochleární dysplazie!
  if (
    isSubluxationOrSubjective &&
    !(anamnesis.dominantSymptom === 'anterior_pain' && clinical.apprehensionTest === 'negative')
  ) {
    return {
      phenotypeId: 'potential_patellar_instability',
      labelCs: 'Potential patellar instability (PPI)',
      shortBadgeCs: 'PPI (potenciální instabilita)',
      rationaleCs:
        clinical.apprehensionTest === 'not_examined'
          ? 'Subjektivní instabilita či subluxace bez dokumentované luxace; apprehension test dosud nebyl vyšetřen – nelze zatím klasifikovat jako OPI.'
          : 'Subjektivní pocit nestability či subluxace bez dokumentované plné luxace a s negativním apprehension testem (PPI dle Dejour 2025). Primárně indikována strukturovaná rehabilitace.',
      morphologyOnlyWarningCs: hasImagingMorphologicalDysplasia
        ? 'Přítomná morfologická dysplazie na MRI při absenci luxace a bez pozitivity apprehension testu neprokazuje OPI – chirurgická stabilizace MPFL není indikována pouze z morfologie.'
        : null,
      sourceEvidenceIds: ['dejour_2025_current', 'esska_2024_part2'],
    };
  }

  // Bolest bez dokumentované instability: rozlišujeme PPI (bolest + anatomická dysplazie) vs PPS (bolest bez dysplazie)
  if (
    anamnesis.dislocationPattern === 'pain_without_instability' &&
    (hasImagingMorphologicalDysplasia || clinical.apprehensionTest === 'positive')
  ) {
    return {
      phenotypeId: 'potential_patellar_instability',
      labelCs: 'Potential patellar instability (PPI)',
      shortBadgeCs: 'PPI (bolest + anatomická dyspozice)',
      rationaleCs:
        clinical.apprehensionTest === 'positive'
          ? 'Přední bolest kolene bez dokumentované luxace, ale s pozitivním apprehension testem – vyžaduje klinické ověření před zvažováním stabilizace.'
          : 'Přední bolest kolene bez dokumentované luxace pately při současném nálezu anatomické dysplazie na zobrazování (PPI dle Lyonské klasifikace, Dejour 2025).',
      morphologyOnlyWarningCs:
        'Morfologická dysplazie na MRI při absenci klinické luxace neprokazuje objektivní patelární instabilitu (OPI) a sama o sobě neindikuje rekonstrukci MPFL.',
      sourceEvidenceIds: ['dejour_2025_current', 'esska_2024_part1'],
    };
  }

  return {
    phenotypeId: 'painful_patellar_syndrome',
    labelCs: 'Painful patellar syndrome (PPS)',
    shortBadgeCs: 'PPS (bolestivý patelární syndrom)',
    rationaleCs:
      clinical.apprehensionTest === 'not_examined'
        ? 'Přední bolest kolene bez anamnézy luxace (apprehension test nutno doplnit k spolehlivému vyloučení skryté instability). Základem léčby je cílená fyzioterapie.'
        : 'Přední patelofemorální bolest bez objektivní instability a s negativním apprehension testem (PPS dle Dejour 2025). Stabilizační operace MPFL není indikována.',
    morphologyOnlyWarningCs: hasImagingMorphologicalDysplasia
      ? 'Morfologická odchylka na zobrazování při izolovaném bolestivém syndromu neznamená objektivní instabilitu (OPI).'
      : null,
    sourceEvidenceIds: ['dejour_2025_current'],
  };
}

/**
 * 3. Vyhodnocení hlavních rizikových faktorů recidivy
 *    (7 klíčových klinicko-morfologických domén; chybějící/nevyšetřené údaje nejsou nikdy norma).
 */
export function evaluateMainRecurrenceRiskFactors(
  patientCase: PatientCase
): RecurrenceRiskFactorItem[] {
  const { anamnesis, clinical, imaging } = patientCase;
  const validation = validateImagingMeasurements(imaging);
  const effectiveV3 = getEffectiveV3(imaging);
  const validCdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const validTtTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const validBump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const validSa = validation.saState === 'valid' ? imaging.sulcusAngleDeg ?? null : null;
  const validLti =
    validation.ltiState === 'valid' ? imaging.lateralTrochlearInclinationDeg ?? null : null;
  const validSpe = validation.speState === 'valid' ? imaging.speRatio ?? null : null;
  const ttTgModality = imaging.ttTgModality ?? null;

  const items: RecurrenceRiskFactorItem[] = [];

  // 1. Mladý věk a skeletální nezralost
  const isYoungOrImmature =
    anamnesis.age <= 16 ||
    anamnesis.physealStatus === 'open' ||
    anamnesis.physealStatus === 'closing';
  const physisLabel =
    anamnesis.physealStatus === 'open'
      ? 'otevřené fýzy'
      : anamnesis.physealStatus === 'closing'
      ? 'uzavírající se fýzy'
      : anamnesis.physealStatus === 'unknown'
      ? 'neznámý stav fýz'
      : 'uzavřené fýzy';
  items.push({
    id: 'young_age_immaturity',
    labelCs: 'Mladý věk a skeletální nezralost',
    status: isYoungOrImmature
      ? 'present'
      : anamnesis.physealStatus === 'unknown'
      ? 'unknown'
      : anamnesis.age <= 20
      ? 'borderline'
      : 'absent',
    valueSummaryCs: `${anamnesis.age} let · ${physisLabel}`,
    clinicalImpactCs: isYoungOrImmature
      ? 'Prognostický faktor recidivy po 1. luxaci (Huntington 2020: otevřené růstové ploténky OR 2,72 · mladší věk OR 2,61; v PISS věk ≤ 16 let); u otevřených fýz omezuje kostní výkony a vyžaduje fyze šetřící postup.'
      : anamnesis.physealStatus === 'unknown'
      ? 'Stav růstových plotének nebyl ověřen – riziko nezralosti nelze vyloučit.'
      : 'Dospělý či pozdně adolescentní skelet bez zvýšeného rizika plynoucího z růstové nezralosti.',
    validatedCohorts: ['first_time_dislocation', 'isolated_mpfl'],
    cohortApplicabilityNoteCs:
      'Platí pro kohortu 1. luxace (Huntington 2020: otevřené fýzy OR 2,72, mladší věk OR 2,61; Balcarek 2014 PISS); hodnoty OR vyjadřují relativní asociaci, nikoli absolutní pravděpodobnost, a nesmí se sčítat ani násobit.',
  });

  // 2. Předchozí a kontralaterální luxace
  const contraPos = isContralateralPositive(anamnesis);
  const contraUnknown = anamnesis.contralateralStatus === 'unknown';
  const hasMultiplePrior =
    anamnesis.dislocationPattern === 'recurrent' ||
    anamnesis.dislocationPattern === 'habitual_or_fixed' ||
    anamnesis.priorDislocationsCount === '2_3' ||
    anamnesis.priorDislocationsCount === '4_plus';
  const hasSinglePrior =
    anamnesis.dislocationPattern === 'first_time' || anamnesis.priorDislocationsCount === '1';

  items.push({
    id: 'prior_and_contralateral_dislocation',
    labelCs: 'Předchozí a kontralaterální luxace',
    status:
      hasMultiplePrior || contraPos
        ? 'present'
        : hasSinglePrior
        ? 'borderline'
        : contraUnknown
        ? 'unknown'
        : 'absent',
    valueSummaryCs: [
      hasMultiplePrior
        ? 'Opakované epizody'
        : hasSinglePrior
        ? '1 dokumentovaná luxace'
        : 'Bez dokumentované luxace',
      contraPos
        ? 'kontralaterální instabilita ANO'
        : contraUnknown
        ? 'kontralaterálně neznámo'
        : 'kontralaterálně ne',
    ].join(' · '),
    clinicalImpactCs:
      hasMultiplePrior || contraPos
        ? 'Opakované epizody potvrzují objektivní klinickou instabilitu (OPI); bilaterální instabilita je prognostickým markerem další recidivy.'
        : hasSinglePrior
        ? 'Po první epizodě závisí přirozený průběh na kombinaci s dalšími faktory a odpovědi na RHB.'
        : 'Bez anamnestické zátěže předchozích či kontralaterálních luxací.',
    validatedCohorts: ['first_time_dislocation', 'isolated_mpfl'],
    cohortApplicabilityNoteCs:
      'Kontralaterální instabilita je prediktorem v PISS kohortě 1. luxace (Balcarek 2014); počet recidiv definuje klinický stav OPI před MPFL či kombinovaným výkonem.',
  });

  // 3. Trochleární dysplazie
  const autoV3 = computeAutoDejourV3(imaging);
  const hasTrochleaInput =
    imaging.trochlearDysplasia !== 'none' ||
    (imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none') ||
    autoV3.hasAnyMetric;
  const severeDysplasia =
    imaging.trochlearDysplasia === 'dejour_B' ||
    imaging.trochlearDysplasia === 'dejour_C' ||
    imaging.trochlearDysplasia === 'dejour_D' ||
    effectiveV3 === 'grade_2' ||
    effectiveV3 === 'grade_3' ||
    (validBump !== null && validBump >= 5) ||
    Boolean(imaging.sulcusAngleUnmeasurable) ||
    Boolean(imaging.ltiUnmeasurable);
  const mildDysplasia =
    !severeDysplasia &&
    (imaging.trochlearDysplasia === 'dejour_A' ||
      effectiveV3 === 'grade_1' ||
      (validSa !== null && validSa >= 157) ||
      (validLti !== null && validLti < 14));

  items.push({
    id: 'trochlear_dysplasia',
    labelCs: 'Trochleární dysplazie',
    status: !hasTrochleaInput
      ? 'unknown'
      : autoV3.computedGrade === 'out_of_range' || autoV3.computedGrade === 'unclassifiable'
      ? 'unknown'
      : severeDysplasia
      ? 'present'
      : mildDysplasia
      ? 'borderline'
      : 'absent',
    valueSummaryCs: !hasTrochleaInput
      ? 'Nehodnoceno'
      : [
          imaging.trochlearDysplasia !== 'none'
            ? imaging.trochlearDysplasia.replace('dejour_', 'Dejour ')
            : null,
          effectiveV3 ? `v3.0 typ ${effectiveV3.replace('grade_', '')}` : null,
          validBump !== null ? `bump ${validBump} mm` : null,
        ]
          .filter(Boolean)
          .join(' · ') || autoV3.shortLabelCs,
    clinicalImpactCs: !hasTrochleaInput
      ? 'Trochleární morfologie není zadaná – nelze ji považovat za normální.'
      : severeDysplasia
      ? 'Po 1. luxaci je trochleární dysplazie nejsilnějším asociovaným faktorem (Huntington 2020: OR 4,15); v kohortě izolovaného MPFL je Dejour B/D s bumpem prediktorem selhání (Dandu 2025: OR 3,28), což vede k důkladnějšímu posouzení potřeby kombinované korekce (nikoliv automatické indikaci).'
      : mildDysplasia
      ? 'Lehká dysplazie (typ A / 3.0 typ 1) představuje mírnou anatomickou predispozici po 1. luxaci (Huntington 2020) bez důkazu pro kostní modelaci.'
      : 'Bez prokázané trochleární dysplazie.',
    validatedCohorts: ['first_time_dislocation', 'isolated_mpfl', 'combined_procedures'],
    cohortApplicabilityNoteCs:
      'Oddělit kohorty: (1) po 1. luxaci trochleární dysplazie OR 4,15 (Huntington 2020) a PISS; (2) po izolovaném MPFL Dejour B nebo D s bumpem OR 3,28 (Dandu 2025) – bez automatické indikace trochleoplastiky; (3) hodnoty OR se nesčítají ani nenásobí.',
  });

  // 4. Patella alta
  const hasAlta =
    (validCdi !== null && validCdi >= 1.3) ||
    (validCdi !== null && validCdi > 1.2 && validSpe !== null && validSpe < 0.45);
  const borderlineAlta =
    !hasAlta &&
    ((validCdi !== null && validCdi > 1.2) || (validSpe !== null && validSpe < 0.45));
  items.push({
    id: 'patella_alta',
    labelCs: 'Patella alta',
    status:
      validation.cdiState === 'missing' || validation.cdiState === 'out_of_range'
        ? 'unknown'
        : hasAlta
        ? 'present'
        : borderlineAlta
        ? 'borderline'
        : 'absent',
    valueSummaryCs:
      validCdi !== null
        ? `CDI ${validCdi.toFixed(2)}${validSpe !== null ? ` · SPE ${validSpe.toFixed(2)}` : ''}`
        : validation.cdiState === 'out_of_range'
        ? 'Mimo validní rozsah'
        : 'CDI nezadáno',
    clinicalImpactCs:
      validCdi === null
        ? 'Chybí validní hodnota CDI – výšku pately nelze posoudit.'
        : hasAlta
        ? 'Po 1. luxaci je patella alta asociována s recidivou (Huntington 2020: OR 2,38); v kohortě izolovaného MPFL je CDI > 1,3 prediktorem selhání (Dandu 2025: OR 2,72) – vede k důkladnějšímu posouzení potřeby kombinované korekce s ohledem na J-sign/SPE a riziko patella baja, nikoliv automatické indikaci.'
        : borderlineAlta
        ? 'Hraniční CDI (> 1,20) či snížený engagement (SPE < 0,45) po 1. luxaci souvisí s rizikem recidivy (Huntington 2020: OR 2,38), ale pod CDI ≤ 1,3 nemá jednoznačnou terapeutickou hranici pro distalizaci.'
        : 'Normální výška pately (CDI ≤ 1,20).',
    validatedCohorts: ['first_time_dislocation', 'isolated_mpfl', 'combined_procedures'],
    cohortApplicabilityNoteCs:
      'Po 1. luxaci patella alta OR 2,38 (Huntington 2020) a CDI > 1,2 v PISS; u izolovaného MPFL CDI > 1,3 OR 2,72 (Dandu 2025) vyžaduje pečlivé posouzení kombinace (ne automatickou distalizaci); OR nelze převádět na procentuální pravděpodobnost.',
  });

  // 5. Zvýšené TT–TG
  const ttTgPathoThreshold = ttTgModality === 'mri' ? 15 : 20;
  const ttTgBorderThreshold = ttTgModality === 'mri' ? 13 : 15;
  const ttTgUnknown =
    validation.ttTgState !== 'valid' || ttTgModality === null || validTtTg === null;

  items.push({
    id: 'elevated_tt_tg',
    labelCs: 'Zvýšené TT–TG',
    status: ttTgUnknown
      ? 'unknown'
      : validTtTg! >= ttTgPathoThreshold
      ? 'present'
      : validTtTg! >= ttTgBorderThreshold
      ? 'borderline'
      : 'absent',
    valueSummaryCs: ttTgUnknown
      ? validTtTg !== null && ttTgModality === null
        ? `${validTtTg} mm (chybí modalita CT/MRI)`
        : 'Nezadáno / mimo rozsah'
      : `${validTtTg} mm (${ttTgModality!.toUpperCase()})`,
    clinicalImpactCs: ttTgUnknown
      ? 'Bez zadané hodnoty a volby modality CT/MRI nelze posoudit laterální vektor extenzorového aparátu.'
      : validTtTg! >= ttTgPathoThreshold
      ? `Po 1. luxaci je zvýšené TT–TG asociováno s recidivou (Huntington 2020: OR 2,87); v metaanalýze izolované rekonstrukce MPFL (Dandu 2025) však TT–TG NEBYLO statisticky významným prediktorem recidivy. Nepřenášet automaticky do indikace osteotomie TT.`
      : validTtTg! >= ttTgBorderThreshold
      ? 'Hraniční hodnota TT–TG – po 1. luxaci dílčí asociace (Huntington 2020: OR 2,87), u izolovaného MPFL v Dandu 2025 statisticky nevýznamná.'
      : 'TT–TG v referenčním rozmezí.',
    validatedCohorts: ['first_time_dislocation', 'combined_procedures'],
    cohortApplicabilityNoteCs:
      'Rozlišit kohorty: po 1. luxaci zvýšené TT–TG OR 2,87 (Huntington 2020); v kohortě izolovaného MPFL nebylo TT–TG statisticky významným prediktorem recidivy (Dandu 2025).',
  });

  // 6. Hyperlaxita
  const hyperStatus = getHyperlaxityStatus(clinical);
  const beightonPos =
    hyperStatus === 'positive' ||
    (clinical.beightonScore !== null &&
      clinical.beightonScore !== undefined &&
      clinical.beightonScore >= 4);
  items.push({
    id: 'hyperlaxity',
    labelCs: 'Hyperlaxita',
    status: beightonPos ? 'present' : hyperStatus === 'not_examined' ? 'unknown' : 'absent',
    valueSummaryCs:
      hyperStatus === 'not_examined'
        ? 'Nevyšetřeno'
        : beightonPos
        ? `Pozitivní${
            clinical.beightonScore !== null && clinical.beightonScore !== undefined
              ? ` (Beighton ${clinical.beightonScore}/9)`
              : ''
          }`
        : 'Negativní',
    clinicalImpactCs:
      hyperStatus === 'not_examined'
        ? 'Generalizovaná vazivová laxicita nebyla vyšetřena (nelze hodnotit jako negativní).'
        : beightonPos
        ? 'Prognostický faktor zvýšeného rizika selhání měkkotkáňové stabilizace v observačních kohortách; neprokazuje však samostatně nutnost kostní operace.'
        : 'Bez klinické známky generalizované hyperlaxity.',
    validatedCohorts: ['isolated_mpfl', 'combined_procedures'],
    cohortApplicabilityNoteCs:
      'Pozorováno v kohortách po izolované rekonstrukci MPFL a kombinovaných výkonech jako faktor kvality tkání; není součástí validovaného PISS skóre po 1. luxaci.',
  });

  // 7. Významné osové a torzní deformity
  const ant = imaging.femoralAnteversionDeg;
  const tib = imaging.externalTibialTorsionDeg;
  const val = imaging.mechanicalValgusDeg;
  const mldfa = imaging.mldfaDeg ?? null;
  const mpta = imaging.mptaDeg ?? null;
  const valgusClin = getValgusClinicalStatus(clinical);
  const torsionClin = getTorsionClinicalStatus(clinical);

  const hasImagingDeformity =
    (ant !== null && ant > 25) ||
    (tib !== null && tib > 35) ||
    (val !== null && val > 5) ||
    (mldfa !== null && mldfa < 85) ||
    (mpta !== null && mpta > 90);
  const hasClinicalSuspicion = valgusClin === 'positive' || torsionClin === 'positive';
  const hasUnexaminedAxis =
    (valgusClin === 'not_examined' && val === null) ||
    (torsionClin === 'not_examined' && ant === null && tib === null);

  const axisParts = [
    ant !== null ? `anteverze ${ant}°` : null,
    tib !== null ? `torze tibie ${tib}°` : null,
    val !== null ? `HKA valgus ${val}°` : null,
  ].filter(Boolean);

  items.push({
    id: 'axial_torsional_deformities',
    labelCs: 'Významné osové a torzní deformity',
    status: hasImagingDeformity
      ? 'present'
      : hasClinicalSuspicion
      ? 'borderline'
      : hasUnexaminedAxis
      ? 'unknown'
      : 'absent',
    valueSummaryCs:
      axisParts.length > 0
        ? axisParts.join(' · ')
        : hasClinicalSuspicion
        ? 'Klinické podezření (čeká na CT/RTG)'
        : hasUnexaminedAxis
        ? 'Klinicky nevyšetřeno'
        : 'Klinický screening negativní',
    clinicalImpactCs: hasImagingDeformity
      ? 'Asociováno s vyšším rizikem selhání izolovaného MPFL v observačních sériích (Klasan 2024); terapeutická indikace osteotomie vyžaduje klinický korelát oproti morbiditě korekce.'
      : hasClinicalSuspicion
      ? 'Klinická suspekce na osu/torzi vyžaduje přístrojovou verifikaci před elektivní rekonstrukcí.'
      : hasUnexaminedAxis
      ? 'Klinický screening osy/torze nebyl proveden – deformitu nelze vyloučit.'
      : 'Bez klinické suspekce či zjištěné významné osové/torzní deformity.',
    validatedCohorts: ['isolated_mpfl', 'combined_procedures'],
    cohortApplicabilityNoteCs:
      'Evidence pochází výhradně z observačních sérií izolovaných MPFL a derotačních/varizačních osteotomií (Level III–IV) bez přímého přenosu do PISS kohorty 1. luxace.',
  });

  return items;
}

/**
 * 4. Validovaná stratifikace rizika PISS (Balcarek 2014):
 *    - Aplikuje se VÝHRADNĚ u první luxace pately (v souladu s validační studií).
 *    - Nevypočítává duplicitní skóre se stejným účelem (bez RIP/Jaquith duplicity).
 *    - Nevytváří vlastní nevalidované procentuální riziko recidivy.
 */
export function evaluateRiskStratificationFirstStage(
  patientCase: PatientCase,
  urgentTriage: UrgentTriageResult
): RiskStratification {
  const { anamnesis, imaging } = patientCase;
  const mainRecurrenceRiskFactors = evaluateMainRecurrenceRiskFactors(patientCase);

  const validation = validateImagingMeasurements(imaging);
  const validCdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const validTtTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const validBump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const effectiveV3 = getEffectiveV3(imaging);

  // Dejour 4 major instability factors (Dejour 1994, PMID: 7584171)
  const ttTgModality = imaging.ttTgModality ?? null;
  const ttTgDejourThreshold = ttTgModality === 'mri' ? 15 : 20;

  let dejourFactorsCount = 0;
  const hasAnyTrochlearDysplasia =
    imaging.trochlearDysplasia !== 'none' ||
    effectiveV3 === 'grade_1' ||
    effectiveV3 === 'grade_2' ||
    effectiveV3 === 'grade_3' ||
    (validBump !== null && validBump >= 5);

  if (hasAnyTrochlearDysplasia) dejourFactorsCount += 1;
  if (validCdi !== null && validCdi > 1.2) dejourFactorsCount += 1;
  if (ttTgModality !== null && validTtTg !== null && validTtTg >= ttTgDejourThreshold)
    dejourFactorsCount += 1;
  if (imaging.patellarTiltDeg !== null && imaging.patellarTiltDeg >= 20)
    dejourFactorsCount += 1;

  const isFirstTimePopulation = anamnesis.dislocationPattern === 'first_time';
  const pissEnabled = anamnesis.enableOptionalPissScore !== false;
  const pissApplicable = isFirstTimePopulation && !urgentTriage.fullElectiveHalt;

  let piss = 0;
  const riskFactorsPresentCs: string[] = [];

  if (pissApplicable && pissEnabled) {
    // Balcarek Patellar Instability Severity Score (0-7), PMID: 24005331
    if (anamnesis.age <= 16) {
      piss += 1;
      riskFactorsPresentCs.push(`Věk ≤ 16 let (${anamnesis.age} let)`);
    }

    if (isContralateralPositive(anamnesis)) {
      piss += 1;
      riskFactorsPresentCs.push('Bilaterální instabilita / pozitivní rodinná anamnéza');
    }

    if (imaging.trochlearDysplasia === 'dejour_A') {
      piss += 1;
      riskFactorsPresentCs.push('Lehká trochleární dysplazie (Dejour A)');
    } else if (
      imaging.trochlearDysplasia === 'dejour_B' ||
      imaging.trochlearDysplasia === 'dejour_C' ||
      imaging.trochlearDysplasia === 'dejour_D'
    ) {
      piss += 2;
      const typeLabel = imaging.trochlearDysplasia.replace('dejour_', 'Dejour ');
      riskFactorsPresentCs.push(`Těžká trochleární dysplazie (${typeLabel})`);
    } else if (effectiveV3 === 'grade_1') {
      piss += 1;
      riskFactorsPresentCs.push('Lehká trochleární dysplazie (Dejour 3.0 typ 1)');
    } else if (effectiveV3 === 'grade_2' || effectiveV3 === 'grade_3') {
      piss += 2;
      riskFactorsPresentCs.push(
        effectiveV3 === 'grade_3'
          ? 'Těžká trochleární dysplazie (Dejour 3.0 typ 3)'
          : 'Střední trochleární dysplazie (Dejour 3.0 typ 2)'
      );
    }

    if (validCdi !== null && validCdi > 1.2) {
      piss += 1;
      riskFactorsPresentCs.push(`Patella alta (CDI ${validCdi.toFixed(2)} > 1,20)`);
    }

    if (validTtTg !== null && validTtTg > 16) {
      piss += 1;
      riskFactorsPresentCs.push(`Zvýšené TT-TG (${validTtTg} mm > 16 mm)`);
    }

    if (imaging.patellarTiltDeg !== null && imaging.patellarTiltDeg > 20) {
      piss += 1;
      riskFactorsPresentCs.push(`Zvýšený patelární tilt (${imaging.patellarTiltDeg}° > 20°)`);
    }

    let riskTier: 'low' | 'moderate' | 'high' = 'low';
    let estimatedRecurrenceRiskCs = 'Nízké riziko reluxace (PISS 0–1 dle Balcarek 2014)';

    if (piss >= 4) {
      riskTier = 'high';
      estimatedRecurrenceRiskCs =
        'Vysoké riziko recidivy při konzervativní léčbě (PISS ≥ 4, ~5× vyšší pravděpodobnost reluxace dle Balcarek 2014)';
    } else if (piss >= 2) {
      riskTier = 'moderate';
      estimatedRecurrenceRiskCs = 'Střední riziko recidivy (PISS 2–3 dle Balcarek 2014)';
    }

    return {
      pissApplicable: true,
      pissEnabled: true,
      pissInapplicabilityReasonCs: null,
      pissScore: piss,
      pissMaxScore: 7,
      riskTier,
      estimatedRecurrenceRiskCs,
      dejourFactorsCount,
      riskFactorsPresentCs,
      mainRecurrenceRiskFactors,
      prognosticStudyContext: buildPrognosticStudyContext(patientCase),
    };
  }

  const presentFactorLabels = mainRecurrenceRiskFactors
    .filter((f) => f.status === 'present')
    .map((f) => `${f.labelCs} (${f.valueSummaryCs})`);

  let pissInapplicabilityReasonCs: string;
  if (urgentTriage.fullElectiveHalt) {
    pissInapplicabilityReasonCs =
      'Při suspektním akutním urgentním stavu je elektivní skórování rizika reluxace pozastaveno do vyřešení urgentní situace.';
  } else if (!isFirstTimePopulation) {
    pissInapplicabilityReasonCs =
      'Skóre PISS (Balcarek 2014) je validováno výhradně pro první luxaci pately – u jiných fenotypů se pro indikaci neaplikuje.';
  } else {
    pissInapplicabilityReasonCs =
      'Volitelný výpočet PISS nebyl aktivován – hodnocení vychází z individuálního přehledu hlavních rizikových faktorů.';
  }

  const presentCount = presentFactorLabels.length;

  return {
    pissApplicable,
    pissEnabled,
    pissInapplicabilityReasonCs,
    pissScore: 0,
    pissMaxScore: 7,
    riskTier: 'not_applicable',
    estimatedRecurrenceRiskCs: urgentTriage.fullElectiveHalt
      ? 'Pozastaveno do dokončení akutního ortopedického vyšetření.'
      : `Přítomno ${presentCount} ze 7 hlavních rizikových faktorů (bez nevalidovaného procentuálního odhadu).`,
    dejourFactorsCount,
    riskFactorsPresentCs: presentFactorLabels,
    mainRecurrenceRiskFactors,
    prognosticStudyContext: buildPrognosticStudyContext(patientCase),
  };
}

function buildPrognosticStudyContext(patientCase: PatientCase): PrognosticStudyContext {
  const { clinical, imaging } = patientCase;
  const validation = validateImagingMeasurements(imaging);
  const validCdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const validTtTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const validBump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const effectiveV3 = getEffectiveV3(imaging);
  const ttTgMod = imaging.ttTgModality ?? null;

  const hasDysplasiaWithBump =
    imaging.trochlearDysplasia === 'dejour_B' ||
    imaging.trochlearDysplasia === 'dejour_D' ||
    effectiveV3 === 'grade_3' ||
    (validBump !== null && validBump >= 5);
  const hasCdiOver13 = validCdi !== null && validCdi > 1.3;
  const hasPositiveJSign = clinical.jSign === 'mild' || clinical.jSign === 'marked';
  const isTtTgElevated =
    validTtTg !== null &&
    ttTgMod !== null &&
    validTtTg >= (ttTgMod === 'mri' ? 15 : 20);

  const triggers: string[] = [];
  if (hasDysplasiaWithBump) {
    triggers.push(
      imaging.trochlearDysplasia === 'dejour_B' || imaging.trochlearDysplasia === 'dejour_D'
        ? 'Dejour B/D s bumpem (Dandu 2025: OR 3,28)'
        : 'těžká trochleární dysplazie / bump ≥ 5 mm (Dandu 2025: OR 3,28)'
    );
  }
  if (hasCdiOver13) {
    triggers.push(`CDI ${validCdi!.toFixed(2)} > 1,3 (Dandu 2025: OR 2,72)`);
  }
  if (hasPositiveJSign) {
    triggers.push(
      `pozitivní preoperační J-sign – ${
        clinical.jSign === 'marked' ? 'výrazný' : 'mírný'
      } (PMID 33954219: OR 3,04)`
    );
  }

  let isolatedMpflReviewSummaryCs: string;
  if (triggers.length > 0) {
    isolatedMpflReviewSummaryCs = `Přítomny prediktory selhání izolované rekonstrukce MPFL (${triggers.join(
      '; '
    )}). Tyto nálezy vedou k důkladnějšímu posouzení potřeby kombinované kostní korekce, nikoliv však k její automatické indikaci.`;
  } else if (isTtTgElevated) {
    isolatedMpflReviewSummaryCs = `Zvýšené ${ttTgMod!.toUpperCase()} TT–TG (${validTtTg} mm) nebylo v metaanalýze Dandu et al. (AJSM 2025) statisticky významným prediktorem recidivy po izolované rekonstrukci MPFL; samotné zvýšení TT–TG bez bumpu, CDI > 1,3 či pozitivního J-signu tak neprokazuje selhání izolované MPFL.`;
  } else {
    isolatedMpflReviewSummaryCs =
      'Nepřítomen žádný z hlavních prediktorů selhání izolované rekonstrukce MPFL (CDI > 1,3, dysplazie s bumpem ani pozitivní preoperační J-sign).';
  }

  return {
    firstTimeDislocationMetaCs:
      'Huntington et al. (AJSM 2020, 17 studií – recidiva po 1. luxaci): trochleární dysplazie OR 4,15 · zvýšené TT–TG OR 2,87 · otevřené růstové ploténky OR 2,72 · mladší věk OR 2,61 · patella alta OR 2,38.',
    isolatedMpflPredictorsCs:
      'Dandu et al. (AJSM 2025 – selhání izolované MPFL): trochleární dysplazie typu B/D s bumpem OR 3,28 · CDI > 1,3 OR 2,72 · TT–TG nebylo statisticky významným prediktorem recidivy. Zhao et al. (OJSM 2021, PMID 33954219): pozitivní preoperační J-sign nezávislý prediktor selhání izolované MPFL OR 3,04.',
    isolatedMpflReviewTriggersCs: triggers,
    isolatedMpflNeedsThoroughCombinedReview: triggers.length > 0,
    isolatedMpflReviewSummaryCs,
    oddsRatioStatisticalGuardrailCs:
      'Statistické omezení OR: Publikovaná odds ratios (OR) popisují relativní asociaci v dané studované kohortě. OR nelze interpretovat jako absolutní procentuální pravděpodobnost recidivy a jednotlivé hodnoty OR se nesmí sčítat ani násobit pro individuální předpověď rizika.',
  };
}
