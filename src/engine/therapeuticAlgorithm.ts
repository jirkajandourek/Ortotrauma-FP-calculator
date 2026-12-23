import { validateImagingMeasurements } from '../data/measurementMethodologies';
import {
  AmbiguousEvidenceAlternative,
  ClinicalPhenotypeClassification,
  DejourV3Grade,
  OsteochondralDualAssessment,
  PatientCase,
  PatientTreatmentPreference,
  RehabStatus,
  RiskStratification,
  SelectedProcedure,
  TherapeuticAlgorithmPlan,
  TherapeuticTrackOption,
  TreatmentStrategy,
  UrgentTriageResult,
} from '../models/clinical';
import { computeAutoDejourV3 } from './dejourV3';

export interface TherapeuticPlanInput {
  patientCase: PatientCase;
  phenotype: ClinicalPhenotypeClassification;
  urgentTriage: UrgentTriageResult;
  strategy: TreatmentStrategy;
  riskStratification: RiskStratification;
  recommendedProcedures: SelectedProcedure[];
  diagnosticWorkupGapsCs: string[];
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

export function resolvePatientPreference(
  anamnesis: PatientCase['anamnesis']
): PatientTreatmentPreference {
  return anamnesis.patientPreference ?? 'undecided';
}

export function formatPatientPreferenceCs(pref: PatientTreatmentPreference): string {
  switch (pref) {
    case 'prefers_conservative':
      return 'Preferuje konzervativní postup';
    case 'open_to_early_surgery':
      return 'Otevřen(a) zvážení časné stabilizace';
    case 'requests_definitive_stabilization':
      return 'Vyžaduje definitivní operační stabilizaci';
    case 'undecided':
    default:
      return 'Nerozhodnut(a) / sdílené rozhodování';
  }
}

function formatFrequencyCs(count: PatientCase['anamnesis']['priorDislocationsCount']): string {
  switch (count) {
    case '0':
      return '0 dokumentovaných luxací';
    case '1':
      return '1 epizoda luxace';
    case '2_3':
      return '2–3 epizody luxace';
    case '4_plus':
      return '≥ 4 epizody luxace';
    case 'unknown':
    default:
      return 'počet luxací neupřesněn';
  }
}

function formatLimitationCs(lim: PatientCase['anamnesis']['functionalLimitation']): string {
  switch (lim) {
    case 'none':
      return 'bez funkčního omezení';
    case 'daily_activities':
      return 'omezení běžných denních aktivit';
    case 'severe':
      return 'výrazné funkční omezení';
    case 'sport_only':
    default:
      return 'omezení při sportu';
  }
}

function buildOsteochondralDualAssessment(
  patientCase: PatientCase,
  phenotype: ClinicalPhenotypeClassification,
  isIsolatedPain: boolean
): OsteochondralDualAssessment {
  const { imaging, clinical, anamnesis } = patientCase;
  const ocf = imaging.osteochondralFracture;
  const hasFullChondral =
    imaging.cartilageStatus === 'focal_full_thickness' ||
    (imaging.chondralLesionStatus === 'present' &&
      (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4'));
  const hasPartialChondral =
    imaging.cartilageStatus === 'focal_partial' ||
    (imaging.chondralLesionStatus === 'present' && imaging.chondralSeverity === 'icrs_1_2');
  const hasAdvancedOa =
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    (imaging.pfOsteoarthritisStatus === 'present' &&
      (imaging.pfOaSeverity === 'iwano_3' ||
        imaging.pfOaSeverity === 'iwano_4' ||
        !imaging.pfOaSeverity));

  const hasLesion = ocf !== 'none' || hasFullChondral || hasPartialChondral || hasAdvancedOa;

  if (!hasLesion) {
    return {
      hasLesion: false,
      lesionSummaryCs: 'Bez prokázaného osteochondrálního fragmentu či fokální chondrální léze.',
      isolatedTreatmentNeedCs: 'Samostatné ošetření chrupavky není v tuto chvíli vyžadováno.',
      concurrentStabilizationNeedCs:
        'Stabilizace se řídí výhradně klinickým fenotypem instability a anatomickými riziky.',
      strategyCs: 'Bez chondrální chirurgické intervence.',
      rationaleCs:
        'Na dostupném zobrazení není popsán dislokovaný fragment ani fokální defekt chrupavky plné tloušťky.',
      evidenceIds: ['esska_2024_part1', 'esska_2024_part2'],
    };
  }

  const sizeMm = imaging.ocfSizeMm ?? null;
  const areaCm2 = imaging.chondralSizeCm2 ?? null;
  const isSignificantSize =
    (sizeMm !== null && sizeMm >= 10) || (areaCm2 !== null && areaCm2 >= 1.0);
  const isIntactMpfl = imaging.mpflStatus === 'intact';
  const hasObjectiveInstability =
    !isIsolatedPain &&
    (phenotype.phenotypeId === 'first_time_dislocation' ||
      phenotype.phenotypeId === 'objective_patellar_instability' ||
      phenotype.phenotypeId === 'habitual_or_obligatory_dislocation' ||
      phenotype.phenotypeId === 'revision_instability' ||
      clinical.apprehensionTest === 'positive' ||
      anamnesis.dislocationPattern === 'first_time');

  if (ocf === 'displaced_fragment') {
    const sizeText = sizeMm !== null ? ` (${sizeMm} mm)` : '';
    return {
      hasLesion: true,
      lesionSummaryCs: `Dislokovaný osteochondrální / chondrální fragment${sizeText}.`,
      isolatedTreatmentNeedCs:
        'ANO – prioritní anatomická refixace fragmentu (při nemožnosti fixace biologická obnova defektu AMIC/MACI), zejména při velikosti ≥ 1 cm² (≥ 10 mm) nebo v kontaktní zóně před prostou exstirpací.',
      concurrentStabilizationNeedCs: isIsolatedPain && isIntactMpfl
        ? 'NE / individuálně – při absenci objektivní instability a intaktním MPFL je prioritou samotné ošetření fragmentu bez rutinní rekonstrukce MPFL.'
        : 'ANO – u akutní/recidivující luxace provést souběžnou rekonstrukci MPFL (preferovanou před prostou suturou dle ESSKA 2024 Part 2), zatímco elektivní kostní korekce („menu à la carte“) se při akutním OCF odkládají nebo přísně individualizují.',
      strategyCs:
        isIsolatedPain && isIntactMpfl
          ? 'Izolovaná refixace / rekonstrukce chrupavky bez MPFL'
          : 'Časná refixace OCF + souběžná rekonstrukce MPFL',
      rationaleCs:
        'ESSKA 2024 Part 2 jednoznačně doporučuje záchranu či biologickou obnovu dislokovaných osteochondrálních lézí ≥ 1 cm² v kontaktní zóně; pokud léze vznikla luxací pately, souběžná rekonstrukce MPFL chrání hojení chrupavky před reluxací.',
      evidenceIds: ['esska_2024_part1', 'esska_2024_part2'],
    };
  }

  if (hasFullChondral) {
    const areaText = areaCm2 !== null ? ` (${areaCm2} cm²)` : '';
    return {
      hasLesion: true,
      lesionSummaryCs: `Fokální defekt chrupavky plné tloušťky ICRS III–IV${areaText}.`,
      isolatedTreatmentNeedCs: isSignificantSize || areaCm2 === null
        ? 'ANO – zvážit biologickou rekonstrukci defektu (AMIC / MACI / OATS), zejména při ploše ≥ 1 cm² v kontaktní zóně PF kloubu.'
        : 'PODMÍNĚNĚ (< 1 cm²) – u menších defektů zvážit šetrný debridement či mikrofraktury/AMIC dle lokalizace a symptomů.',
      concurrentStabilizationNeedCs: isIsolatedPain
        ? 'BEZ MPFL – u bolesti bez objektivní instability se rekonstrukce MPFL neindikuje; při selhání RHB a vysokém TT-TG lze zvážit pouze odlehčující Fulkersonovu AMZ k ochraně chrupavky.'
        : hasObjectiveInstability
        ? 'ANO – ošetření defektu chrupavky kombinovat se stabilizací pately (MPFL, případně Fulkersonova AMZ při lateralizaci TT), aby nedošlo k přetížení výplně.'
        : 'PODMÍNĚNĚ – při hraniční subjektivní nestabilitě nejprve posoudit mechanickou příčinu a RHB před souběžnou stabilizací.',
      strategyCs: isIsolatedPain
        ? 'Biologické ošetření chrupavky ± odlehčení (bez MPFL)'
        : 'Současná obnova chrupavky + stabilizace dráhy pately',
      rationaleCs:
        'Izolovaná rekonstrukce chrupavky bez korekce patelární instability nebo výrazného laterálního přetížení má vysoké riziko selhání; u izolované bolesti bez instability se však MPFL nepřidává.',
      evidenceIds: ['esska_2024_part2', 'fulkerson_1990_amz', 'dejour_2025_current'],
    };
  }

  if (hasAdvancedOa) {
    return {
      hasLesion: true,
      lesionSummaryCs: 'Pokročilá patelofemorální artróza (Iwano III–IV / difuzní opotřebení).',
      isolatedTreatmentNeedCs:
        'Biologické metody (AMIC/MACI) mají omezenou předvídatelnost; zvažuje se cílené odlehčení či u těžkých izolovaných stavů PF artroplastika.',
      concurrentStabilizationNeedCs:
        'Prohlubující trochleoplastika je KONTRAINDIKOVÁNA; případná stabilizace MPFL či šetrná osteotomie musí být pečlivě posouzena na specializovaném pracovišti.',
      strategyCs: 'Konzervativní management / specializovaná konzultace (kontraindikace trochleoplastiky)',
      rationaleCs:
        'Významná PF artróza zvyšuje riziko pooperační bolesti a ztuhlosti po kostních remodelačních výkonech.',
      evidenceIds: ['dejour_2025_current', 'dejour_2021_guidelines'],
    };
  }

  return {
    hasLesion: true,
    lesionSummaryCs:
      ocf === 'small_avulsion'
        ? 'Drobná marginální mediální avulze bez dislokovaného intraartikulárního fragmentu.'
        : 'Povrchová / parciální chondropatie (ICRS I–II).',
    isolatedTreatmentNeedCs:
      'NE – drobná marginální avulze ani parciální chondropatie ICRS I–II nevyžadují samostatnou rekonstrukční operaci chrupavky.',
    concurrentStabilizationNeedCs:
      'Rozhodnutí o stabilizaci se řídí výhradně klinickou stabilitou (OPI vs. první luxace vs. PPS) a anatomickými faktory; u TTO při parciální chondropatii se preferuje šikmá anteromedializace dle Fulkersona.',
    strategyCs: 'Bez izolované chirurgie chrupavky (při TTO preference Fulkerson AMZ)',
    rationaleCs:
      'Dle ESSKA 2024 Part 2 drobné extrakloubní avulze a parciální fisury neindikují samostatnou osteosyntézu chrupavky.',
    evidenceIds: ['esska_2024_part2', 'fulkerson_1990_amz'],
  };
}

function buildAmbiguousEvidenceAlternatives(
  patientCase: PatientCase,
  phenotype: ClinicalPhenotypeClassification,
  riskStratification: RiskStratification,
  isHighRiskFirstTime: boolean,
  isIsolatedPain: boolean,
  diagnosticWorkupGapsCs: string[]
): AmbiguousEvidenceAlternative[] {
  const { anamnesis, clinical, imaging } = patientCase;
  const alternatives: AmbiguousEvidenceAlternative[] = [];
  const validation = validateImagingMeasurements(imaging);
  const cdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const spe = validation.speState === 'valid' ? imaging.speRatio ?? null : null;
  const ttTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgMod = imaging.ttTgModality ?? null;
  const bump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const anteversion = imaging.femoralAnteversionDeg;
  const effectiveV3 = getEffectiveV3(imaging);

  // 1. First-time dislocation with moderate/high risk (ESSKA 2024 + Balcarek 2014)
  if (
    phenotype.phenotypeId === 'first_time_dislocation' &&
    imaging.osteochondralFracture !== 'displaced_fragment' &&
    (isHighRiskFirstTime ||
      (riskStratification.pissEnabled && riskStratification.pissScore >= 2) ||
      (anamnesis.activityLevel === 'pivoting_competitive' &&
        anamnesis.functionalLimitation === 'severe'))
  ) {
    alternatives.push({
      id: 'ALT_FTPD_EARLY_VS_CONSERVATIVE',
      topicCs: 'První luxace pately s rizikovými faktory (časná MPFL vs. strukturovaná RHB)',
      clinicalContextCs:
        'ESSKA 2024 Part 2 ponechává u první luxace bez dislokovaného OCF prostor pro primární rehabilitaci i při vysokém riziku recidivy, zatímco Balcarek (2014) při PISS ≥ 4 ukazuje ~5× vyšší reluxaci.',
      optionACs:
        'Strukturovaný 3–6měsíční konzervativní program s cílenou neuromuskulární RHB a časným přehodnocením při přetrvávání apprehension testu.',
      optionBCs:
        'Podmíněná časná primární rekonstrukce MPFL u motivovaného pacienta s vysokými sportovními nároky a anatomickými prediktory reluxace.',
      evidenceIds: ['esska_2024_part2', 'balcarek_2014_piss'],
    });
  }

  // 2. Borderline CDI 1.21–1.29 or CDI/SPE mismatch
  if (
    !isIsolatedPain &&
    cdi !== null &&
    ((cdi > 1.2 && cdi < 1.3) || (cdi >= 1.3 && spe !== null && spe >= 0.45))
  ) {
    alternatives.push({
      id: 'ALT_BORDERLINE_ALTA_CDI_SPE',
      topicCs: 'Patella alta (diagnostický práh > 1,2 vs. prognostický > 1,3) a role SPE',
      clinicalContextCs:
        'Rozlišujeme diagnostický práh CDI > 1,20 a prognostický práh > 1,30 (Dandu 2025, OR 2,72); Pintore et al. (2026) podporuje SPE pro hodnocení výsledku distalizace, avšak ani CDI ani SPE samy automaticky neindikují distalizaci TT.',
      optionACs:
        'Izolovaná rekonstrukce MPFL (při absenci výrazného J-signu či funkční poruchy engagementu), vyhnout se riziku iatrogenní patella baja.',
      optionBCs:
        'Kombinace MPFL + cílená distalizace tuberositas tibiae při výrazném J-signu, korelujícím nízkém SPE nebo revizním selhání.',
      evidenceIds: ['dejour_2021_guidelines', 'dandu_2025_mpfl_failure', 'pintore_2026_spe_distalization', 'esska_2024_part2'],
    });
  }

  // 3. Borderline, confounded, or isolated high TT-TG
  if (
    !isIsolatedPain &&
    ttTgMod !== null &&
    ttTg !== null &&
    ((ttTgMod === 'ct' && ttTg >= 15 && ttTg < 20) ||
      (ttTgMod === 'mri' && ttTg >= 13 && ttTg < 15) ||
      ttTg >= (ttTgMod === 'mri' ? 15 : 20))
  ) {
    alternatives.push({
      id: 'ALT_TTTG_GREY_ZONE_OR_CONFOUNDED',
      topicCs: 'Zvýšené či klamné TT-TG: izolovaná MPFLR vs. přídatná medializace TT (PMC10722933)',
      clinicalContextCs:
        'Systematický přehled PMC10722933 (Guevel 2023) neprokázal významný rozdíl v reluxacích mezi izolovanou MPFLR a MPFLR+TTO ani při TT–TG > 20 mm (s vědomím retrospektivního výběrového zkreslení a malých podskupin). Seitlinger (2012) navíc vyžaduje vyloučení falešné elevace při normálním TT–PCL (< 21 mm).',
      optionACs:
        'Izolovaná rekonstrukce MPFL (nebo primární řešení rotace či trochley), zejména pokud chybí klinický J-sign nebo TT–TG zkresluje torze.',
      optionBCs:
        'Přídatná medializace tuberositas tibiae (Elmslie–Trillat nebo Fulkerson AMZ při chondropatii) při pravé lateralizaci TT a korelujícím klinickém maltrackingu či selhání předchozí MPFL.',
      evidenceIds: ['guevel_2023_tto_mpfl', 'dejour_2021_guidelines', 'seitlinger_2012_ttpcl', 'esska_2024_part2'],
    });
  }

  // 4. Moderate dysplasia (Dejour C or Dejour 3.0 typ 2 without bump >= 5 mm)
  if (
    !isIsolatedPain &&
    (imaging.trochlearDysplasia === 'dejour_C' ||
      (effectiveV3 === 'grade_2' && (bump === null || bump < 5)))
  ) {
    alternatives.push({
      id: 'ALT_MODERATE_DYSPLASIA',
      topicCs: 'Střední trochleární dysplazie bez výrazného bumpu (Dejour C / Dejour 3.0 typ 2)',
      clinicalContextCs:
        'Při absenci centrálního bumpu ≥ 5 mm je indikace prohlubující trochleoplastiky v konsenzech individuální (Aljadaan 2025 vs. Dejour 2007/2025).',
      optionACs:
        'Rekonstrukce MPFL s korekcí distálního či rotačního alignmentu (menší operační zátěž chrupavky trochley).',
      optionBCs:
        'Kombinace prohlubující trochleoplastiky + MPFL u výrazného J-signu, velmi ploché laterální facety (LTI výrazně < 14°) nebo revizního selhání.',
      evidenceIds: ['dejour_2025_mri_v3', 'aljadaan_2025_trochleoplasty', 'dejour_2007_dysplasia'],
    });
  }

  // 5. Borderline femoral anteversion 20-29°
  if (
    !isIsolatedPain &&
    anteversion !== null &&
    anteversion >= 20 &&
    anteversion < 30
  ) {
    alternatives.push({
      id: 'ALT_FEMORAL_ANTEVERSION_20_29',
      topicCs: 'Femorální anteverze v šedé zóně 20–29° (derotační DFO vs. MPFL ± TTO)',
      clinicalContextCs:
        'Systematický přehled Klasan et al. (2024) dokládá používání prahů derotační DFO v širokém rozmezí 20–30° v závislosti na klinickém obraze a metodice měření (Waidelich vs. Murphy).',
      optionACs:
        'Měkkotkáňová stabilizace MPFL (případně s distální korekcí) při absenci klinického squintingu a výrazného dynamického vbočení.',
      optionBCs:
        'Zevně-derotační osteotomie distálního femuru + MPFL při výrazném vnitřněrotačním chůzovém vzorci, bolesti nebo recidivě po předchozím MPFL.',
      evidenceIds: ['klasan_2024_dfo', 'dejour_2025_current'],
    });
  }

  // 6. Skeletally immature with severe bony drivers
  if (
    !isIsolatedPain &&
    (anamnesis.physealStatus === 'open' || anamnesis.physealStatus === 'unknown') &&
    ((bump !== null && bump >= 5) ||
      imaging.trochlearDysplasia === 'dejour_B' ||
      imaging.trochlearDysplasia === 'dejour_D' ||
      (ttTg !== null && ttTg >= (ttTgMod === 'mri' ? 15 : 20)))
  ) {
    alternatives.push({
      id: 'ALT_PEDIATRIC_SEVERE_BONY',
      topicCs: 'Těžké kostní odchylky při otevřených (neověřených) fýzách',
      clinicalContextCs:
        'Přímé kostní TTO a trochleoplastika jsou u otevřených fýz kontraindikovány; u extrémní deformity existuje napětí mezi časnou měkkotkáňovou stabilizací a vyčkáním na zralost skeletu.',
      optionACs:
        'Fyze šetřící rekonstrukce MPFL (případně mediální hemiepifyzeodéza při valgozitě > 5°) a sledování do uzávěru fýz.',
      optionBCs:
        'Při habituální luxaci nebo vysokém TT-TG v dětském věku specializovaná konzultace ke zvážení měkkotkáňové distální plastiky (Grammont / Roux–Goldthwait) či odložené kostní korekce po uzávěru fýz.',
      evidenceIds: ['nelitz_2013_pediatric', 'doyle_2025_pediatric_mpfl', 'esska_2024_part2'],
    });
  }

  // 7. Incomplete workup preventing definitive procedural choice
  if (diagnosticWorkupGapsCs.length > 0 && !isIsolatedPain) {
    alternatives.push({
      id: 'ALT_WORKUP_COMPLETION',
      topicCs: 'Neúplné vstupní vyšetření před definitivní indikační rozvahou',
      clinicalContextCs:
        'Část klinických či zobrazovacích parametrů chybí nebo nebyla vyšetřena; nelze je automaticky považovat za normální nález.',
      optionACs:
        'Zahájit cílenou rehabilitaci a doplnit chybějící klíčové parametry (apprehension test, CDI, TT-TG s modalitou, MRI/osa) před finálním operačním plánem.',
      optionBCs:
        'Při akutním symptomatickém selhání naplánovat cílené předoperační dovyšetření bez odkladu na jednom kontrolním termínu.',
      evidenceIds: ['esska_2024_part1', 'white_2021_radiologic'],
    });
  }

  return alternatives;
}

export function buildTherapeuticAlgorithmPlan(input: TherapeuticPlanInput): TherapeuticAlgorithmPlan {
  const {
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
  } = input;

  const { anamnesis, clinical, imaging } = patientCase;
  const pref = resolvePatientPreference(anamnesis);
  const validation = validateImagingMeasurements(imaging);
  const cdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const ttTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgMod = imaging.ttTgModality ?? null;
  const bump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const effectiveV3 = getEffectiveV3(imaging);

  const osteochondralAssessment = buildOsteochondralDualAssessment(
    patientCase,
    phenotype,
    isIsolatedPain
  );
  const ambiguousEvidenceAlternatives = buildAmbiguousEvidenceAlternatives(
    patientCase,
    phenotype,
    riskStratification,
    isHighRiskFirstTime,
    isIsolatedPain,
    diagnosticWorkupGapsCs
  );

  const isComplexCase =
    phenotype.phenotypeId === 'habitual_or_obligatory_dislocation' ||
    phenotype.phenotypeId === 'revision_instability' ||
    recommendedProcedures.some((p) => p.category === 'rotational_coronal_osteotomy') ||
    (recommendedProcedures.some((p) => p.procedureId === 'trochleoplasty_bereiter_dejour') &&
      recommendedProcedures.some((p) => p.category === 'distal_realignment')) ||
    ((anamnesis.physealStatus === 'open' || anamnesis.physealStatus === 'unknown') &&
      ((bump !== null && bump >= 5) ||
        imaging.trochlearDysplasia === 'dejour_B' ||
        imaging.trochlearDysplasia === 'dejour_D' ||
        (ttTg !== null && ttTg >= (ttTgMod === 'mri' ? 15 : 20)))) ||
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    imaging.pfOsteoarthritisStatus === 'present' ||
    (ttTg !== null &&
      ttTgMod !== null &&
      ttTg >= (ttTgMod === 'mri' ? 15 : 20) &&
      ((imaging.ttPclMm !== null && imaging.ttPclMm < 21) ||
        imaging.trochlearGrooveMedialization === 'present' ||
        (imaging.tibiofemoralRotationDeg !== null &&
          imaging.tibiofemoralRotationDeg !== undefined &&
          imaging.tibiofemoralRotationDeg > 10)));

  const hasAcuteRedFlag = urgentTriage.fullElectiveHalt;
  const hasDisplacedOcf = imaging.osteochondralFracture === 'displaced_fragment';
  const freqLabel = formatFrequencyCs(anamnesis.priorDislocationsCount);
  const limLabel = formatLimitationCs(anamnesis.functionalLimitation);
  const prefLabel = formatPatientPreferenceCs(pref);

  // Track 1: Konzervativní léčba
  const isConservativePrimary = strategy === 'conservative_primary';
  const highRiskFirstTimeDeferredByPref =
    phenotype.phenotypeId === 'first_time_dislocation' &&
    !hasAcuteRedFlag &&
    !hasDisplacedOcf &&
    pref === 'prefers_conservative' &&
    riskStratification.pissEnabled &&
    riskStratification.pissScore >= 4;

  const conservativeTrack: TherapeuticTrackOption = hasAcuteRedFlag
    ? {
        id: 'conservative_treatment',
        titleCs: 'Konzervativní léčba',
        status: 'interrupted_urgent',
        statusLabelCs: 'Odloženo po akutním vyšetření',
        summaryCs:
          'Akutní red-flag nález vyžaduje okamžité ortopedické vyšetření před zahájením standardního rehabilitačního algoritmu.',
        rationaleCs:
          'Při nereponované luxaci, blokádě či suspektní zlomenině nelze vést elektivní rehabilitaci bez akutní revize.',
        actionItemsCs: ['Akutní ortopedické vyšetření a zobrazovací verifikace před RHB.'],
        evidenceIds: ['esska_2024_part1'],
      }
    : isConservativePrimary
    ? {
        id: 'conservative_treatment',
        titleCs: 'Konzervativní léčba',
        status: 'primary_recommended',
        statusLabelCs: 'Primárně doporučeno',
        summaryCs: isIsolatedPain
          ? `U bolesti bez objektivní instability (${phenotype.shortBadgeCs}) je primární strukturovaná fyzioterapie; rekonstrukce MPFL se neindikuje ani při přítomné trochleární dysplazii.`
          : highRiskFirstTimeDeferredByPref
          ? `V souladu s preferencí pacienta (${prefLabel}) a ESSKA 2024 je i při přítomných rizikových faktorech první luxace zvolen primárně strukturovaný konzervativní postup s jasnými kritérii přehodnocení.`
          : `Primární strukturovaný rehabilitační plán (${freqLabel}, ${limLabel}) s krátkodobou úlevovou imobilizací max. 1–2 týdny a časným funkčním vedením.`,
        rationaleCs: isIsolatedPain
          ? 'Dejour (2025) a ESSKA 2024 potvrzují, že izolovaná přední bolest bez luxace a pozitivity apprehension testu není indikací k MPFL rekonstrukci.'
          : 'Vysoké riziko recidivy neznamená automaticky nutnost operace; základem u nekomplikované první luxace či nerehabilitované subluxace je cílená fyzioterapie a posílení extenzorového a kyčelního svalstva.',
        actionItemsCs: [
          'Strukturovaný 3fázový rehabilitační protokol (viz detail níže)',
          'Krátkodobá ortéza pouze k akutní úlevě (max. 1–2 týdny)',
          'Kontrola progrese po 6 a 12 týdnech s hodnocením apprehension testu',
        ],
        evidenceIds: ['esska_2024_part2', 'dejour_2025_current'],
      }
    : strategy === 'surgical_consider_high_risk'
    ? {
        id: 'conservative_treatment',
        titleCs: 'Konzervativní léčba',
        status: 'conditional_option',
        statusLabelCs: 'Plnohodnotná alternativa',
        summaryCs:
          'I u vysoce rizikové první luxace bez OCF zůstává cílená 3–6měsíční rehabilitace plnohodnotnou alternativou k časné operaci, zvláště pokud si pacient přeje vyhnout primárnímu výkonu.',
        rationaleCs:
          'Konsenzus ESSKA 2024 Part 2 zdůrazňuje povinnost strukturované RHB po první luxaci a absenci jednoznačné povinnosti operovat pouze na základě anatomických rizik.',
        actionItemsCs: [
          '3–6měsíční strukturovaná RHB při aktivním sledování stability',
          'Re-evaluace při nové subluxaci nebo přetrvávajícím omezení',
        ],
        evidenceIds: ['esska_2024_part2', 'balcarek_2014_piss'],
      }
    : {
        id: 'conservative_treatment',
        titleCs: 'Konzervativní léčba',
        status: 'conditional_option',
        statusLabelCs:
          rehabStatus === 'completed_ineffective'
            ? 'RHB již selhala – prehabilitace'
            : 'Předoperační optimalizace',
        summaryCs:
          rehabStatus === 'completed_ineffective'
            ? 'Strukturovaná rehabilitace byla absolvována bez dostatečného efektu; nadále slouží jako předoperační optimalizace síly kvadricepsu a rozsahu pohybu.'
            : 'Před plánovaným stabilizačním výkonem (včetně OCF či recidivující OPI) udržovat rozsah pohybu a aktivaci kvadricepsu v rámci prehabilitace.',
        rationaleCs:
          'ESSKA 2024 doporučuje obnovit plný rozsah pohybu a minimalizovat útlum kvadricepsu před operací k prevenci artrofibrózy.',
        actionItemsCs: [
          'Předoperační kontrola plné extenze a kontroly otoku',
          'Pooperační návaznost na 3fázový rehabilitační rámec',
        ],
        evidenceIds: ['esska_2024_part2'],
      };

  // Track 2: Podmíněné zvážení časné operace
  const conditionalEarlyStatus: TherapeuticTrackOption['status'] = hasAcuteRedFlag
    ? 'interrupted_urgent'
    : strategy === 'surgical_urgent_osteochondral' || strategy === 'surgical_consider_high_risk'
    ? 'primary_recommended'
    : phenotype.phenotypeId === 'first_time_dislocation' && !isIsolatedPain
    ? 'conditional_option'
    : 'not_indicated';

  const conditionalEarlyTrack: TherapeuticTrackOption = {
    id: 'conditional_early_surgery',
    titleCs: 'Podmíněné zvážení časné operace',
    status: conditionalEarlyStatus,
    statusLabelCs: hasAcuteRedFlag
      ? 'Přerušeno urgentním stavem'
      : strategy === 'surgical_urgent_osteochondral'
      ? 'Indikováno (OCF / časná revize)'
      : strategy === 'surgical_consider_high_risk'
      ? 'K zvážení (sdílené rozhodnutí)'
      : conditionalEarlyStatus === 'conditional_option'
      ? 'Podmíněná možnost při selhání/preferenci'
      : 'Nepoužije se',
    summaryCs: hasAcuteRedFlag
      ? 'Akutní traumatologický nález (blokáda, nereponovaná luxace, fraktura či ruptura extenzorů) má přednost před elektivní rozvahou časné stabilizace.'
      : strategy === 'surgical_urgent_osteochondral'
      ? 'Dislokovaný osteochondrální fragment vyžaduje časnou operační refixaci či biologickou obnovu chrupavky současně s rekonstrukcí MPFL (bez čekání na selhání RHB).'
      : strategy === 'surgical_consider_high_risk'
      ? `První luxace s rizikovými faktory (${
          riskStratification.pissEnabled
            ? `validované PISS ${riskStratification.pissScore}/7`
            : `vysoká sportovní zátěž / funkční omezení`
        }, ${limLabel}, preference: ${prefLabel}) opravňuje individuální nabídku časné rekonstrukce MPFL (observační / konsenzuální opora ESSKA 2024).`
      : conditionalEarlyStatus === 'conditional_option'
      ? highRiskFirstTimeDeferredByPref
        ? 'Anatomické riziko první luxace je zvýšené, avšak respektujeme preferenci konzervativní léčby; časná MPFL zůstává záložní možností při selhání RHB či nové epizodě.'
        : 'U nekomplikované první luxace bez OCF a s nízkým rizikem není časná operace primárně nutná; přichází v úvahu až při selhání RHB nebo recidivě.'
      : 'Týká se první epizody luxace či akutního OCF; u chronické/recidivující či čistě bolestivé problematiky se neuplatňuje.',
    rationaleCs:
      strategy === 'surgical_urgent_osteochondral'
        ? 'Dle ESSKA 2024 Part 2 je u fragmentů ≥ 1 cm² v kontaktní zóně nutná časná záchrana chrupavky spolu s rekonstrukcí MPFL (rekonstrukce > sutura).'
        : 'První luxace nesmí být automaticky vedena čistě konzervativně při vysoké sportovní zátěži, anatomických prediktorech nebo OCF – zároveň však ani vysoké PISS samo o sobě bez preference pacienta operaci nevynucuje.',
    actionItemsCs:
      strategy === 'surgical_urgent_osteochondral'
        ? [
            'Časná refixace / biologická rekonstrukce OCF fragmentu',
            'Souběžná rekonstrukce MPFL (při otevřených fýzách fyze šetřící)',
          ]
        : conditionalEarlyStatus === 'primary_recommended' ||
          conditionalEarlyStatus === 'conditional_option'
        ? [
            'Konzultace s pacientem o přínosech a rizicích časné MPFL vs. 3–6 měs. RHB',
            'Využití strukturovaného PISS (u 1. luxace) a preference pacienta',
          ]
        : ['Postup dle primární elektivní nebo konzervativní větve'],
    evidenceIds: ['esska_2024_part2', 'balcarek_2014_piss'],
  };

  // Track 3: Zvážení elektivní stabilizační operace („menu à la carte“)
  const electiveStatus: TherapeuticTrackOption['status'] = hasAcuteRedFlag
    ? 'interrupted_urgent'
    : strategy === 'surgical_urgent_osteochondral'
    ? 'interrupted_urgent'
    : strategy === 'surgical_indicated'
    ? 'primary_recommended'
    : isIsolatedPain
    ? 'not_indicated'
    : isRecurrentOrHabitual || isRefractorySubjectiveInstability
    ? 'conditional_option'
    : anamnesis.dislocationPattern === 'recurrent_subluxation' ||
      anamnesis.dislocationPattern === 'subjective_instability'
    ? 'conditional_option'
    : 'not_indicated';

  const electiveProcNames = recommendedProcedures.map((p) => p.shortNameCs).join(' + ');

  const electiveTrack: TherapeuticTrackOption = {
    id: 'elective_stabilization',
    titleCs: 'Zvážení elektivní stabilizační operace (menu à la carte)',
    status: electiveStatus,
    statusLabelCs: hasAcuteRedFlag
      ? 'Přerušeno urgentním stavem'
      : strategy === 'surgical_urgent_osteochondral'
      ? 'Elektivní kostní kroky odloženy'
      : electiveStatus === 'primary_recommended'
      ? 'Indikováno (menu à la carte)'
      : electiveStatus === 'conditional_option'
      ? 'Zvážit při selhání RHB / dle preference'
      : 'Neindikováno',
    summaryCs: hasAcuteRedFlag
      ? 'Elektivní stabilizační program je pozastaven do vyřešení akutní traumatologické situace.'
      : strategy === 'surgical_urgent_osteochondral'
      ? 'Při akutním OCF je komplexní elektivní kostní „menu à la carte“ přerušeno ve prospěch časné refixace fragmentu a stabilizace MPFL.'
      : isIsolatedPain
      ? 'U bolesti bez objektivní instability (PPS / PPI s negativním apprehension testem) NENÍ stabilizační operace MPFL indikována, a to ani při nálezu trochleární dysplazie na MRI.'
      : electiveStatus === 'primary_recommended'
      ? `Personalizovaná operační stabilizace dle anatomických driverů (${
          electiveProcNames || 'MPFL rekonstrukce'
        }), zohledňující ${freqLabel}, ${limLabel} a fýzy (${anamnesis.physealStatus}).`
      : 'U dosud nerehabilitované subluxace nebo po efektivní RHB je elektivní operace až druhou linií při přetrvávajícím omezení a pozitivním apprehension testu.',
    rationaleCs: isIsolatedPain
      ? 'Samotná morfologická dysplazie na MRI bez klinické instability (Dejour 2025) neindikuje stabilizaci MPFL; výjimkou může být pouze selhání RHB s korelující chondropatií pro izolovanou odlehčující AMZ.'
      : 'Objektivní recidivující instabilita (OPI), habituální luxace či refrakterní subluxace s pozitivním apprehension testem vyžadují rekonstrukci MPFL a cílenou korekci kostních prediktorů selhání (bump, alta, TT–TG, torze, valgus).',
    actionItemsCs:
      recommendedProcedures.length > 0 && strategy === 'surgical_indicated'
        ? recommendedProcedures.map((p) => `${p.shortNameCs}: ${p.technicalNotesCs}`)
        : isIsolatedPain
        ? ['Neindikovat MPFL ani trochleoplastiku na základě izolovaného MRI nálezu']
        : ['Vyčkat na efekt 3–6měsíční strukturované fyzioterapie před indikací výkonu'],
    evidenceIds: isIsolatedPain
      ? ['dejour_2025_current', 'esska_2024_part2']
      : ['dejour_2021_guidelines', 'dejour_2025_current', 'dandu_2025_mpfl_failure'],
  };

  // Track 4: Doplnění vyšetření
  const workupStatus: TherapeuticTrackOption['status'] =
    diagnosticWorkupGapsCs.length > 0 ? 'required_workup' : 'not_indicated';

  const workupTrack: TherapeuticTrackOption = {
    id: 'additional_workup',
    titleCs: 'Doplnění vyšetření',
    status: workupStatus,
    statusLabelCs:
      workupStatus === 'required_workup'
        ? `Nutno doplnit (${diagnosticWorkupGapsCs.length})`
        : 'Diagnostika kompletní',
    summaryCs:
      workupStatus === 'required_workup'
        ? 'Před finálním operačním či definitivním indikačním rozhodnutím chybí klíčové klinické nebo zobrazovací údaje (nelze je interpretovat jako normální).'
        : 'Všechny klíčové klinické testy a základní či podmíněně spuštěné zobrazovací parametry jsou zadané a v validním rozsahu.',
    rationaleCs:
      'ESSKA 2024 Part 1 i Dejour (2021/2025) vyžadují pro správné „menu à la carte“ znát objektivitu instability (apprehension), stav fýz, CDI, modalitu TT-TG a MRI stav MPFL i chrupavky.',
    actionItemsCs:
      diagnosticWorkupGapsCs.length > 0
        ? diagnosticWorkupGapsCs
        : ['Bez dalších nezbytných diagnostických požadavků'],
    evidenceIds: ['esska_2024_part1', 'white_2021_radiologic'],
  };

  // Track 5: Specializované posouzení komplikovaného případu
  const complexReasons: string[] = [];
  if (phenotype.phenotypeId === 'habitual_or_obligatory_dislocation') {
    complexReasons.push('habituelní či obligátní luxace pately (vyžaduje komplexní uvolnění a etapovou realignaci)');
  }
  if (phenotype.phenotypeId === 'revision_instability') {
    complexReasons.push('revizní instabilita po předchozí stabilizační operaci (hodnocení malpozice tunelu a přehlédnutých kostních driverů)');
  }
  if (recommendedProcedures.some((p) => p.category === 'rotational_coronal_osteotomy')) {
    complexReasons.push('indikace torzní či osové osteotomie (derotační DFO / tibiální osteotomie / varizační osteotomie)');
  }
  if (
    recommendedProcedures.some((p) => p.procedureId === 'trochleoplasty_bereiter_dejour') &&
    recommendedProcedures.some((p) => p.category === 'distal_realignment')
  ) {
    complexReasons.push('kombinovaný víceúrovňový kostní výkon (trochleoplastika + osteotomie TT + MPFL)');
  }
  if (
    (anamnesis.physealStatus === 'open' || anamnesis.physealStatus === 'unknown') &&
    ((bump !== null && bump >= 5) ||
      imaging.trochlearDysplasia === 'dejour_B' ||
      imaging.trochlearDysplasia === 'dejour_D' ||
      (ttTg !== null && ttTg >= (ttTgMod === 'mri' ? 15 : 20)))
  ) {
    complexReasons.push('pediatrický/adolescentní pacient s otevřenými fýzami a těžkou kostní malalignitou');
  }
  if (
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    imaging.pfOsteoarthritisStatus === 'present'
  ) {
    complexReasons.push('přítomná patelofemorální artróza (omezení kostních korekcí a zvážení záchranných postupů)');
  }
  if (
    ttTg !== null &&
    ttTgMod !== null &&
    ttTg >= (ttTgMod === 'mri' ? 15 : 20) &&
    ((imaging.ttPclMm !== null && imaging.ttPclMm < 21) ||
      imaging.trochlearGrooveMedialization === 'present' ||
      (imaging.tibiofemoralRotationDeg !== null &&
        imaging.tibiofemoralRotationDeg !== undefined &&
        imaging.tibiofemoralRotationDeg > 10))
  ) {
    complexReasons.push('diskrepantní etiologie vysokého TT-TG (normální TT-PCL, medializace žlábku či TF rotace)');
  }
  if (cdi !== null && cdi < 0.8) {
    complexReasons.push('patella baja (CDI < 0,80 – vyžaduje vyloučení iatrogenního zkrácení)');
  }

  const complexStatus: TherapeuticTrackOption['status'] = hasAcuteRedFlag
    ? 'interrupted_urgent'
    : isComplexCase || complexReasons.length > 0
    ? strategy === 'conservative_primary'
      ? 'conditional_option'
      : 'primary_recommended'
    : 'not_indicated';

  const complexTrack: TherapeuticTrackOption = {
    id: 'specialized_complex_consultation',
    titleCs: 'Specializované posouzení komplikovaného případu',
    status: complexStatus,
    statusLabelCs: hasAcuteRedFlag
      ? 'Po akutní stabilizaci'
      : complexStatus === 'primary_recommended'
      ? 'Doporučeno specializované centrum'
      : complexStatus === 'conditional_option'
      ? 'Zvážit při selhání léčby'
      : 'Není nutné',
    summaryCs:
      complexReasons.length > 0
        ? `Identifikované komplexní rysy (${complexReasons.join('; ')}) překračují standardní izolovanou rekonstrukci MPFL a vyžadují multioborové či specializované patelofemorální posouzení.`
        : 'Případ nevykazuje komplexní revizní, víceetážové torzní, habituální či těžké chondro-artrotické komplikace.',
    rationaleCs:
      'Víceúrovňové kostní výkony (trochleoplastika, derotační osteotomie, revize tunelu s osteolýzou či dětské kombinované deformace) mají významnou křivku učení a vyžadují zkušené specializované pracoviště.',
    actionItemsCs:
      complexReasons.length > 0
        ? [
            ...complexReasons.map((r) => `Posoudit: ${r}`),
            'Konzultace specializovaného patelofemorálního týmu před definitivním operačním výkonem',
          ]
        : ['Standardní ortopedické vedení dle vybraného plánu'],
    evidenceIds: [
      'dejour_2025_current',
      'aljadaan_2025_trochleoplasty',
      'klasan_2024_dfo',
      'nelitz_2013_pediatric',
    ],
  };

  const sharedDecisionNotesCs: string[] = [
    `Preference pacienta (${prefLabel}) a funkční omezení (${limLabel}) byly aktivně zohledněny při volbě terapeutické větve.`,
  ];
  if (phenotype.phenotypeId === 'first_time_dislocation' && !hasDisplacedOcf && !hasAcuteRedFlag) {
    sharedDecisionNotesCs.push(
      'První luxace pately neznamená automaticky konzervativní postup a vysoké riziko recidivy neznamená automaticky nutnost operace (ESSKA 2024 Part 2).'
    );
  }
  if (isIsolatedPain) {
    sharedDecisionNotesCs.push(
      'U přední bolesti bez objektivní instability není přítomnost trochleární dysplazie na MRI důvodem k rekonstrukci MPFL.'
    );
  }

  return {
    tracks: [
      conservativeTrack,
      conditionalEarlyTrack,
      electiveTrack,
      workupTrack,
      complexTrack,
    ],
    osteochondralAssessment,
    ambiguousEvidenceAlternatives,
    sharedDecisionNotesCs,
  };
}
