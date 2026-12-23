import { validateImagingMeasurements } from '../data/measurementMethodologies';
import { computeAutoDejourV3 } from '../engine/dejourV3';
import {
  CombinedDeformityAssessment,
  CombinedDeformityInteraction,
  DejourV3Grade,
  PatientCase,
  TreatmentStrategy,
} from '../models/clinical';

export const SURGEON_DECISION_DISCLAIMER_CS =
  'Operační plán, výběr technické varianty i případný rozsah korekce vždy podléhají konečnému klinickému a peroperačnímu rozhodnutí ošetřujícího operatéra.';

export interface CombinedDeformitySignals {
  activeDriversCount: number;
  shouldDeferMedialTtoToDddfo: boolean;
  shouldDeferMedialTtoToTrochleoplasty: boolean;
  shouldDeferMedialTtoToValgus: boolean;
  hasOverlappingLateralVector: boolean;
  hasOverlappingContactLoad: boolean;
}

export interface CombinedDeformityResult {
  assessment: CombinedDeformityAssessment;
  signals: CombinedDeformitySignals;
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

export function assessCombinedDeformities(
  patientCase: PatientCase,
  strategy: TreatmentStrategy
): CombinedDeformityResult {
  const { anamnesis, clinical, imaging } = patientCase;
  const validation = validateImagingMeasurements(imaging);
  const effectiveV3 = getEffectiveV3(imaging);

  const cdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const spe = validation.speState === 'valid' ? imaging.speRatio ?? null : null;
  const ttTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgMod = imaging.ttTgModality ?? null;
  const ttPcl = imaging.ttPclMm ?? null;
  const bump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const tfRot = imaging.tibiofemoralRotationDeg ?? null;
  const anteversion = imaging.femoralAnteversionDeg ?? null;
  const tibialTorsion = imaging.externalTibialTorsionDeg ?? null;
  const valgus = imaging.mechanicalValgusDeg ?? null;

  const torsionMethod = imaging.torsionMeasurementMethod ?? 'not_specified';
  const antSevereThresh =
    torsionMethod === 'waidelich'
      ? 35
      : torsionMethod === 'murphy' || torsionMethod === 'hernandez'
      ? 28
      : 30;
  const antGreyThresh = torsionMethod === 'waidelich' ? 25 : 20;

  const ttTgPathoThresh = ttTgMod === 'mri' ? 15 : 20;
  const ttTgBorderThresh = ttTgMod === 'mri' ? 13 : 17;
  const isTtTgPatho = ttTgMod !== null && ttTg !== null && ttTg >= ttTgPathoThresh;
  const isTtTgBorderlineOrPatho =
    ttTgMod !== null && ttTg !== null && ttTg >= ttTgBorderThresh;
  const hasSevereIndependentTtPcl = ttPcl !== null && ttPcl >= 24;

  const hasHighGradeDysplasia =
    imaging.trochlearDysplasia === 'dejour_B' ||
    imaging.trochlearDysplasia === 'dejour_D' ||
    effectiveV3 === 'grade_3' ||
    (bump !== null && bump >= 5);
  const hasModerateDysplasia =
    !hasHighGradeDysplasia &&
    (imaging.trochlearDysplasia === 'dejour_C' || effectiveV3 === 'grade_2');
  const hasAnySignificantDysplasia = hasHighGradeDysplasia || hasModerateDysplasia;

  const hasStrongTrochleaIndication =
    hasHighGradeDysplasia &&
    (clinical.jSign === 'marked' ||
      anamnesis.dislocationPattern === 'habitual_or_fixed' ||
      (Boolean(anamnesis.previousStabilizationSurgery) &&
        anamnesis.previousStabilizationSurgery !== 'none')) &&
    !(bump !== null && bump < 5);

  const hasSignificantAlta =
    (cdi !== null && cdi >= 1.3) ||
    (cdi !== null && cdi > 1.2 && (clinical.jSign === 'marked' || (spe !== null && spe < 0.45))) ||
    (spe !== null && spe < 0.45);

  const torsionClin =
    clinical.suspectedTorsionStatus ?? (clinical.suspectedTorsion ? 'positive' : 'negative');
  const hasClinicalMaltrackingForTorsion =
    torsionClin === 'positive' || clinical.jSign === 'marked' || clinical.jSign === 'mild';

  const hasFemoralTorsionDriver = anteversion !== null && anteversion > antGreyThresh;
  const hasStrongDdfO =
    anteversion !== null && anteversion >= antSevereThresh && hasClinicalMaltrackingForTorsion;

  const hasTibialTorsionDriver = tibialTorsion !== null && tibialTorsion > 30;

  const valgusClin =
    clinical.clinicalValgusStatus ?? (clinical.suspectedValgus ? 'positive' : 'negative');
  const hasValgusDriver = (valgus !== null && valgus > 5) || valgusClin === 'positive';
  const hasMeasuredValgusOver5 = valgus !== null && valgus > 5;

  const hasAnyChondropathy =
    imaging.cartilageStatus === 'focal_partial' ||
    imaging.cartilageStatus === 'focal_full_thickness' ||
    imaging.chondralLesionStatus === 'present';

  // Count distinct anatomical drivers present
  let activeDriversCount = 0;
  if (hasAnySignificantDysplasia) activeDriversCount += 1;
  if (hasSignificantAlta) activeDriversCount += 1;
  if (isTtTgBorderlineOrPatho) activeDriversCount += 1;
  if (hasFemoralTorsionDriver || hasTibialTorsionDriver) activeDriversCount += 1;
  if (hasValgusDriver) activeDriversCount += 1;

  const shouldDeferMedialTtoToDddfo =
    hasStrongDdfO && isTtTgBorderlineOrPatho && !hasSevereIndependentTtPcl;
  const shouldDeferMedialTtoToTrochleoplasty =
    hasStrongTrochleaIndication &&
    isTtTgBorderlineOrPatho &&
    !hasSevereIndependentTtPcl &&
    anamnesis.physealStatus !== 'open';
  const shouldDeferMedialTtoToValgus =
    hasMeasuredValgusOver5 && isTtTgBorderlineOrPatho && !hasSevereIndependentTtPcl;

  const isSurgicalCandidate =
    strategy === 'surgical_indicated' ||
    strategy === 'surgical_consider_high_risk' ||
    strategy === 'surgical_urgent_osteochondral';

  const interactions: CombinedDeformityInteraction[] = [];
  const overlappingWarnings: string[] = [];

  // 1. DDFO -> TT-TG interaction
  if (
    hasFemoralTorsionDriver &&
    (isTtTgBorderlineOrPatho ||
      (tfRot !== null && tfRot > 10) ||
      hasAnySignificantDysplasia ||
      hasSignificantAlta)
  ) {
    interactions.push({
      id: 'INT_DDFO_TT_TG',
      mechanismCs: 'Derotační osteotomie femuru (DDFO) může změnit TT–TG',
      involvedProcedureIds: ['derotation_dfo', 'tto_elmslie_trillat', 'tto_fulkerson'],
      interactionExplanationCs: `Zevní rotace distálního femuru (při anteverzi ${anteversion}°) stáčí trochleární žlábek laterálně vůči tibii, a přímo tak mění (často snižuje) výsledné TT–TG${
        ttTg !== null ? ` (aktuálně ${ttTg} mm)` : ''
      }.`,
      overcorrectionRiskCs: isTtTgBorderlineOrPatho
        ? 'Mechanické přidání kostní medializace TT k DDFO bez přepočtu po korekci torze nese vysoké riziko nadbytečné mediální korekce a přetížení mediálního kompartmentu.'
        : 'Při kombinaci s další kostní korekcí sledovat vliv rotace femuru na efektivní postavení žlábku.',
      sequencingRecommendationCs: shouldDeferMedialTtoToDddfo
        ? 'Upřednostnit řešení femorální torze (+ MPFL); medializaci TT ponechat pouze podmíněně pro perzistující patologický TT–PCL nebo reziduální maltracking po korekci anteverze.'
        : 'Rozlišit TT–PCL a plánovat případnou reziduální TTO teprve po zohlednění korekce anteverze na CT profilu.',
      evidenceIds: ['klasan_2024_dfo', 'seitlinger_2012_ttpcl', 'dejour_2025_current'],
    });
    if (isTtTgBorderlineOrPatho) {
      overlappingWarnings.push(
        'Překrývající se korekce laterálního vektoru (DDFO + medializace TT): derotace femuru mění polohu žlábku i TT–TG – neindikovat obě osteotomie mechanicky souběžně bez rozlišení TT–PCL pro riziko nadbytečné mediální korekce.'
      );
    }
  }

  // 2. Trochleoplasty -> trochlear groove position
  if (
    hasAnySignificantDysplasia &&
    (isTtTgBorderlineOrPatho ||
      hasSignificantAlta ||
      hasFemoralTorsionDriver ||
      (imaging.patellarTiltDeg !== null && imaging.patellarTiltDeg >= 15))
  ) {
    interactions.push({
      id: 'INT_TROCHLEOPLASTY_GROOVE',
      mechanismCs: 'Trochleoplastika může změnit polohu trochleárního žlábku',
      involvedProcedureIds: [
        'trochleoplasty_bereiter_dejour',
        'tto_elmslie_trillat',
        'tto_fulkerson',
        'lateral_lengthening',
      ],
      interactionExplanationCs:
        'Sulcus-deepening trochleoplastika odstraňuje supratrochleární bump a formuje nový žlábek, čímž přímo mění polohu dna sulku (typicky lateralizací či re-centrací žlábku) a koriguje efektivní TT–TG i sekundární patelární tilt.',
      overcorrectionRiskCs: isTtTgBorderlineOrPatho
        ? 'Mechanické sečtení trochleoplastiky a plné medializace TT (bez korekce cíle podle nového žlábku) hrozí nadbytečnou korekcí TT–TG a mediálním přetížením či ztrátou flexe.'
        : 'Spolu s výkonem na retinakulu je nutné ověřit pasivní stabilitu po remodelaci žlábku, aby nedošlo k přepětí.',
      sequencingRecommendationCs: shouldDeferMedialTtoToTrochleoplasty
        ? 'Neprovádět rutinní aditivní medializaci TT pouze podle vstupního TT–TG před re-centrací žlábku; medializaci TT zvažovat jen podmíněně při vysokém nezávislém TT–PCL či perzistující lateralizaci.'
        : 'Pokud jsou přítomny oba nezávislé drivery (těžký bump/dysplazie i vysoké TT–PCL), korigovat TTO obezřetně po posouzení výsledného vedení žlábku bez prostého sčítání posunů.',
      evidenceIds: ['dejour_2025_mri_v3', 'aljadaan_2025_trochleoplasty', 'dejour_2021_guidelines'],
    });
    if (isTtTgBorderlineOrPatho) {
      overlappingWarnings.push(
        'Překrývající se korekce žlábku a distálního vektoru (trochleoplastika + medializace/AMZ TT): prohloubení a přetvoření trochley mění efektivní TT–TG – vyvarovat se aditivního přetažení pately mediálně.'
      );
    }
  }

  // 3. Coronal axial correction -> lateral extensor pull
  if (
    hasValgusDriver &&
    (isTtTgBorderlineOrPatho || hasAnySignificantDysplasia || hasSignificantAlta || hasFemoralTorsionDriver)
  ) {
    interactions.push({
      id: 'INT_AXIAL_LATERAL_PULL',
      mechanismCs: 'Osová korekce může ovlivnit laterální tah extenzorového aparátu',
      involvedProcedureIds: [
        'varus_dfo',
        'guided_growth_valgus',
        'tto_elmslie_trillat',
        'tto_fulkerson',
      ],
      interactionExplanationCs: `Varizační korekce koronární valgozity (${
        valgus !== null ? `HKA ${valgus}°` : 'klinické valgum'
      }) narovnává osu femuru a tibie, snižuje Q-úhel a redukuje laterálně směřující tah čtyřhlavého svalu a patelární šlachy.`,
      overcorrectionRiskCs: isTtTgBorderlineOrPatho
        ? 'Souběžná paušální medializace TT k varizační korekci může vést k nadbytečné redukci laterálního vektoru a mediálnímu přetížení.'
        : 'Současná změna frontální i rotační osy při kombinované osteotomii femuru vyžaduje přísnou kontrolu kloubní linie (mLDFA/MPTA).',
      sequencingRecommendationCs:
        anamnesis.physealStatus === 'open'
          ? 'U otevřených fýz nejprve korigovat valgozitu řízeným růstem spolu s fyze šetřící MPFL; kostní TTO je kontraindikována a její potřeba se přehodnocuje až po uzávěru fýz.'
          : 'Při současné valgozitě > 5° a hraničním/středním TT–TG zvážit nejprve korekci osy (+ MPFL) a TTO medializaci indikovat jen při potvrzené nezávislé lateralizaci TT–PCL.',
      evidenceIds: ['dejour_2025_current', 'dejour_2021_guidelines', 'nelitz_2013_pediatric'],
    });
    if (isTtTgBorderlineOrPatho && anamnesis.physealStatus !== 'open') {
      overlappingWarnings.push(
        'Překrývající se korekce laterálního tahu (osová varizace + medializace TT): narovnání mechanické osy snižuje Q-úhel – hrozí riziko nadbytečné mediální korekce při mechanickém spojení obou výkonů.'
      );
    }
  }

  // 4. Distalization -> engagement and contact ratios
  if (
    hasSignificantAlta &&
    (hasAnySignificantDysplasia || isTtTgBorderlineOrPatho || hasAnyChondropathy || (spe !== null && spe < 0.45))
  ) {
    interactions.push({
      id: 'INT_DISTALIZATION_CONTACT',
      mechanismCs: 'Distalizace ovlivňuje engagement (SPE) a patelofemorální kontaktní poměry',
      involvedProcedureIds: [
        'tto_distalization',
        'tto_combined_medial_distal',
        'trochleoplasty_bereiter_dejour',
        'cartilage_restoration',
      ],
      interactionExplanationCs: `Distalizace tuberositas tibiae přibližuje patelu k trochleárnímu žlábku v časné flexi (zvyšuje SPE${
        spe !== null ? `, aktuálně ${spe.toFixed(2)}` : ''
      }), avšak současně posouvá kontaktní zónu proximálně na patele a zvyšuje nitrokloubní kompresní síly.`,
      overcorrectionRiskCs:
        hasAnySignificantDysplasia && hasAnyChondropathy
          ? 'Kombinace distalizace s trochleoplastikou či přítomnou chondropatií zvyšuje kumulativní kontaktní tlaky v PF skloubení a nese riziko iatrogenní patella baja, bolesti či omezení flexe.'
          : 'Příliš agresivní distalizace při zachovaném SPE nebo v kombinaci s dalšími výkony vede k iatrogenní patella baja (CDI < 0,80) a impingementu.',
      sequencingRecommendationCs:
        'Nekorigovat distalizací naslepo pouze podle čísel; ověřit CDI i sagitální engagement SPE a v kombinaci s trochleoplastikou pečlivě vyvážit hloubku žlábku, výšku vstupu i napětí MPFL.',
      evidenceIds: ['dejour_2021_guidelines', 'dandu_2025_mpfl_failure', 'aljadaan_2025_trochleoplasty'],
    });
    if (hasStrongTrochleaIndication || hasAnyChondropathy) {
      overlappingWarnings.push(
        'Kumulativní ovlivnění engagementu a kontaktních poměrů (distalizace TT + trochleoplastika/chondropatie): zohlednit nárůst kontaktních tlaků v PF kloubu a hlídat, aby nevznikla iatrogenní patella baja ani přepětí.'
      );
    }
  }

  // 5. Medialization -> patellofemoral load distribution
  if (
    isTtTgBorderlineOrPatho &&
    (hasAnyChondropathy ||
      hasSignificantAlta ||
      hasAnySignificantDysplasia ||
      hasFemoralTorsionDriver ||
      hasValgusDriver ||
      hasTibialTorsionDriver)
  ) {
    interactions.push({
      id: 'INT_MEDIALIZATION_LOAD',
      mechanismCs: 'Medializace mění rozložení femoropatelárního zatížení',
      involvedProcedureIds: [
        'tto_elmslie_trillat',
        'tto_fulkerson',
        'tto_combined_medial_distal',
      ],
      interactionExplanationCs:
        'Medializace tuberositas tibiae (Elmslie–Trillat i Fulkersonova AMZ) přesouvá přenos sil z laterální facety směrem na mediální a centrální/proximální část pately a mění rozložení kontaktního zatížení v celém kloubu.',
      overcorrectionRiskCs: hasAnyChondropathy
        ? `Při současné chondropatii (lokalizace: ${
            imaging.chondralLocation ?? 'neurčena'
          }) nebo při souběhu s jiným kostním výkonem může nadměrná medializace způsobit přetížení mediální/proximální chrupavky a zhoršení bolesti.`
        : 'V kombinaci s jinými výkony měnícími laterální tah (DDFO, trochleoplastika, varus DFO) může prostá medializace vyvolat mediální hyperkompresi či iatrogenní subluxaci.',
      sequencingRecommendationCs:
        'Rozlišit čistou medializaci vs. Fulkersonovu AMZ dle přesné lokalizace chondrálních lézí na MRI a nesčítat mechanicky posuny při současné torzní, osové či trochleární korekci.',
      evidenceIds: ['fulkerson_1990_amz', 'dejour_2021_guidelines', 'seitlinger_2012_ttpcl'],
    });
  }

  const hasOverlappingLateralVector =
    [
      hasStrongDdfO || (tibialTorsion !== null && tibialTorsion >= 40),
      hasStrongTrochleaIndication || hasModerateDysplasia,
      hasMeasuredValgusOver5,
      isTtTgBorderlineOrPatho,
    ].filter(Boolean).length >= 2;

  const hasOverlappingContactLoad =
    [hasSignificantAlta, isTtTgBorderlineOrPatho, hasAnySignificantDysplasia, hasAnyChondropathy]
      .filter(Boolean).length >= 2;

  const hasCombinedDeformities = activeDriversCount >= 2 || interactions.length > 0;

  let summaryCs: string;
  if (!isSurgicalCandidate) {
    summaryCs = hasCombinedDeformities
      ? `Detekováno ${activeDriversCount} souběžných anatomických odchylek (${interactions.length} biomechanických interakcí), avšak při aktuálním nechirurgickém postupu se kombinované kostní korekce neindikují.`
      : 'V aktuální klinické rozvaze nejsou přítomny kombinované kostní deformity vyžadující řešení interakcí více osteotomií.';
  } else if (hasCombinedDeformities) {
    summaryCs =
      overlappingWarnings.length > 0
        ? `Kombinovaná deformita (${activeDriversCount} aktivní anatomické odchylky): identifikováno překrývání biomechanických mechanismů. Systém neuplatňuje mechanické sčítání všech osteotomií a upozorňuje na riziko nadbytečné korekce.`
        : `Kombinovaná deformita (${activeDriversCount} aktivní anatomické odchylky): jednotlivé korekce nutno posuzovat ve vzájemné souvislosti bez slepého sčítání prahových hodnot.`;
  } else {
    summaryCs =
      'Přítomna izolovaná nebo jednoduchá anatomická odchylka bez klinicky významného překrývání více kostních výkonů.';
  }

  return {
    assessment: {
      hasCombinedDeformities,
      activeDriversCount,
      summaryCs,
      noMechanicalStackingPrincipleCs:
        'Výkonům nelze mechanicky sčítat indikace podle jednotlivých patologických čísel: každá osteotomie či remodelace mění geometrii sousedního segmentu, celkový tah extenzorů a kontaktní poměry v patelofemorálním kloubu.',
      interactions,
      overlappingCorrectionWarningsCs: overlappingWarnings,
      surgeonDecisionDisclaimerCs: SURGEON_DECISION_DISCLAIMER_CS,
    },
    signals: {
      activeDriversCount,
      shouldDeferMedialTtoToDddfo,
      shouldDeferMedialTtoToTrochleoplasty,
      shouldDeferMedialTtoToValgus,
      hasOverlappingLateralVector,
      hasOverlappingContactLoad,
    },
  };
}
