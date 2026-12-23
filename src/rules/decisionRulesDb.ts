import { getParameterInputState } from '../data/measurementMethodologies';
import {
  ClinicalDecisionRule,
  EvaluatedDecisionRule,
  EvidenceBasisNature,
  PopulationCohortId,
  RuleConditionCheck,
  RuleEvaluationContext,
  RuleEvidenceDomainState,
  ThreeDomainEvidenceProfile,
} from '../models/clinical';

export const RULES_DATABASE_VERSION = '2.2.0-ebm';
export const RULES_LAST_REVISED_ISO = '2026-12-22';

const BASIS_LABEL_CS: Record<EvidenceBasisNature, string> = {
  direct_diagnostic_validation: 'Diagnostická validační studie (přesnost / reprodukovatelnost)',
  observational_only: 'Pouze observační studie (Level III–IV, bez RCT)',
  expert_consensus: 'Expertní konsenzus (Level V, bez RCT)',
  observational_and_consensus: 'Observační data (Level III–IV) + expertní konsenzus (Level V, bez RCT)',
  prognostic_association_only: 'Pouze prognostická asociace (Level II–IV, bez důkazu léčebné superiority)',
  no_rct_available: 'Chybí randomizovaná klinická studie (RCT)',
  unverified_hypothesis: 'Neověřená hypotéza (neaktivní)',
};

const COHORT_LABEL_CS: Record<PopulationCohortId, string> = {
  first_time_dislocation: 'Po první luxaci pately',
  isolated_mpfl: 'Po izolované rekonstrukci MPFL',
  combined_procedures: 'Po kombinovaných výkonech (MPFL + kostní korekce)',
  general_or_non_instability: 'Obecná / předoperační či neinstabilní populace',
};

function domain(params: {
  applicable: boolean;
  statusMet: boolean;
  statusLabelCs: string;
  evidenceBasis: EvidenceBasisNature;
  validatedCohort: PopulationCohortId;
  clinicalOutcomePriorityCs: string;
  summaryCs: string;
  limitationCs: string;
}): RuleEvidenceDomainState {
  return {
    applicable: params.applicable,
    statusMet: params.statusMet,
    statusLabelCs: params.statusLabelCs,
    evidenceBasis: params.evidenceBasis,
    evidenceBasisLabelCs: BASIS_LABEL_CS[params.evidenceBasis],
    validatedCohort: params.validatedCohort,
    validatedCohortLabelCs: COHORT_LABEL_CS[params.validatedCohort],
    clinicalOutcomePriorityCs: params.clinicalOutcomePriorityCs,
    summaryCs: params.summaryCs,
    limitationCs: params.limitationCs,
  };
}

function unverifiedDomains(noteCs: string): ThreeDomainEvidenceProfile {
  return {
    diagnostic: domain({
      applicable: false,
      statusMet: false,
      statusLabelCs: 'Neaktivní (neověřené)',
      evidenceBasis: 'unverified_hypothesis',
      validatedCohort: 'general_or_non_instability',
      clinicalOutcomePriorityCs: 'Nepoužívá se pro klinické rozhodování.',
      summaryCs: noteCs,
      limitationCs: 'Pravidlo není validováno a je v enginu trvale vypnuto.',
    }),
    prognostic: domain({
      applicable: false,
      statusMet: false,
      statusLabelCs: 'Neaktivní (neověřené)',
      evidenceBasis: 'unverified_hypothesis',
      validatedCohort: 'general_or_non_instability',
      clinicalOutcomePriorityCs: 'Nepoužívá se pro predikci recidivy ani selhání.',
      summaryCs: noteCs,
      limitationCs: 'Chybí validace prognostické hodnoty pro konkrétní kohortu.',
    }),
    therapeutic: domain({
      applicable: false,
      statusMet: false,
      statusLabelCs: 'Neaktivní (neověřené)',
      evidenceBasis: 'unverified_hypothesis',
      validatedCohort: 'general_or_non_instability',
      clinicalOutcomePriorityCs: 'Nesmí vést k indikaci výkonu.',
      summaryCs: noteCs,
      limitationCs: 'Chybí důkaz zlepšení klinických výsledků.',
    }),
  };
}

export const DECISION_RULES_DATABASE: ClinicalDecisionRule[] = [
  // =========================================================================
  // 1. DIAGNOSTICKÉ HRANICE (IDENTIFIKACE ABNORMALITY – NE OPERAČNÍ INDIKACE)
  // =========================================================================
  {
    id: 'PFTP-DIAG-001',
    version: '2.0.0',
    titleCs: 'Trochleární dysplazie – kvalitativní (Dejour A–D) & kvantitativní MRI v3.0',
    ruleRole: 'diagnostic_threshold',
    clinicalDomainCs: 'Zobrazovací diagnostika – morfologie trochley femoris',
    populationCs: 'Pacienti vyšetřovaní pro podezření na femoropatelární dysplazii nebo instabilitu',
    targetCohort: 'general_or_non_instability',
    inputParametersCs: [
      'trochlearDysplasia (Dejour A–D)',
      'sulcusAngleDeg (°)',
      'lateralTrochlearInclinationDeg (LTI °)',
      'trochlearBumpMm (mm)',
    ],
    measurementMethodologyCs:
      'Boční pravý RTG snímek kolene (crossing sign, double contour, supratrochleární ostruha) a axiální/MPR řezy MRI kolene (Dejour v3.0: úhel sulku ≥ 157°, LTI < 14° na nejproximálnějším řezu s chrupavkou, centrální trochleární bump ≥ 5 mm v sagitální rovině).',
    activationConditionsCs:
      'Aktivuje se při záchytu Dejour typu A–D nebo při splnění kvantitativního MRI prahu Dejour 3.0 (SA ≥ 157°, LTI < 14° nebo bump ≥ 5 mm).',
    diagnosticThresholdCs:
      'Diagnostická evidence: Klasická kvalitativní klasifikace Dejour A–D vs. kvantitativní MRI v3.0 (SA ≥ 157° NEBO LTI < 14° a centrální bump ≥ 5 mm, Dejour 2025, DOI 10.1002/ksa.12539); literatura uvádí i LTI < 11° (Barbosa 2023). Dejour 3.0 byla validována především diagnosticky (odlišení OPI od kontrol), nikoli jako prediktor přínosu trochleoplastiky.',
    riskFactorSignificanceCs:
      'Prognostická evidence: Těžká dysplazie (Dejour B/D s bumpem) predikuje recidivu po izolovaném MPFL (OR 3,28, Dandu 2025); u první luxace dysplazie OR 4,15 (Huntington 2020).',
    indicationThresholdCs:
      'Terapeutická evidence: Není samostatnou indikací operace. Kvantitativní MRI klasifikace Dejour 3.0 ani kvalitativní typ B/D samy o sobě neprokazují, že prohlubující trochleoplastika přinese klinický benefit oproti MPFLR.',
    exclusionConditionsCs: [
      'Asymptomatická odchylka tvaru trochley nebo přední bolest bez objektivní instability (PPI/PPS)',
      'První nekomplikovaná luxace s nízkým celkovým rizikem (prioritou je konzervativní RHB)',
    ],
    contraindicationsCs: [
      'Samotné diagnostické měření nemá kontraindikaci; prohlubující trochleoplastiku kontraindikují otevřené fýzy a pokročilá PF artróza.',
    ],
    recommendedActionCs:
      'Rozlišovat klasickou (A–D) a kvantitativní MRI klasifikaci (3.0); diagnostickou validaci Dejour 3.0 nezaměňovat za indikační či terapeutický prediktor trochleoplastiky.',
    clinicalRationaleCs:
      'Dejour 3.0 byla validována především diagnosticky ke standardizaci MRI popisu dysplazie, nikoli prospektivně jako prediktor chirurgického přínosu prohlubující trochleoplastiky.',
    alternativesCs: [
      'Kvalitativní klasifikace Dejour A–D na pravém bočním RTG a axiálních řezech MRI/CT',
    ],
    evidenceIds: ['dejour_2025_mri_v3', 'dejour_1994', 'barbosa_2023_imaging', 'esska_2024_part1'],
    evidenceQualityCs:
      'Diagnostická případ–kontrola studie (Level III, Dejour 2025 v3.0), kohortová CT studie (Level III, Dejour 1994) a expertní konsenzus ESSKA (Level V). Žádná RCT neprokazuje paušální indikaci trochleoplastiky pouze podle čísla.',
    limitationsCs:
      'Klasifikace Dejour 3.0 je primárně diagnostický nástroj bez validované prediktivní hodnoty pro přínos trochleoplastiky.',
    conflictingInterpretations: [
      {
        topicCs: 'Diagnostický práh laterální trochleární inklinace (LTI)',
        interpretationACs:
          'Dejour et al. (KSSTA 2025, v3.0) stanovují na MPR MRI práh LTI < 14° (společně s úhlem sulku ≥ 157°).',
        sourceAId: 'dejour_2025_mri_v3',
        interpretationBCs:
          'Barbosa et al. (2023) a část starších studií užívají přísnější práh oploštění laterální facety LTI < 11°.',
        sourceBId: 'barbosa_2023_imaging',
      },
    ],
    verificationStatus: 'verified_active',
    verificationNoteCs:
      'Ověřeno z publikovaných abstraktů a indexovaných metadat (Dejour 2025, Dejour 1994, Barbosa 2023, ESSKA 2024 Part 1).',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const { imaging } = ctx.patientCase;
      const saState = getParameterInputState(
        imaging.sulcusAngleDeg,
        Boolean(imaging.sulcusAngleUnmeasurable),
        'sa'
      ).state;
      const ltiState = getParameterInputState(
        imaging.lateralTrochlearInclinationDeg,
        Boolean(imaging.ltiUnmeasurable),
        'lti'
      ).state;
      const bumpState = getParameterInputState(imaging.trochlearBumpMm, false, 'central_bump').state;
      const sulcus = saState === 'valid' ? imaging.sulcusAngleDeg ?? null : null;
      const lti = ltiState === 'valid' ? imaging.lateralTrochlearInclinationDeg ?? null : null;
      const bump = bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
      const hasQualitative = imaging.trochlearDysplasia !== 'none';
      const hasDirectV3 =
        Boolean(imaging.dejourV3Direct) &&
        imaging.dejourV3Direct !== 'none' &&
        imaging.dejourV3Direct !== 'grade_0';
      const hasQuant =
        saState === 'anatomically_unmeasurable' ||
        ltiState === 'anatomically_unmeasurable' ||
        (sulcus !== null && sulcus >= 157) ||
        (lti !== null && lti < 14) ||
        (bump !== null && bump >= 5);
      const met = hasQualitative || hasDirectV3 || hasQuant;
      const hasHighBump =
        (bump !== null && bump >= 5) ||
        imaging.trochlearDysplasia === 'dejour_B' ||
        imaging.trochlearDysplasia === 'dejour_D' ||
        imaging.dejourV3Direct === 'grade_3';

      return {
        diagnosticThresholdMet: met,
        indicationCriteriaMet: false,
        excluded: false,
        contraindicated: false,
        triggered: met,
        runtimeDetailCs:
          saState === 'out_of_range' || ltiState === 'out_of_range' || bumpState === 'out_of_range'
            ? 'Hodnota SA, LTI nebo centrálního bumpu je mimo validní rozsah – nutná kontrola měření.'
            : met
            ? 'Diagnostická hranice trochleární dysplazie překročena (anatomická identifikace – nikoli operační indikace).'
            : 'Morfologie trochley v mezích normy nebo bez zadaných patologických metrik.',
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: met,
            statusLabelCs: met ? 'Anatomická dysplazie identifikována' : 'Bez prokázané dysplazie',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'general_or_non_instability',
            clinicalOutcomePriorityCs: 'Slouží pouze k přesné anatomické klasifikaci tvaru trochley.',
            summaryCs: met
              ? 'Parametry (SA / LTI / bump / Dejour A–D) identifikují přítomnost trochleární dysplazie.'
              : 'Zadané parametry trochley nepřekračují diagnostický práh Dejour 3.0.',
            limitationCs: 'Morfologický nález na MRI sám neprokazuje klinickou instabilitu (OPI).',
          }),
          prognostic: domain({
            applicable: met,
            statusMet: hasHighBump,
            statusLabelCs: hasHighBump
              ? 'Prognostický prediktor selhání izolovaného MPFL'
              : 'Nízká či nejednotná prognostická váha',
            evidenceBasis: 'prognostic_association_only',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs:
              'Predikuje vyšší riziko recidivy v kohortě izolované rekonstrukce MPFL (Dandu 2025); u 1. luxace vstupuje pouze do validovaného PISS.',
            summaryCs: hasHighBump
              ? 'Těžká dysplazie / bump ≥ 5 mm je asociován se zvýšeným selháním izolované rekonstrukce MPFL.'
              : 'Mírná dysplazie nemá silnou samostatnou predikční hodnotu pro selhání MPFL.',
            limitationCs: 'Prognostická data z jedné kohorty (izolované MPFL) nelze automaticky přenášet na 1. luxaci či neinstabilní bolest.',
          }),
          therapeutic: domain({
            applicable: true,
            statusMet: false,
            statusLabelCs: 'Neprokazuje samostatnou indikaci operace',
            evidenceBasis: 'no_rct_available',
            validatedCohort: 'combined_procedures',
            clinicalOutcomePriorityCs:
              'Rozhodnutí o trochleoplastice musí vycházet z recidiv, J-signu, stavu chrupavky a rovnováhy komplikací (nikoli z normalizace SA/LTI/bumpu).',
            summaryCs:
              'Diagnostický práh ani Dejour typ B/D či typ 3 samy o sobě neprokazují zlepšení klinických výsledků trochleoplastikou.',
            limitationCs: 'Chybí RCT srovnávající trochleoplastiku + MPFL oproti izolovanému MPFL s ohledem na dlouhodobé riziko chondropatie.',
          }),
        },
      };
    },
  },

  {
    id: 'PFTP-DIAG-002',
    version: '2.0.0',
    titleCs: 'Lateralizace tuberositas tibiae (TT-TG CT vs. MRI a TT-PCL)',
    ruleRole: 'diagnostic_threshold',
    clinicalDomainCs: 'Zobrazovací diagnostika – extenzorový aparát (TT-TG / TT-PCL)',
    populationCs: 'Pacienti vyšetřovaní pro patelární instabilitu nebo PF maltracking',
    targetCohort: 'general_or_non_instability',
    inputParametersCs: ['ttTgMm (mm)', 'ttTgModality (ct | mri)', 'ttPclMm (mm)'],
    measurementMethodologyCs:
      'Axiální CT (kostní body) nebo axiální MRI (chrupavčité body) v extenzi kolene; TT-PCL měřeno výhradně na tibii (Seitlinger 2012) pro odlišení skutečné lateralizace TT od rotace či medializace žlábku.',
    activationConditionsCs:
      'Aktivuje se při CT TT-TG ≥ 20 mm, MRI TT-TG ≥ 15 mm nebo TT-PCL ≥ 21–24 mm.',
    diagnosticThresholdCs:
      'Diagnostická evidence: CT TT-TG ≥ 20 mm (Dejour 1994/2021); MRI TT-TG > 13–14 mm (v PFTP ≥ 15 mm); TT-PCL > 24 mm (Seitlinger 2012) pro izolovanou lateralizaci TT.',
    riskFactorSignificanceCs:
      'Prognostická evidence podle kohort: Po 1. luxaci je zvýšené TT–TG asociováno s recidivou (Huntington et al., AJSM 2020: OR 2,87; Balcarek 2014 PISS > 16 mm). V metaanalýze selhání IZOLOVANÉ rekonstrukce MPFL (Dandu et al., AJSM 2025) však TT–TG NEBYLO statisticky významným prediktorem recidivy.',
    indicationThresholdCs:
      'Terapeutická evidence: Samotné CT TT-TG ≥ 20 mm ani MRI ≥ 15 mm NEPROKAZUJE potřebu medializace TT. Systematický přehled PMC10722933 (Guevel et al., 2023) neprokázal významný rozdíl v reluxacích mezi izolovanou MPFLR a MPFLR+TTO ani při TT–TG > 20 mm (s vědomím retrospektivního výběrového zkreslení a malých podskupin).',
    exclusionConditionsCs: [
      'Asymptomatické koleno, bolest bez instability nebo první nekomplikovaná luxace',
      'Falešně zvýšené TT-TG při normálním TT-PCL (< 21 mm), medializaci žlábku nebo rotaci kolene',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky a mediální/pokročilá PF artróza kontraindikují případnou medializaci TT (PFTP-SAFE-001/002).',
    ],
    recommendedActionCs:
      'Zachovat TT–TG jako základní měření a konfrontovat jej s TT–PCL, medializací žlábku, TF rotací a klinickým J-signem; bez klinického maltrackingu samotné zvýšené TT–TG neindikuje TTO (PMC10722933).',
    clinicalRationaleCs:
      'TT–TG je základním anatomickým rizikovým faktorem, avšak přehled PMC10722933 (Guevel 2023) ani metaanalýza Dandu (2025) nepotvrzují paušální benefit přidání TTO nad izolovanou MPFLR podle samotného milimetrového prahu.',
    alternativesCs: ['Izolovaná MPFL rekonstrukce při absenci klinického maltrackingu; TT-PCL a korekce rotace při zkreslení'],
    evidenceIds: [
      'dejour_1994',
      'dejour_2021_guidelines',
      'seitlinger_2012_ttpcl',
      'white_2021_radiologic',
      'huntington_2020_recurrence',
      'dandu_2025_mpfl_failure',
      'guevel_2023_tto_mpfl',
      'esska_2024_part2',
    ],
    evidenceQualityCs:
      'Komparativní nerandomizovaný systematický přehled (PMC10722933 / Guevel 2023 – Level III), metaanalýzy (Huntington 2020, White 2021, Dandu 2025), observační studie (Dejour 1994, Seitlinger 2012) a konsenzus ESSKA (Level V).',
    limitationsCs:
      'Studie v PMC10722933 jsou převážně retrospektivní s výběrovým zkreslením (závažnější případy častěji dostávaly TTO), směšují CT/MRI měření a mají omezené podskupiny nad 20 mm; naměřené TT–TG kolísá se stupněm flexe a rotací.',
    conflictingInterpretations: [
      {
        topicCs: 'Přidání medializační TTO k MPFLR při TT–TG > 20 mm (PMC10722933 vs. Dejour 2021)',
        interpretationACs:
          'Systematický přehled PMC10722933 (Guevel 2023) neprokázal významný rozdíl v míře reluxací mezi izolovanou MPFLR a MPFLR+TTO ani při TT–TG > 20 mm, což varuje před rutinní indikací TTO podle čísla.',
        sourceAId: 'guevel_2023_tto_mpfl',
        interpretationBCs:
          'Lyonská škola (Dejour 2021) užívá CT TT–TG ≥ 20 mm u klinického maltrackingu a retrospektivní limitace v PMC10722933 nevylučují přínos u selektovaných těžkých pacientů s výrazným J-signem.',
        sourceBId: 'dejour_2021_guidelines',
      },
    ],
    verificationStatus: 'verified_active',
    verificationNoteCs:
      'Ověřeno z abstraktů Dejour 1994, Dejour 2021, Seitlinger 2012, White 2021 a ESSKA 2024 Part 2.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const { ttTgMm, ttTgModality, ttPclMm, trochlearGrooveMedialization, tibiofemoralRotationDeg } =
        ctx.patientCase.imaging;
      const ttTgState = getParameterInputState(ttTgMm, false, 'tt_tg').state;
      const validTtTg = ttTgState === 'valid' ? ttTgMm : null;
      const mod = ttTgModality ?? 'ct';
      const threshold = mod === 'mri' ? 15 : 20;
      const ttTgMet = ttTgModality !== null && validTtTg !== null && validTtTg >= threshold;
      const ttPclMet = ttPclMm !== null && ttPclMm >= 21;
      const met = ttTgMet || ttPclMet;
      const discrepancy =
        ttTgMet &&
        ((ttPclMm !== null && ttPclMm < 21) ||
          trochlearGrooveMedialization === 'present' ||
          (tibiofemoralRotationDeg !== undefined &&
            tibiofemoralRotationDeg !== null &&
            tibiofemoralRotationDeg > 10));

      const baseDomains: ThreeDomainEvidenceProfile = {
        diagnostic: domain({
          applicable: true,
          statusMet: met,
          statusLabelCs:
            ttTgState === 'out_of_range'
              ? 'Mimo validní rozsah'
              : validTtTg !== null && !ttTgModality
              ? 'Chybí modalita CT/MRI'
              : met
              ? discrepancy
                ? 'Zvýšené TT-TG při zkreslení (nutno odlišit příčinu)'
                : 'Diagnostický práh lateralizace překročen'
              : 'V referenčních mezích nebo nezadáno',
          evidenceBasis: 'direct_diagnostic_validation',
          validatedCohort: 'general_or_non_instability',
          clinicalOutcomePriorityCs: 'Slouží k rozlišení pravé tibiální lateralizace vs. rotace či polohy žlábku.',
          summaryCs: met
            ? 'TT-TG / TT-PCL identifikuje posun vektoru extenzorového aparátu.'
            : 'Zvýšená lateralizace TT nebyla prokázána.',
          limitationCs: 'CT a MRI prahy se liší o 3–5 mm a závisí na flexi/rotaci kolene (White 2021).',
        }),
        prognostic: domain({
          applicable: met,
          statusMet: validTtTg !== null && validTtTg > 16,
          statusLabelCs:
            validTtTg !== null && validTtTg > 16
              ? 'Po 1. luxaci OR 2,87 (Huntington 2020); u izolované MPFL nevýznamné (Dandu 2025)'
              : 'Nevýznamný prognostický nález',
          evidenceBasis: 'prognostic_association_only',
          validatedCohort: 'first_time_dislocation',
          clinicalOutcomePriorityCs:
            'U 1. luxace je zvýšené TT–TG asociováno s recidivou (OR 2,87, Huntington 2020; PISS > 16 mm); po izolované rekonstrukci MPFL však TT–TG v Dandu 2025 nebylo statisticky významným prediktorem selhání.',
          summaryCs:
            'Prognostický význam TT–TG je vázán na kohortu 1. luxace (OR 2,87), nikoli na automatickou indikaci TTO či selhání izolovaného MPFL; OR nelze převádět na absolutní pravděpodobnost.',
          limitationCs: 'Neodlišuje samostatně pravou tibiální lateralizaci od rotace femuru/kolene.',
        }),
        therapeutic: domain({
          applicable: true,
          statusMet: false,
          statusLabelCs: 'Samotné TT-TG NEINDIKUJE osteotomii',
          evidenceBasis: 'observational_and_consensus',
          validatedCohort: 'combined_procedures',
          clinicalOutcomePriorityCs:
            'Prioritou je stabilita a funkce bez mediální artrózy či pakloubu TTO – nikoli pouhá normalizace radiologického TT-TG.',
          summaryCs:
            'Ani TT-TG ≥ 20 mm na CT samo o sobě neprokazuje klinický benefit medializační TTO nad izolovaným MPFL.',
          limitationCs: 'Chybí RCT potvrzující konkrétní cut-off TTO (ESSKA 2024 Part 2).',
        }),
      };

      if (ttTgState === 'out_of_range') {
        return {
          diagnosticThresholdMet: false,
          indicationCriteriaMet: false,
          excluded: true,
          exclusionReasonCs: 'TT-TG mimo validní rozsah (0–45 mm).',
          contraindicated: false,
          triggered: true,
          runtimeDetailCs: `TT-TG (${ttTgMm} mm) je mimo validní rozsah 0–45 mm – nutná kontrola měření.`,
          evidenceDomains: baseDomains,
        };
      }
      if (validTtTg !== null && !ttTgModality) {
        return {
          diagnosticThresholdMet: false,
          indicationCriteriaMet: false,
          excluded: true,
          exclusionReasonCs: 'U zadaného TT-TG chybí povinný výběr modality CT nebo MRI.',
          contraindicated: false,
          triggered: true,
          runtimeDetailCs: `TT-TG (${validTtTg} mm): vyberte modalitu CT nebo MRI pro určení platného referenčního prahu.`,
          evidenceDomains: baseDomains,
        };
      }
      return {
        diagnosticThresholdMet: met,
        indicationCriteriaMet: false,
        excluded: discrepancy,
        exclusionReasonCs: discrepancy
          ? 'TT-TG je zkresleno normálním TT-PCL, medializací žlábku nebo TF rotací > 10°.'
          : undefined,
        contraindicated: false,
        triggered: met,
        runtimeDetailCs: met
          ? `${mod.toUpperCase()} TT-TG (${ttTgMm ?? '–'} mm)${
              ttPclMm !== null ? ` / TT-PCL ${ttPclMm} mm` : ''
            } překračuje diagnostický práh (neznamená automaticky TTO).`
          : 'TT-TG i TT-PCL v normě nebo nezadáno.',
        evidenceDomains: baseDomains,
      };
    },
  },

  {
    id: 'PFTP-DIAG-003',
    version: '2.0.0',
    titleCs: 'Patella alta – CDI (diagnostická > 1,2 vs. prognostická > 1,3) & cílené SPE (< 0,45)',
    ruleRole: 'diagnostic_threshold',
    clinicalDomainCs: 'Zobrazovací diagnostika – výška pately',
    populationCs: 'Pacienti se suspektní patelofemorální nestabilitou nebo bolestí',
    targetCohort: 'general_or_non_instability',
    inputParametersCs: ['catonDeschampsIndex (CDI)', 'speRatio (Sagittal Patellofemoral Engagement)'],
    measurementMethodologyCs:
      'CDI jako hlavní index výšky pately na pravém bočním RTG/sagitální MRI; SPE jako cílené funkční měření při patella alta či výrazném J-signu (Pintore et al. 2026 podporuje SPE k hodnocení výsledku distalizace, nikoli jako samostatnou operační indikaci).',
    activationConditionsCs: 'Aktivuje se při zadaném CDI > 1,20 nebo funkčně sníženém SPE < 0,45.',
    diagnosticThresholdCs:
      'Diagnostická hranice: CDI > 1,20 definuje anatomickou patella alta (Dejour 1994/2021); SPE < 0,45 definuje snížený sagitální překryv chrupavek.',
    riskFactorSignificanceCs:
      'Prognostická hranice: Po 1. luxaci patella alta OR 2,38 (Huntington 2020) a CDI > 1,20 v PISS (+1 b.); v kohortě izolované MPFLR je prognostickou hranicí selhání CDI > 1,3 (OR 2,72, Dandu et al., AJSM 2025).',
    indicationThresholdCs:
      'Terapeutická evidence: Ani diagnostická hranice CDI > 1,2, ani prognostická hranice CDI > 1,3 (Dandu 2025), ani samotné abnormální SPE (Pintore 2026) AUTOMATICKY neindikují distalizaci TT – vyžadují korelaci s J-signem a funkčním stavem.',
    exclusionConditionsCs: [
      'První nekomplikovaná luxace s nízkým PISS či izolovaná bolest bez instability',
      'CDI > 1,20 či > 1,30 bez korelujícího klinického maltrackingu (J-signu) nebo normální CDI se sníženým SPE bez J-signu',
    ],
    contraindicationsCs: [
      'Patella baja (CDI < 0,80), pokročilá PF artróza a otevřené růstové ploténky kontraindikují distalizaci TT.',
    ],
    recommendedActionCs:
      'Rozlišovat diagnostickou (> 1,2) a prognostickou (> 1,3) hranici CDI; SPE ponechat jako cílené funkční měření (Pintore 2026 pro hodnocení výsledku distalizace bez samostatné indikace).',
    clinicalRationaleCs:
      'CDI > 1,3 predikuje vyšší selhání izolované MPFL (Dandu 2025, OR 2,72) a Pintore et al. (2026) dokládá citlivost SPE k hodnocení výsledku distalizace, ani jedna práce však neprokazuje paušální indikaci osteotomie bez klinického J-signu či funkčního selhání.',
    alternativesCs: ['Funkční posouzení engagementu (SPE) a klinického J-signu před úvahou o distalizaci'],
    evidenceIds: [
      'dejour_1994',
      'dejour_2021_guidelines',
      'dandu_2025_mpfl_failure',
      'pintore_2026_spe_distalization',
      'huntington_2020_recurrence',
      'white_2021_radiologic',
    ],
    evidenceQualityCs:
      'Observační studie (Level III, Dejour 1994, Pintore 2026 DOI 10.1016/j.jisako.2026.101177), metaanalýza (Level III, Dandu 2025) a konsenzus ESSKA (Level V). Žádná RCT nedokazuje paušální hranici distalizace.',
    limitationsCs:
      'Diagnostický práh > 1,2 ani prognostický práh > 1,3 ani SPE (Pintore 2026) samy o sobě neprokazují samostatnou operační indikaci distalizace bez zvážení rizika iatrogenní patella baja.',
    conflictingInterpretations: [
      {
        topicCs: 'Diagnostická hranice CDI (> 1,2) vs. prognostická (> 1,3) a role SPE (Pintore 2026)',
        interpretationACs:
          'Dandu 2025 stanovuje CDI > 1,3 jako prognostický prediktor selhání izolované MPFLR a Pintore 2026 potvrzuje SPE jako vhodný nástroj ke kvantifikaci efektu distalizace.',
        sourceAId: 'pintore_2026_spe_distalization',
        interpretationBCs:
          'Ani Dandu 2025, ani Pintore 2026, ani ESSKA 2024 Part 2 neprokazují, že samotné překročení CDI > 1,2 / > 1,3 nebo SPE < 0,45 automaticky indikuje distalizaci TT.',
        sourceBId: 'esska_2024_part2',
      },
    ],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Aktualizováno dle Dandu 2025 (CDI > 1,3 vs > 1,2) a Pintore et al. 2026 (DOI 10.1016/j.jisako.2026.101177).',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const cdiRaw = ctx.patientCase.imaging.catonDeschampsIndex;
      const speRaw = ctx.patientCase.imaging.speRatio ?? null;
      const cdi = getParameterInputState(cdiRaw, false, 'cdi').state === 'valid' ? cdiRaw : null;
      const spe = getParameterInputState(speRaw, false, 'spe').state === 'valid' ? speRaw : null;
      const met = (cdi !== null && cdi > 1.2) || (spe !== null && spe < 0.45);
      const isAlta = cdi !== null && cdi > 1.2;

      return {
        diagnosticThresholdMet: met,
        indicationCriteriaMet: false,
        excluded: false,
        contraindicated: cdi !== null && cdi < 0.8,
        contraindicationReasonCs:
          cdi !== null && cdi < 0.8 ? 'Patella baja (CDI < 0,80) kontraindikuje distalizaci.' : undefined,
        triggered: met,
        runtimeDetailCs: met
          ? `Diagnostická hranice patella alta/engagementu překročena (${
              cdi !== null ? `CDI ${cdi.toFixed(2)}` : 'CDI nezadáno'
            }${spe !== null ? `, SPE ${spe.toFixed(2)}` : ''}) – anatomický nález, nikoli automatická operace.`
          : cdi === null && spe === null
          ? 'CDI ani SPE nezadáno.'
          : `CDI ${cdi?.toFixed(2) ?? '–'} v normě (≤ 1,20)${spe !== null ? `, SPE ${spe.toFixed(2)}` : ''}.`,
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: met,
            statusLabelCs: met ? 'Anatomická/funkční patella alta identifikována' : 'Normální výška pately',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'general_or_non_instability',
            clinicalOutcomePriorityCs: 'Identifikuje opožděný kontakt pately s trochleou v časné flexi.',
            summaryCs: met
              ? 'CDI > 1,20 nebo SPE < 0,45 identifikuje výškovou/engagementovou odchylku.'
              : 'Výška pately i engagement v referenčních mezích.',
            limitationCs: 'CDI neměří délku trochley; SPE může být nízké i při normálním CDI.',
          }),
          prognostic: domain({
            applicable: isAlta,
            statusMet: isAlta,
            statusLabelCs: isAlta
              ? 'Prediktor recidivy u 1. luxace (PISS) i selhání izolovaného MPFL (Dandu 2025)'
              : 'Nevýznamné prognostické riziko',
            evidenceBasis: 'prognostic_association_only',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs:
              'V obou oddělených kohortách (konzervativní 1. luxace i izolované MPFL) zvyšuje pravděpodobnost další epizody instability.',
            summaryCs: isAlta
              ? 'Patella alta predikuje recidivu v kohortě izolovaného MPFL i v PISS u 1. luxace.'
              : 'Patella alta není přítomna.',
            limitationCs: 'Vyšší riziko selhání izolovaného MPFL automaticky neprokazuje lepší poměr přínosu/komplikací u distalizace TT.',
          }),
          therapeutic: domain({
            applicable: true,
            statusMet: false,
            statusLabelCs: 'Neprokazuje paušální indikaci distalizace',
            evidenceBasis: 'observational_and_consensus',
            validatedCohort: 'combined_procedures',
            clinicalOutcomePriorityCs:
              'Vyvažuje prevenci recidiv proti riziku iatrogenní patella baja, bolesti a pakloubu TT – nikoli cílení na číslo CDI/SPE.',
            summaryCs:
              'Pro rutinní distalizaci TT od konkrétního číselného prahu neexistují randomizované důkazy.',
            limitationCs: 'Pouze observační série a expertní shoda (ESSKA 2024 Part 2).',
          }),
        },
      };
    },
  },

  {
    id: 'PFTP-DIAG-004',
    version: '2.0.0',
    titleCs: 'Rotační a frontální osová odchylka (anteverze femuru, torze tibie, valgus)',
    ruleRole: 'diagnostic_threshold',
    clinicalDomainCs: 'Zobrazovací diagnostika – osy a torze dolní končetiny',
    populationCs: 'Pacienti s klinickou suspekcí na torzní či valgozní malalignitu dolní končetiny',
    targetCohort: 'general_or_non_instability',
    inputParametersCs: [
      'femoralAnteversionDeg (°)',
      'externalTibialTorsionDeg (°)',
      'mechanicalValgusDeg (°)',
      'suspectedTorsion / suspectedValgus',
    ],
    measurementMethodologyCs:
      'CT/MRI torzní profil kyčle–koleno–hlezno s povinným uvedením metodiky (Waidelich, Murphy, Hernandez) a dlouhý RTG snímek DK ve stoje (HKA, mLDFA, MPTA).',
    activationConditionsCs:
      'Aktivuje se při femorální anteverzi > 25°, zevní torzi tibie > 35° nebo mechanickém valgu HKA > 5°.',
    diagnosticThresholdCs:
      'Diagnostická evidence: anteverze > 25° (šedá zóna 20–30° dle Klasan 2024), zevní torze tibie > 35°, mechanický valgus HKA > 5°.',
    riskFactorSignificanceCs:
      'Prognostická evidence: Závažná torzní či valgozní deformita zvyšuje dynamický laterální vektor tahu, v retrospektivních sériích může přispívat k selhání izolovaného MPFL.',
    indicationThresholdCs:
      'Terapeutická evidence: Pouze retrospektivní observační série Level IV (Dickschas 2017, Klasan 2024) bez jakékoli RCT; samotný úhel bez klinického maltrackingu osteotomii neindikuje.',
    exclusionConditionsCs: ['Asymptomatická torze nebo absence klinického maltrackingu'],
    contraindicationsCs: ['Otevřené růstové ploténky pro definitivní osteotomii (při valgu zvážit řízený růst).'],
    recommendedActionCs:
      'Ověřit metodiku CT měření a etáž deformity (mLDFA/MPTA); zvažovat korekci jen při korelujícím klinickém maltrackingu a objektivní instabilitě.',
    clinicalRationaleCs:
      'Zásadní rozdíly mezi CT metodikami (až 10° mezi Waidelich vs. Murphy) brání použití jednotného univerzálního čísla pro indikaci invazivní derotační osteotomie.',
    alternativesCs: ['MRI torzní protokol bez radiační zátěže u mladých pacientů'],
    evidenceIds: ['klasan_2024_dfo', 'dickschas_2017_torsion', 'esska_2024_part1', 'dejour_2025_current'],
    evidenceQualityCs:
      'Systematický přehled kazuistických/retrospektivních sérií Level IV (Klasan 2024), série Level IV (Dickschas 2017) a expertní konsenzus (Level V). Bez RCT.',
    limitationsCs:
      'Silná závislost na CT metodice měření (Waidelich/Murphy/Hernandez) a vysoká operační invazivita derotačních a varizačních osteotomií.',
    conflictingInterpretations: [
      {
        topicCs: 'Úhlový práh femorální anteverze pro derotační DFO',
        interpretationACs:
          'Část observačních prací v přehledu Klasan 2024 uvádí hranici již kolem 20–25° dle použité metodiky.',
        sourceAId: 'klasan_2024_dfo',
        interpretationBCs:
          'Konzervativnější centra a přehled Dejour 2025 vyžadují výraznou anteverzi (≥ 30°), klinický maltracking a často selhání předchozí měkkotkáňové léčby.',
        sourceBId: 'dejour_2025_current',
      },
    ],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Ověřeno z abstraktů Klasan 2024, Dickschas 2017, ESSKA 2024 Part 1 a Dejour 2025.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const { femoralAnteversionDeg, externalTibialTorsionDeg, mechanicalValgusDeg } =
        ctx.patientCase.imaging;
      const met =
        (femoralAnteversionDeg !== null && femoralAnteversionDeg > 25) ||
        (externalTibialTorsionDeg !== null && externalTibialTorsionDeg > 35) ||
        (mechanicalValgusDeg !== null && mechanicalValgusDeg > 5);
      return {
        diagnosticThresholdMet: met,
        indicationCriteriaMet: false,
        excluded: false,
        contraindicated: false,
        triggered: met,
        runtimeDetailCs: met
          ? 'Prokázána diagnostická torzní či frontální odchylka (observační nález – samostatně neindikuje osteotomii).'
          : 'Bez zadané patologické torzní či osové odchylky.',
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: met,
            statusLabelCs: met ? 'Osová / torzní odchylka identifikována' : 'Bez zadané osové/torzní vady',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'general_or_non_instability',
            clinicalOutcomePriorityCs: 'Identifikuje zdroj dynamického laterálního vektoru mimo kolenní kloub.',
            summaryCs: met
              ? 'CT torze nebo HKA prokazuje osovou či rotační odchylku.'
              : 'Bez zadaných patologických úhlů osy/torze.',
            limitationCs: 'Hodnoty femorální anteverze se liší až o 10° dle použité metodiky (Klasan 2024).',
          }),
          prognostic: domain({
            applicable: met,
            statusMet: met,
            statusLabelCs: met ? 'Možný přispívající faktor selhání izolovaného MPFL' : 'Bez zjištěného rizika',
            evidenceBasis: 'observational_only',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs: 'Popisováno zejména v menších retrospektivních kohortách recidiv.',
            summaryCs: met
              ? 'Výrazná torze či valgus může u části pacientů přetěžovat mediální stabilizátor.'
              : 'Bez zaznamenaného osového rizika.',
            limitationCs: 'Chybí robustní prospektivní validační data pro izolované prahy.',
          }),
          therapeutic: domain({
            applicable: true,
            statusMet: false,
            statusLabelCs: 'Pouze observační podklad – neindikuje samostatně osteotomii',
            evidenceBasis: 'observational_only',
            validatedCohort: 'combined_procedures',
            clinicalOutcomePriorityCs:
              'Rozhodnutí vyžaduje srovnání očekávaného snížení recidiv s riziky osteotomie (pakloub, změna chůze, selhání osteosyntézy).',
            summaryCs:
              'Indikace derotace či varizace stojí pouze na retrospektivních sériích (Level IV) a vyžaduje shodu s klinickým maltrackingem.',
            limitationCs: 'Neexistují žádné RCT porovnávající derotační/varizační osteotomii proti izolované rekonstrukci MPFL.',
          }),
        },
      };
    },
  },

  // =========================================================================
  // 2. PROGNOSTICKÉ RIZIKOVÉ FAKTORY (ODDĚLENO PODLE POPULACÍ!)
  // =========================================================================
  {
    id: 'PFTP-RISK-001',
    version: '2.1.0',
    titleCs: 'Prognostická stratifikace po první luxaci pately (Huntington 2020 & Balcarek PISS)',
    ruleRole: 'risk_factor',
    clinicalDomainCs: 'Prognostická stratifikace – kohorta 1. luxace pately (FTPD)',
    populationCs: 'Výhradně pacienti po první luxaci pately bez dislokovaného OCF',
    targetCohort: 'first_time_dislocation',
    inputParametersCs: [
      'age (mladší věk / ≤ 16 let)',
      'physealStatus (otevřené růstové ploténky)',
      'contralateralInstability',
      'trochlearDysplasia (Dejour A–D / MRI v3.0)',
      'catonDeschampsIndex (patella alta)',
      'ttTgMm (zvýšené TT-TG)',
      'patellarTiltDeg (> 20°)',
    ],
    measurementMethodologyCs:
      'Metaanalýza Huntington et al. (AJSM 2020, 17 studií) pro individuální faktory recidivy po 1. luxaci + Patellar Instability Severity Score (PISS 0–7 b., Balcarek 2014). Nepřenáší se do jiných populací (OPI, izolované MPFL, bolest).',
    activationConditionsCs:
      'Aktivuje se výhradně u první luxace pately bez OCF.',
    diagnosticThresholdCs:
      'Huntington 2020 (OR po 1. luxaci): trochleární dysplazie OR 4,15; zvýšené TT–TG OR 2,87; otevřené růstové ploténky OR 2,72; mladší věk OR 2,61; patella alta OR 2,38. Komponenty PISS: věk ≤ 16 let (+1), bilat. (+1), Dejour A (+1)/B–D (+2), CDI > 1,2 (+1), TT-TG > 16 mm (+1), tilt > 20° (+1).',
    riskFactorSignificanceCs:
      'Prognostická evidence (kohorta 1. luxace): Huntington et al. (AJSM 2020) kvantifikuje relativní asociaci (OR) jednotlivých faktorů s recidivou po 1. luxaci; PISS ≥ 4 (Balcarek 2014) predikuje vyšší riziko reluxace při konzervativním postupu. Hodnoty OR nelze interpretovat jako absolutní pravděpodobnost reluxace ani sčítat či násobit.',
    indicationThresholdCs:
      'Terapeutická evidence: Vysoké prognostické riziko (Huntington OR ani PISS ≥ 4) NENÍ automatickým důkazem pro operaci. ESSKA 2024 Part 2 ponechává strukturovanou RHB jako základ; časná MPFL je podmíněnou možností sdíleného rozhodnutí.',
    exclusionConditionsCs: [
      'Dislokovaný OCF (prioritu má PFTP-IND-001)',
      'Recidivující luxace, revize nebo izolovaná bolest (prognostika 1. luxace se na tyto populace nepřenáší)',
    ],
    contraindicationsCs: [
      'U nízkého PISS (≤ 3 bez dalších vysoce rizikových okolností) není časná operace podpořena.',
    ],
    recommendedActionCs:
      'Použít údaje Huntington 2020 a PISS výhradně k informované diskusi o prognóze po 1. luxaci bez sčítání/násobení OR a bez převodu OR na absolutní procentuální riziko; rozhodnout společně s pacientem dle funkce, sportu a preference.',
    clinicalRationaleCs:
      'Striktní oddělení prognózy od terapie: jednotlivá odds ratios popisují relativní sílu asociace v metaanalýze 1. luxace, nikoli individuální procentuální riziko ani automatickou indikaci chirurgie.',
    alternativesCs: [
      'Strukturovaná 3–6měsíční fyzioterapie s definovanými kritérii pro přehodnocení při selhání či reluxaci',
    ],
    evidenceIds: ['huntington_2020_recurrence', 'balcarek_2014_piss', 'esska_2024_part2'],
    evidenceQualityCs:
      'Metaanalýza 17 studií (Level III, Huntington 2020), prognostická validační studie (Level II, Balcarek 2014) a expertní konsenzus ESSKA (Level V). Hodnoty OR jsou populační asociace, nikoli individuální pravděpodobnost v procentech.',
    limitationsCs:
      'Jednotlivá OR z metaanalýzy Huntington 2020 nelze sčítat ani násobit pro výpočet individuálního rizika; PISS nerozlišuje CT vs. MRI TT-TG a nezohledňuje torzi.',
    conflictingInterpretations: [
      {
        topicCs: 'Konzervativní postup vs. časná stabilizace u rizikové 1. luxace',
        interpretationACs:
          'Huntington et al. (2020) a Balcarek et al. (2014) dokládají silnou prognostickou asociaci dysplazie, otevřených fýz, mladšího věku, TT–TG a patella alta s reluxací po 1. epizodě.',
        sourceAId: 'huntington_2020_recurrence',
        interpretationBCs:
          'ESSKA 2024 Part 2 zdůrazňuje povinnost cílené fyzioterapie a absenci automatické indikace operace jen ze statistického rizika.',
        sourceBId: 'esska_2024_part2',
      },
    ],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Aktualizováno dle Huntington et al. AJSM 2020 (DOI 10.1177/0363546519888467), Balcarek 2014 a ESSKA 2024 Part 2.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const isFirst = ctx.patientCase.anamnesis.dislocationPattern === 'first_time';
      const applicableFirst = !ctx.hasDisplacedOcf && isFirst;
      const highPiss = applicableFirst && ctx.pissScore >= 4;

      const domains: ThreeDomainEvidenceProfile = {
        diagnostic: domain({
          applicable: false,
          statusMet: false,
          statusLabelCs: 'Nejedná se o diagnostické pravidlo',
          evidenceBasis: 'prognostic_association_only',
          validatedCohort: 'first_time_dislocation',
          clinicalOutcomePriorityCs: 'Slouží pouze pro prognostickou stratifikaci po 1. luxaci, nikoli k diagnostice jednotlivé deformity.',
          summaryCs: 'Kombinuje epidemiologické prediktory recidivy (Huntington 2020) a PISS bez nové diagnostické definice.',
          limitationCs: 'OR hodnoty nelze sčítat, násobit ani převádět na absolutní procentuální riziko.',
        }),
        prognostic: domain({
          applicable: applicableFirst,
          statusMet: highPiss,
          statusLabelCs: !applicableFirst
            ? 'Nepoužije se mimo 1. nekomplikovanou luxaci'
            : highPiss
            ? `Vyšší prognostické riziko reluxace (PISS ${ctx.pissScore}/7 · Huntington 2020 OR kontext)`
            : `Nízké/střední prognostické riziko (PISS ${ctx.pissScore}/7 · Huntington 2020 OR kontext)`,
          evidenceBasis: 'prognostic_association_only',
          validatedCohort: 'first_time_dislocation',
          clinicalOutcomePriorityCs:
            'Predikuje četnost recidivy po 1. luxaci (Huntington 2020: dysplazie OR 4,15; TT–TG OR 2,87; otevřené fýzy OR 2,72; mladší věk OR 2,61; patella alta OR 2,38; Balcarek 2014 PISS).',
          summaryCs: applicableFirst
            ? `Kohorta 1. luxace: PISS = ${ctx.pissScore}/7 b.; individuální faktory dle Huntington 2020 bez matematického sčítání či násobení OR.`
            : 'Modely 1. luxace nejsou validovány mimo populaci první luxace pately.',
          limitationCs: 'OR nevyjadřuje absolutní pravděpodobnost v procentech a nesmí se přenášet do kohorty izolované MPFL.',
        }),
        therapeutic: domain({
          applicable: applicableFirst,
          statusMet: false,
          statusLabelCs: 'Prognóza sama neprokazuje indikaci operace',
          evidenceBasis: 'observational_and_consensus',
          validatedCohort: 'first_time_dislocation',
          clinicalOutcomePriorityCs:
            'Časná operace může snížit recidivu za cenu operačních rizik (ztuhlost, komplikace tunelu); rozhoduje preference a klinika (ESSKA 2024 Part 2).',
          summaryCs:
            'Ani PISS ≥ 4 ani přítomnost faktorů Huntington 2020 automaticky neindikují časnou operaci bez sdíleného rozhodnutí s pacientem.',
          limitationCs: 'Chybí jednoznačný důkaz dlouhodobé funkční superiority paušální časné operace oproti záchranné stabilizaci.',
        }),
      };

      if (!applicableFirst) {
        return {
          diagnosticThresholdMet: false,
          indicationCriteriaMet: false,
          excluded: true,
          exclusionReasonCs: ctx.hasDisplacedOcf
            ? 'Vyloučeno z důvodu přítomnosti OCF (platí PFTP-IND-001).'
            : 'Nejedná se o první luxaci pately (bez přenosu prognostiky 1. luxace do jiných populací).',
          contraindicated: false,
          triggered: false,
          runtimeDetailCs: 'Pravidlo stratifikace 1. luxace se pro tuto populaci neuplatňuje.',
          evidenceDomains: domains,
        };
      }
      return {
        diagnosticThresholdMet: highPiss,
        indicationCriteriaMet: false,
        excluded: false,
        contraindicated: false,
        triggered: true,
        runtimeDetailCs: ctx.isHighRiskFirstTime
          ? `Prognosticky vyšší riziko reluxace v kohortě 1. luxace (PISS ${ctx.pissScore}/7 + faktory Huntington 2020) – podklad pro sdílené zvážení časné MPFL vs. RHB (OR nelze sčítat/násobit).`
          : `Nízké/střední riziko reluxace (PISS ${ctx.pissScore}/7; kontext Huntington 2020) – preferována strukturovaná RHB.`,
        evidenceDomains: domains,
      };
    },
  },

  {
    id: 'PFTP-RISK-002',
    version: '2.1.0',
    titleCs: 'Prognostické prediktory selhání izolované MPFL rekonstrukce (Dandu 2025 & PMID 33954219)',
    ruleRole: 'risk_factor',
    clinicalDomainCs: 'Prognóza výsledků – výhradně kohorta izolované rekonstrukce MPFL',
    populationCs: 'Pacienti posuzovaní ke stabilizační operaci v populaci izolované rekonstrukce MPFL',
    targetCohort: 'isolated_mpfl',
    inputParametersCs: [
      'trochlearDysplasia (Dejour B/D s bumpem)',
      'trochlearBumpMm (≥ 5 mm)',
      'catonDeschampsIndex (> 1,3)',
      'jSign (pozitivní preoperační J-sign)',
      'ttTgMm (statisticky nevýznamné v Dandu 2025)',
    ],
    measurementMethodologyCs:
      'Sagitální MRI / boční RTG pro hodnocení trochleárního bumpu (Dejour B/D či bump ≥ 5 mm) a CDI (> 1,3), plus klinické vyšetření preoperačního J-signu (mírný / výrazný).',
    activationConditionsCs:
      'Aktivuje se při posuzování vhodnosti izolované rekonstrukce MPFL mimo nekomplikovanou 1. luxaci a bolest bez instability, je-li přítomna dysplazie s bumpem, CDI > 1,3 nebo pozitivní preoperační J-sign.',
    diagnosticThresholdCs:
      'Prognostické znaky selhání izolované MPFL: Dejour B nebo D s trochleárním bumpem (OR 3,28, Dandu 2025), CDI > 1,3 (OR 2,72, Dandu 2025), pozitivní preoperační J-sign (OR 3,04, PMID 33954219). Zvýšené TT–TG nebylo v Dandu 2025 statisticky významným prediktorem recidivy.',
    riskFactorSignificanceCs:
      'Prognostická evidence (kohorta izolované MPFL): Dandu et al. (AJSM 2025) prokazují vyšší riziko selhání izolovaného MPFL u Dejour B/D s bumpem (OR 3,28) a CDI > 1,3 (OR 2,72), zatímco TT–TG nebylo statisticky významné. Studie PMID 33954219 identifikuje pozitivní preoperační J-sign jako nezávislý prediktor selhání izolované MPFL (OR 3,04). Jednotlivá OR nelze sčítat, násobit ani převádět na absolutní pravděpodobnost.',
    indicationThresholdCs:
      'Terapeutická evidence: CDI > 1,3, dysplazie s bumpem i pozitivní J-sign vedou k důkladnějšímu posouzení potřeby kombinované korekce, NIKOLIV však k její automatické indikaci. Bez RCT a klinického zvážení komplikací neprokazují automatickou nutnost kostní operace.',
    exclusionConditionsCs: [
      'První nekomplikovaná luxace nebo izolovaná bolest bez instability (bez přenosu prediktorů selhání operace do neoperačních populací)',
      'Otevřené růstové ploténky (dospělé kostní výkony jsou kontraindikovány)',
    ],
    contraindicationsCs: [
      'Varování samo o sobě výkon nekontraindikuje; vede k důkladnému posouzení potřeby kombinované korekce místo automatického kostního výkonu.',
    ],
    recommendedActionCs:
      'Při přítomnosti CDI > 1,3, dysplazie s bumpem nebo pozitivního J-signu důkladně posoudit potřebu kombinované korekce oproti izolovanému MPFL (bez automatické indikace kostní operace); samotné zvýšené TT–TG v Dandu 2025 nepředpovídalo selhání izolované MPFL.',
    clinicalRationaleCs:
      'Rozlišuje statistickou prognostickou asociaci selhání izolované MPFL (Dandu 2025, PMID 33954219) od automatické indikace kostního výkonu, přičemž zabraňuje nadhodnocování izolovaného TT–TG a matematickému sčítání či násobení jednotlivých OR.',
    alternativesCs: [
      'Individuální sdílené rozhodnutí o izolované MPFL vs. cílené kombinované korekci bez paušálního přidávání TTO či trochleoplastiky',
    ],
    evidenceIds: [
      'dandu_2025_mpfl_failure',
      'pmid_33954219_jsign',
      'dejour_2025_mri_v3',
      'aljadaan_2025_trochleoplasty',
    ],
    evidenceQualityCs:
      'Metaanalýza (Level III, Dandu 2025) a retrospektivní kohortová studie (Level IV, PMID 33954219). Chybí přímé RCT srovnávající izolované MPFL vs. kombinovanou korekci; OR jsou populační asociace, nikoli individuální pravděpodobnost v procentech.',
    limitationsCs:
      'Heterogenita definic bumpu v observačních studiích; hodnoty OR z Dandu 2025 a PMID 33954219 nelze sčítat, násobit ani automaticky přenášet na 1. luxaci.',
    conflictingInterpretations: [
      {
        topicCs: 'Důkladnější posouzení kombinované korekce vs. automatický kostní výkon',
        interpretationACs:
          'Dandu 2025 (bump OR 3,28; CDI > 1,3 OR 2,72) a PMID 33954219 (J-sign OR 3,04) identifikují faktory vyššího selhání izolované rekonstrukce MPFL (při nevýznamnosti samotného TT–TG).',
        sourceAId: 'dandu_2025_mpfl_failure',
        interpretationBCs:
          'ESSKA 2024 Part 2 upozorňuje, že tyto faktory vyžadují důkladné individuální posouzení potřeby kombinované korekce, nikoliv automatickou indikaci kostního výkonu.',
        sourceBId: 'esska_2024_part2',
      },
    ],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Aktualizováno dle Dandu et al. AJSM 2025 (DOI 10.1177/03635465241266594) a PMID 33954219.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const { imaging, anamnesis, clinical } = ctx.patientCase;
      const cdiVal =
        getParameterInputState(imaging.catonDeschampsIndex, false, 'cdi').state === 'valid'
          ? imaging.catonDeschampsIndex
          : null;
      const ttTgVal =
        getParameterInputState(imaging.ttTgMm, false, 'tt_tg').state === 'valid'
          ? imaging.ttTgMm
          : null;
      const hasBumpRisk =
        imaging.trochlearDysplasia === 'dejour_B' ||
        imaging.trochlearDysplasia === 'dejour_D' ||
        imaging.dejourV3Direct === 'grade_3' ||
        (imaging.trochlearBumpMm !== undefined &&
          imaging.trochlearBumpMm !== null &&
          imaging.trochlearBumpMm >= 5);
      const hasAltaOver13 = cdiVal !== null && cdiVal > 1.3;
      const hasPositiveJSign = clinical.jSign === 'mild' || clinical.jSign === 'marked';
      const hasElevatedTtTg =
        ttTgVal !== null &&
        imaging.ttTgModality !== null &&
        imaging.ttTgModality !== undefined &&
        ttTgVal >= (imaging.ttTgModality === 'mri' ? 15 : 20);

      const riskMet = hasBumpRisk || hasAltaOver13 || hasPositiveJSign;
      const excluded =
        anamnesis.physealStatus === 'open' ||
        (anamnesis.physealStatus === 'unknown' && anamnesis.age <= 16);
      const inSurgicalCohort =
        anamnesis.dislocationPattern !== 'first_time' &&
        anamnesis.dislocationPattern !== 'pain_without_instability';

      const activeReasons: string[] = [];
      if (hasBumpRisk) activeReasons.push('Dejour B/D s bumpem (OR 3,28)');
      if (hasAltaOver13) activeReasons.push(`CDI ${cdiVal!.toFixed(2)} > 1,3 (OR 2,72)`);
      if (hasPositiveJSign) activeReasons.push('pozitivní preoperační J-sign (OR 3,04)');

      return {
        diagnosticThresholdMet: riskMet,
        indicationCriteriaMet: false,
        excluded: excluded || !inSurgicalCohort,
        exclusionReasonCs: excluded
          ? 'Otevřené nebo neověřené mladistvé fýzy nedovolují dospělou kostní korekci.'
          : !inSurgicalCohort
          ? 'Prediktory z kohorty izolovaného MPFL se nepřenášejí automaticky na 1. nekomplikovanou luxaci ani bolest bez instability.'
          : undefined,
        contraindicated: false,
        triggered: riskMet && inSurgicalCohort,
        runtimeDetailCs:
          riskMet && inSurgicalCohort
            ? `Prediktory selhání izolovaného MPFL (${activeReasons.join(
                ', '
              )}) – vedou k důkladnějšímu posouzení potřeby kombinované korekce, nikoliv automatické indikaci (OR nelze sčítat ani převádět na absolutní pravděpodobnost).`
            : riskMet
            ? `Faktor izolovaného MPFL přítomen (${activeReasons.join(
                ', '
              )}) mimo operační kohortu MPFL (bez automatického přenosu).`
            : hasElevatedTtTg
            ? 'Bez bumpu, CDI > 1,3 či pozitivního J-signu; samotné zvýšené TT–TG v Dandu 2025 nebylo statisticky významným prediktorem recidivy po izolované MPFL.'
            : 'Bez hlavního prediktoru selhání izolovaného MPFL (Dandu 2025 / PMID 33954219).',
        evidenceDomains: {
          diagnostic: domain({
            applicable: false,
            statusMet: false,
            statusLabelCs: 'Spoléhá na diagnostiku v PFTP-DIAG-001/003 a klinický J-sign',
            evidenceBasis: 'observational_only',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs: 'Diagnostiku zajišťují PFTP-DIAG-001/003 a klinické vyšetření J-signu.',
            summaryCs: 'Pravidlo hodnotí prognostický dopad faktorů pro plánování izolované MPFL.',
            limitationCs: 'Nekonstruuje novou diagnostickou normu.',
          }),
          prognostic: domain({
            applicable: inSurgicalCohort,
            statusMet: riskMet && inSurgicalCohort,
            statusLabelCs: !inSurgicalCohort
              ? 'Mimo cílovou kohortu (nepřenáší se)'
              : riskMet
              ? 'Prediktor rizika selhání izolovaného MPFL (vyžaduje posouzení kombinace)'
              : hasElevatedTtTg
              ? 'TT–TG bez statistické významnosti pro selhání izolovaného MPFL (Dandu 2025)'
              : 'Bez prokázaného prediktoru selhání izolovaného MPFL',
            evidenceBasis: 'prognostic_association_only',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs:
              'Dejour B/D s bumpem (OR 3,28), CDI > 1,3 (OR 2,72) a pozitivní preoperační J-sign (OR 3,04) predikují vyšší riziko selhání izolovaného MPFL; samotné TT–TG nebylo v Dandu 2025 statisticky významné.',
            summaryCs: inSurgicalCohort
              ? riskMet
                ? `Identifikovány faktory: ${activeReasons.join(
                    ', '
                  )} – vyžaduje důkladné posouzení potřeby kombinované korekce (bez sčítání/násobení OR).`
                : 'Nepřítomen bump, CDI > 1,3 ani pozitivní J-sign.'
              : 'První luxace ani neinstabilní bolest nejsou populací Dandu 2025 / PMID 33954219.',
            limitationCs: 'OR hodnoty nelze sčítat, násobit ani interpretovat jako absolutní pravděpodobnost v procentech.',
          }),
          therapeutic: domain({
            applicable: inSurgicalCohort,
            statusMet: false,
            statusLabelCs: 'Vede k posouzení kombinace, NIKOLIV k automatické indikaci',
            evidenceBasis: 'no_rct_available',
            validatedCohort: 'combined_procedures',
            clinicalOutcomePriorityCs:
              'Přínos případné kombinované korekce (snížení recidiv) musí být pečlivě vyvážen její morbiditou (patella baja, ztuhlost, pakloub, bolest osteosyntézy).',
            summaryCs:
              'Přítomnost CDI > 1,3, dysplazie s bumpem nebo pozitivního J-signu vede k důkladnějšímu posouzení potřeby kombinované korekce, nikoliv však k její automatické indikaci.',
            limitationCs: 'Chybí přímé RCT srovnávající klinické výsledky izolované MPFL vs. kombinované korekce.',
          }),
        },
      };
    },
  },

  // =========================================================================
  // 3. OPERAČNÍ INDIKACE A BEZPEČNOSTNÍ KONTRAINDIKACE
  // =========================================================================
  {
    id: 'PFTP-IND-001',
    version: '2.0.0',
    titleCs: 'Dislokovaný osteochondrální / chondrální fragment (≥ 1 cm² nebo kontaktní zóna)',
    ruleRole: 'surgical_indication',
    clinicalDomainCs: 'Akutní trauma – záchrana kloubní chrupavky a prevence kloubního poškození',
    populationCs: 'Pacienti po luxaci pately s dislokovaným OCF / volným intraartikulárním fragmentem',
    targetCohort: 'combined_procedures',
    inputParametersCs: ['osteochondralFracture (displaced_fragment)', 'effusion (acute_hemarthrosis)'],
    measurementMethodologyCs:
      'MRI kolene (zejména při akutním hemartru po 1. luxaci) nebo CT k posouzení velikosti a uložení fragmentu.',
    activationConditionsCs: 'Přítomen dislokovaný osteochondrální či významný chondrální fragment.',
    diagnosticThresholdCs: 'Dislokovaný osteochondrální fragment nebo defekt chrupavky ≥ 1 cm² v kontaktní zóně PF kloubu.',
    riskFactorSignificanceCs: 'Neléčený volný fragment způsobuje mechanickou blokádu a progresi sekundární artrózy.',
    indicationThresholdCs:
      'Terapeutická evidence (konsenzus Level V): Časná operační refixace či biologická rekonstrukce defektu + stabilizace MPFL pro prevenci blokády a záchranu kloubní plochy.',
    exclusionConditionsCs: ['Pouze drobná extraartikulární avulze mediálního okraje bez volného tělesa'],
    contraindicationsCs: ['Akutní infekce kloubu nebo celková kontraindikace anestezie.'],
    recommendedActionCs:
      'Časná operační refixace fragmentu (případně biologická obnova defektu) + anatomická rekonstrukce MPFL při vzniku luxací.',
    clinicalRationaleCs:
      'Indikace je vedena přímým klinickým výsledkem (záchrana chrupavky, odstranění mechanické překážky, prevence rychlé artropatie), nikoli radiologickým indexem.',
    alternativesCs: ['Biologická obnova chrupavky (AMIC/MACI/OATS) u nerefixovatelného defektu'],
    evidenceIds: ['esska_2024_part1', 'esska_2024_part2'],
    evidenceQualityCs: 'Formální evropský expertní konsenzus ESSKA (Level V) a observační série (Level IV).',
    limitationsCs: 'U odložených či tříštivých lézí se volí rekonstrukční techniky dle peroperačního nálezu.',
    conflictingInterpretations: [],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Ověřeno z publikovaného souhrnu konsenzu ESSKA 2024 Part 1 a Part 2.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const met = ctx.hasDisplacedOcf;
      return {
        diagnosticThresholdMet: met,
        indicationCriteriaMet: met,
        excluded: false,
        contraindicated: false,
        triggered: met,
        runtimeDetailCs: met
          ? 'AKTIVNÍ KONSENZUÁLNÍ INDIKACE (KLINICKÝ CÍL – ZÁCHRANA CHRUPAVKY): Refixace OCF + MPFL.'
          : 'Dislokovaný osteochondrální fragment neprokázán.',
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: met,
            statusLabelCs: met ? 'Dislokovaný OCF fragment potvrzen' : 'Bez dislokovaného OCF',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'general_or_non_instability',
            clinicalOutcomePriorityCs: 'Odhaluje akutní mechanické poranění kloubní plochy.',
            summaryCs: met ? 'Potvrzen volný/dislokovaný OCF fragment.' : 'Dislokovaný OCF není přítomen.',
            limitationCs: 'Čistě chondrální fragmenty mohou uniknout na nativním RTG (nutná MRI).',
          }),
          prognostic: domain({
            applicable: met,
            statusMet: met,
            statusLabelCs: met ? 'Vysoké riziko blokády a rychlé progrese artrózy bez refixace' : 'Nerelevantní',
            evidenceBasis: 'observational_only',
            validatedCohort: 'first_time_dislocation',
            clinicalOutcomePriorityCs: 'Neléčený intraartikulární defekt zhoršuje dlouhodobou funkci kloubu.',
            summaryCs: met
              ? 'Bez včasné refixace či obnovy defektu dochází ke ztrátě chrupavky a bolestivým blokádám.'
              : 'Bez prokázaného volného fragmentu.',
            limitationCs: 'Heterogenní časové okno úspěšné refixace v retrospektivních sériích.',
          }),
          therapeutic: domain({
            applicable: true,
            statusMet: met,
            statusLabelCs: met ? 'Podpořeno expertním konsenzem (ESSKA 2024 Part 2)' : 'Neaktivováno',
            evidenceBasis: 'expert_consensus',
            validatedCohort: 'combined_procedures',
            clinicalOutcomePriorityCs: 'Záchrana kloubní chrupavky, prevence mechanické blokády a funkční návrat.',
            summaryCs: met
              ? 'Časná refixace/obnova defektu se souběžnou stabilizací MPFL cílí přímo na klinické výsledky.'
              : 'Není indikováno bez prokázaného dislokovaného fragmentu.',
            limitationCs: 'Opřeno o formální expertní konsenzus (Level V) a série případů (Level IV) – RCT pro neléčený volný fragment není eticky proveditelná.',
          }),
        },
      };
    },
  },

  {
    id: 'PFTP-IND-002',
    version: '2.0.0',
    titleCs: 'Recidivující nebo habituální patelární instabilita – indikace operační stabilizace',
    ruleRole: 'surgical_indication',
    clinicalDomainCs: 'Chronická / recidivující patelární instabilita (OPI)',
    populationCs: 'Pacienti s klinicky prokázanou recidivující či habituální/fixovanou luxací',
    targetCohort: 'isolated_mpfl',
    inputParametersCs: ['dislocationPattern (recurrent | habitual_or_fixed)', 'physealStatus'],
    measurementMethodologyCs:
      'Klinická dokumentace opakovaných luxací či habituální luxace ve flexi spolu s posouzením apprehension testu a funkčního omezení.',
    activationConditionsCs: 'Dokumentovány ≥ 2 luxace nebo habituální/fixovaná luxace bez akutního OCF.',
    diagnosticThresholdCs: 'Klinická klasifikace OPI (≥ 2 epizody) nebo habituální/obligátní luxace.',
    riskFactorSignificanceCs: 'Vysoká klinická pravděpodobnost pokračujících recidiv a sekundárního poškození chrupavky.',
    indicationThresholdCs:
      'Terapeutická evidence: Rekonstrukce MPFL výrazně snižuje recidivy luxací a zlepšuje funkční skóre (Kujala/Lysholm) v observačních studiích a konsenzu ESSKA (Level III–V); přídatné kostní korekce pouze selektivně dle PFTP-IND-004.',
    exclusionConditionsCs: ['Akutní dislokovaný OCF (PFTP-IND-001)', 'Bolest bez objektivity instability (PFTP-IND-003)'],
    contraindicationsCs: [
      'Otevřené fýzy blokují dospělé kostní výkony (ponechávají fyze šetřící MPFL).',
      'Pokročilá PF artróza významně omezuje přínos stabilizace.',
    ],
    recommendedActionCs:
      'Anatomická rekonstrukce MPFL (fyze šetřící při otevřených fýzách) se souběžnou předoperační RHB; případné kostní korekce zvažovat přísně individuálně podle klinických výsledků a komplikací.',
    clinicalRationaleCs:
      'Primárním cílem je klinická stabilita (zastavení recidivujících luxací a návrat funkce) s nízkou mírou komplikací (správná poloha femorálního tunelu, bez přepětí štěpu).',
    alternativesCs: ['Strukturovaná fyzioterapie při odmítnutí operace či pokročilé artróze'],
    evidenceIds: ['dejour_2021_guidelines', 'dejour_2025_current', 'esska_2024_part2', 'dejour_1994'],
    evidenceQualityCs:
      'Observační klinické studie a systematické přehledy (Level III–IV) + formální konsenzus ESSKA (Level V).',
    limitationsCs:
      'Rozhodnutí o přidání dalších kostních výkonů k MPFL zůstává založeno na observačních datech a konsenzu.',
    conflictingInterpretations: [],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Ověřeno z Dejour 2021, Dejour 2025, Dejour 1994 a ESSKA 2024 Part 2.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const triggered = !ctx.hasDisplacedOcf && ctx.isRecurrentOrHabitual;
      return {
        diagnosticThresholdMet: ctx.isRecurrentOrHabitual,
        indicationCriteriaMet: triggered,
        excluded: ctx.hasDisplacedOcf && ctx.isRecurrentOrHabitual,
        exclusionReasonCs: ctx.hasDisplacedOcf ? 'Nadřazeno pravidlem OCF.' : undefined,
        contraindicated: false,
        triggered,
        runtimeDetailCs: triggered
          ? 'AKTIVNÍ TERAPEUTICKÁ INDIKACE: Objektivní recidivující/habituální instabilita – rekonstrukce MPFL cílí na snížení recidiv a obnovu funkce.'
          : 'Nejedná se o recidivující či habituální luxaci.',
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: ctx.isRecurrentOrHabitual,
            statusLabelCs: ctx.isRecurrentOrHabitual
              ? 'Klinicky potvrzená recidivující/habituální instabilita (OPI)'
              : 'Mimo fenotyp OPI / habituální luxace',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs: 'Klinická klasifikace nutná k odlišení OPI od bolesti bez instability.',
            summaryCs: ctx.isRecurrentOrHabitual
              ? 'Dokumentované opakované luxace či habituální luxace.'
              : 'Bez prokázané recidivující nebo habituální luxace.',
            limitationCs: 'Morfologie na MRI sama o sobě OPI nevytváří.',
          }),
          prognostic: domain({
            applicable: ctx.isRecurrentOrHabitual,
            statusMet: ctx.isRecurrentOrHabitual,
            statusLabelCs: ctx.isRecurrentOrHabitual
              ? 'Vysoké riziko dalších luxací bez stabilizace; výsledek závisí i na kostním terénu'
              : 'Nerelevantní',
            evidenceBasis: 'observational_only',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs:
              'V kohortě izolované MPFL sledujeme selhání při těžkém bumpu či patella alta (Dandu 2025).',
            summaryCs: 'Opakovaná instabilita má nízkou pravděpodobnost úpravy pouhou další fyzioterapií.',
            limitationCs: 'Rizikové faktory selhání MPFL (Dandu 2025) jsou observační a nepřenášejí se na neoperovanou populaci.',
          }),
          therapeutic: domain({
            applicable: true,
            statusMet: triggered,
            statusLabelCs: triggered
              ? 'Podpořeno klinickými výsledky (snížení recidiv a zlepšení funkce, observační + ESSKA)'
              : 'Neaktivováno',
            evidenceBasis: 'observational_and_consensus',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs:
              'Prioritními výstupy jsou stabilita bez recidiv, funkce (Kujala/Lysholm) a minimalizace komplikací malpozice či přepětí štěpu.',
            summaryCs: triggered
              ? 'Rekonstrukce MPFL prokazatelně snižuje recidivy u klinicky potvrzené OPI.'
              : 'Indikace není splněna bez potvrzené OPI nebo při prioritním akutním OCF.',
            limitationCs: 'Volba izolovaného MPFL vs. kombinované kostní korekce stojí na observačních datech (Level III–IV) a expertním konsenzu (Level V).',
          }),
        },
      };
    },
  },

  {
    id: 'PFTP-IND-003',
    version: '2.0.0',
    titleCs: 'Subjektivní instabilita vs. bolestivý patelární syndrom (ochrana před falešnou indikací)',
    ruleRole: 'surgical_indication',
    clinicalDomainCs: 'Diferenciální diagnostika – subjektivní instabilita vs. přední bolest',
    populationCs: 'Pacienti bez dokumentované plné luxace se subjektivní nejistotou nebo přední bolestí',
    targetCohort: 'general_or_non_instability',
    inputParametersCs: ['dislocationPattern', 'dominantSymptom', 'apprehensionTest', 'rehabStatus'],
    measurementMethodologyCs:
      'Klinické vyšetření (apprehension test ve 30° flexi, J-sign) a zhodnocení odpovědi na ≥ 3–6měsíční strukturovanou fyzioterapii.',
    activationConditionsCs:
      'Subjektivní instabilita / bolest bez plné luxace: stabilizační operace pouze po selhání RHB při pozitivním apprehension testu.',
    diagnosticThresholdCs:
      'Klinické odlišení refrakterní OPI/subluxace (pozitivní apprehension) od PPI/PPS (negativní apprehension).',
    riskFactorSignificanceCs: 'U izolované bolesti bez instability vede MPFL ke zhoršení bolesti a přetížení mediálního kompartmentu.',
    indicationThresholdCs:
      'Terapeutická evidence: U PPI/PPS bez objektivity instability je MPFL kontraindikována (Dejour 2025); u refrakterní subluxace s +apprehension po RHB je stabilizace podmíněně zvažována dle klinických výsledků.',
    exclusionConditionsCs: [
      'Dominantní přední bolest bez pozitivity apprehension testu (stabilizace MPFL vyloučena)',
      'Dosud neabsolvovaná strukturovaná fyzioterapie',
    ],
    contraindicationsCs: ['Rekonstrukce MPFL u izolované bolesti bez instability zhoršuje klinické výsledky a bolest.'],
    recommendedActionCs:
      'U bolesti bez objektivní instability léčit konzervativně; stabilizaci vyhradit jen pro refrakterní instabilitu po selhání RHB s pozitivním apprehension testem.',
    clinicalRationaleCs:
      'Chrání pacienty před operací, která u nich nemá terapeutickou evidenci zlepšení klinických výsledků a naopak nese vysoké riziko iatrogenní bolesti.',
    alternativesCs: ['Cílená RHB VMO a kyčle'],
    evidenceIds: ['dejour_2025_current', 'fulkerson_1990_amz'],
    evidenceQualityCs: 'Expertní konsenzus a přehled (Level V, Dejour 2025) a observační série (Level IV, Fulkerson 1990).',
    limitationsCs: 'Apprehension test může být zkreslen při bolestivém spazmu – nutno vyšetřit opakovaně.',
    conflictingInterpretations: [],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Ověřeno z Dejour 2025 (PMC12139600) a Fulkerson 1990.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const pattern = ctx.patientCase.anamnesis.dislocationPattern;
      const isSubjOrPain =
        pattern === 'recurrent_subluxation' ||
        pattern === 'subjective_instability' ||
        pattern === 'pain_without_instability';
      const rehabFailed =
        ctx.patientCase.anamnesis.rehabStatus === 'completed_ineffective' ||
        (ctx.patientCase.anamnesis.rehabStatus === undefined &&
          ctx.patientCase.anamnesis.rehabCompleted);
      const posApprehension = ctx.patientCase.clinical.apprehensionTest === 'positive';

      const domains: ThreeDomainEvidenceProfile = {
        diagnostic: domain({
          applicable: isSubjOrPain,
          statusMet: posApprehension,
          statusLabelCs:
            ctx.patientCase.clinical.apprehensionTest === 'not_examined'
              ? 'Apprehension test nevyšetřen'
              : posApprehension
              ? 'Pozitivní apprehension test'
              : 'Bez objektivity instability (PPI / PPS)',
          evidenceBasis: 'direct_diagnostic_validation',
          validatedCohort: 'general_or_non_instability',
          clinicalOutcomePriorityCs: 'Zabraňuje záměně morfologické dysplazie za objektivní instabilitu.',
          summaryCs: posApprehension
            ? 'Klinický nález svědčí pro mechanickou mediální nestabilitu.'
            : 'Objektivní instabilita nebyla prokázána.',
          limitationCs: 'Vyžaduje správné klinické provedení testu bez zaměnění za bolestivost.',
        }),
        prognostic: domain({
          applicable: isSubjOrPain,
          statusMet: false,
          statusLabelCs: 'Prediktory selhání MPFL (Dandu 2025) se na bolestivý syndrom nepřenášejí',
          evidenceBasis: 'observational_only',
          validatedCohort: 'general_or_non_instability',
          clinicalOutcomePriorityCs: 'U PPS rozhoduje odpověď na fyzioterapii.',
          summaryCs: 'Významná část pacientů se subjektivními obtížemi se zlepší po 3–6 měsících cílené RHB.',
          limitationCs: 'Chybí přímé prognostické skóre specifické pouze pro PPI/PPS.',
        }),
        therapeutic: domain({
          applicable: isSubjOrPain && !ctx.hasDisplacedOcf,
          statusMet: ctx.isRefractorySubjectiveInstability,
          statusLabelCs: ctx.isIsolatedPainWithoutInstability
            ? 'Stabilizace MPFL KONTRAINDIKOVÁNA (horší klinické výsledky)'
            : ctx.isRefractorySubjectiveInstability
            ? 'Podmíněná stabilizace po selhání RHB (observační/konsenzus)'
            : 'Nejprve strukturovaná konzervativní RHB',
          evidenceBasis: 'observational_and_consensus',
          validatedCohort: 'isolated_mpfl',
          clinicalOutcomePriorityCs: 'Zlepšení bolesti a funkce bez iatrogenní mediální komprese.',
          summaryCs: ctx.isRefractorySubjectiveInstability
            ? 'Teprve selhání RHB při pozitivním apprehension testu odůvodňuje stabilizační výkon.'
            : 'Bez selhání RHB a objektivního testu nemá stabilizace důkaz klinického přínosu.',
          limitationCs: 'Opřeno o expertní konsenzus a klinické série (Level IV–V).',
        }),
      };

      if (!isSubjOrPain || ctx.hasDisplacedOcf) {
        return {
          diagnosticThresholdMet: false,
          indicationCriteriaMet: false,
          excluded: !isSubjOrPain,
          contraindicated: false,
          triggered: false,
          runtimeDetailCs: 'Pravidlo se týká pouze recidivující subluxace nebo bolesti bez objektivní instability.',
          evidenceDomains: domains,
        };
      }
      if (ctx.patientCase.clinical.apprehensionTest === 'not_examined') {
        return {
          diagnosticThresholdMet: false,
          indicationCriteriaMet: false,
          excluded: true,
          exclusionReasonCs: 'Apprehension test nebyl vyšetřen – nutné doplnit před závěrem.',
          contraindicated: false,
          triggered: true,
          runtimeDetailCs: 'NEVYŠETŘENÝ APPREHENSION TEST: Doplnit vyšetření před závěrečnou indikací.',
          evidenceDomains: domains,
        };
      }
      if (ctx.isIsolatedPainWithoutInstability) {
        return {
          diagnosticThresholdMet: false,
          indicationCriteriaMet: false,
          excluded: true,
          exclusionReasonCs: 'Bolest bez objektivní instability – stabilizace MPFL vyloučena.',
          contraindicated: true,
          contraindicationReasonCs: 'Stabilizace MPFL není u izolované přední bolesti bez instability indikována.',
          triggered: true,
          runtimeDetailCs: 'VYLOUČENO Z OPERACE: Bolestivý patelární syndrom -> cílená fyzioterapie.',
          evidenceDomains: domains,
        };
      }
      return {
        diagnosticThresholdMet: posApprehension,
        indicationCriteriaMet: ctx.isRefractorySubjectiveInstability,
        excluded: !rehabFailed,
        exclusionReasonCs: !rehabFailed ? 'Neabsolvována ≥ 3–6měsíční neefektivní RHB.' : undefined,
        contraindicated: false,
        triggered: true,
        runtimeDetailCs: ctx.isRefractorySubjectiveInstability
          ? 'AKTIVNÍ TERAPEUTICKÁ INDIKACE: Refrakterní subluxace s +apprehension po neúspěšné RHB.'
          : 'Zahájit či pokračovat v primárním 3–6měsíčním programu strukturované RHB.',
        evidenceDomains: domains,
      };
    },
  },

  {
    id: 'PFTP-IND-004',
    version: '3.0.0',
    titleCs: 'Přídatné kostní korekce („menu à la carte“) – observační/konsenzuální zvážení nad rámec MPFL',
    ruleRole: 'surgical_indication',
    clinicalDomainCs: 'Kombinovaná kostní chirurgie při potvrzené stabilizační indikaci',
    populationCs: 'Výhradně skeletálně zralí pacienti s klinicky prokázanou OPI či selháním RHB/MPFL',
    targetCohort: 'combined_procedures',
    inputParametersCs: [
      'physealStatus',
      'ttTgMm / ttTgModality / ttPclMm / trochlearGrooveMedialization / tibiofemoralRotationDeg',
      'catonDeschampsIndex / speRatio / jSign',
      'trochlearDysplasia / dejourV3Direct / trochlearBumpMm',
      'femoralAnteversionDeg / torsionMeasurementMethod / externalTibialTorsionDeg / mechanicalValgusDeg',
      'cartilageStatus / chondralLocation / chondralSeverity / pfOsteoarthritisStatus / pfOaSeverity',
    ],
    measurementMethodologyCs:
      'Vícefaktorové vyšetření (TT-TG s modalitou + TT-PCL/TF rotace, CDI + SPE + J-sign, Dejour 3.0 + bump, torzní CT s metodikou, HKA/mLDFA/MPTA, stav chrupavky a PF artrózy).',
    activationConditionsCs:
      'Pouze při JIŽ splněné klinické indikaci operace (recidivující OPI / refrakterní instabilita), uzavřených fýzách, bez pokročilé PF artrózy a při klinicky korelující anatomické příčině.',
    diagnosticThresholdCs:
      'Diagnostická evidence: viz PFTP-DIAG-001 až 004 (identifikace jednotlivých kostních abnormalit).',
    riskFactorSignificanceCs:
      'Prognostická evidence: U izolované MPFL rekonstrukce zvyšují bump ≥ 5 mm a patella alta riziko selhání (Dandu 2025, observační metaanalýza) – tato asociace se nepřenáší automaticky na neoperované pacienty.',
    indicationThresholdCs:
      'Terapeutická evidence (POUZE observační Level III–IV a expertní konsenzus Level V, BEZ RCT!): Přídatné kostní korekce se nezvažují pro „normalizaci čísel“, ale pro snížení selhání stabilizace při výrazném klinickém korelátu (J-sign, selhání předchozího MPFL, těžká funkční limitace) po zvážení vyšší morbidity výkonu (pakloub, ztuhlost, patella baja, chondropatie).',
    exclusionConditionsCs: [
      'Jakákoli konzervativní indikace nebo bolest bez instability (kostní čísla nikdy operaci nespouštějí)',
      'Klamně zvýšené TT-TG při normálním TT-PCL (< 21 mm), medializaci žlábku či TF rotaci > 10°',
      'Izolované abnormální SPE (< 0,45) při normálním CDI (≤ 1,20) bez výrazného J-signu',
      'Dejour B/D nebo typ 3 bez klinického korelátu (výrazný J-sign / habituální či revizní průběh)',
    ],
    contraindicationsCs: [
      'Otevřené či neověřené mladistvé růstové ploténky',
      'Pokročilá PF artróza (Iwano III–IV)',
      'Mediální patelární chondropatie pro čistou medializaci / Fulkersonovu AMZ',
      'Defekt chrupavky trochley plné tloušťky ICRS III–IV pro trochleoplastiku',
    ],
    recommendedActionCs:
      'Zvažovat přídatnou kostní korekci pouze na základě klinických výsledků a rizikově-přínosové rozvahy kombinovaných výkonů (observační studie + ESSKA 2024 Part 2), nikoli pro normalizaci radiologických hodnot.',
    clinicalRationaleCs:
      'ESSKA 2024 Part 2 potvrzuje, že chybí RCT prokazující přesné numerické cut-offy kostních korekcí; přidání osteotomie či trochleoplastiky musí snížit klinické selhání při akceptovatelném riziku chirurgických komplikací.',
    alternativesCs: [
      'Izolovaná anatomická rekonstrukce MPFL u pacientů s hraničním nálezem či nízkou tolerancí rizika kostní morbidity',
      'Primární korekce torzní deformity místo slepé medializace TT',
    ],
    evidenceIds: [
      'esska_2024_part2',
      'dandu_2025_mpfl_failure',
      'pmid_33954219_jsign',
      'guevel_2023_tto_mpfl',
      'pintore_2026_spe_distalization',
      'aljadaan_2025_trochleoplasty',
      'dejour_2021_guidelines',
      'klasan_2024_dfo',
      'fulkerson_1990_amz',
    ],
    evidenceQualityCs:
      'Komparativní nerandomizované přehledy (Aljadaan 2025, Guevel 2023 PMC10722933), observační studie a metaanalýzy (Dandu 2025, PMID 33954219, Pintore 2026, Klasan 2024, Fulkerson 1990) a expertní konsenzus (ESSKA 2024 Part 2, Dejour 2021). Bez RCT.',
    limitationsCs:
      'Neexistence RCT potvrzujících přínos jednotlivých kostních korekcí oproti izolované MPFLR; vyšší morbidita kostních výkonů a retrospektivní limitace v PMC10722933.',
    conflictingInterpretations: [
      {
        topicCs: 'Přidání kostních výkonů k MPFL (prognostické riziko vs. terapeutický důkaz)',
        interpretationACs:
          'Observační studie (Dandu 2025, PMID 33954219) ukazují vyšší riziko selhání izolované MPFL při bumpu, CDI > 1,3 a pozitivním J-signu.',
        sourceAId: 'dandu_2025_mpfl_failure',
        interpretationBCs:
          'Přehled PMC10722933 (Guevel 2023) neprokázal rozdíl reluxací u TTO + MPFLR ani nad 20 mm a ESSKA 2024 Part 2 varuje před mechanickou indikací kostní korekce podle izolovaných čísel.',
        sourceBId: 'guevel_2023_tto_mpfl',
      },
    ],
    verificationStatus: 'verified_active',
    verificationNoteCs:
      'Revidováno dle PMC10722933, Pintore 2026, Dandu 2025, Dejour 3.0 diagnostické validace a významu J-signu.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const surgicalConfirmed =
        ctx.isRecurrentOrHabitual || ctx.isRefractorySubjectiveInstability;
      const openOrYoungUnknownPhysis =
        ctx.patientCase.anamnesis.physealStatus === 'open' ||
        (ctx.patientCase.anamnesis.physealStatus === 'unknown' &&
          ctx.patientCase.anamnesis.age <= 16);
      const { anamnesis, imaging, clinical } = ctx.patientCase;
      const hasPriorSurgery =
        Boolean(anamnesis.previousStabilizationSurgery) &&
        anamnesis.previousStabilizationSurgery !== 'none';
      const hasClinicalMaltracking =
        clinical.jSign === 'marked' || clinical.jSign === 'mild';
      const hasAdvancedPfOa =
        imaging.cartilageStatus === 'advanced_pf_oa' ||
        (imaging.pfOsteoarthritisStatus === 'present' &&
          (imaging.pfOaSeverity === 'iwano_3' ||
            imaging.pfOaSeverity === 'iwano_4' ||
            !imaging.pfOaSeverity));
      const mod = imaging.ttTgModality ?? null;
      const rawTtTgHigh =
        mod !== null && imaging.ttTgMm !== null && imaging.ttTgMm >= (mod === 'mri' ? 15 : 20);
      const ttTgEtiologyChecked =
        imaging.ttPclMm !== null ||
        (Boolean(imaging.trochlearGrooveMedialization) &&
          imaging.trochlearGrooveMedialization !== 'not_assessed') ||
        (imaging.tibiofemoralRotationDeg !== undefined && imaging.tibiofemoralRotationDeg !== null);
      const ttTgConfounded =
        (imaging.ttPclMm !== null && imaging.ttPclMm < 21) ||
        imaging.trochlearGrooveMedialization === 'present' ||
        (imaging.tibiofemoralRotationDeg !== undefined &&
          imaging.tibiofemoralRotationDeg !== null &&
          imaging.tibiofemoralRotationDeg > 10);
      const hasTrueTtTg =
        rawTtTgHigh &&
        ttTgEtiologyChecked &&
        !ttTgConfounded &&
        (hasClinicalMaltracking || hasPriorSurgery);
      const hasAlta =
        imaging.catonDeschampsIndex !== null &&
        imaging.catonDeschampsIndex >= 1.3 &&
        !(imaging.speRatio !== undefined && imaging.speRatio !== null && imaging.speRatio >= 0.45) &&
        (clinical.jSign === 'marked' ||
          (clinical.jSign === 'mild' &&
            imaging.speRatio !== undefined &&
            imaging.speRatio !== null &&
            imaging.speRatio < 0.45) ||
          hasPriorSurgery);
      const hasTrochlearFullChondral =
        imaging.chondralLesionStatus === 'present' &&
        (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4') &&
        (imaging.chondralLocation === 'trochlea_central' ||
          imaging.chondralLocation === 'trochlea_lateral' ||
          imaging.chondralLocation === 'bipolar');
      const hasTrochlea =
        !hasTrochlearFullChondral &&
        (imaging.trochlearDysplasia === 'dejour_B' ||
          imaging.trochlearDysplasia === 'dejour_D' ||
          imaging.dejourV3Direct === 'grade_3' ||
          (imaging.trochlearBumpMm !== undefined &&
            imaging.trochlearBumpMm !== null &&
            imaging.trochlearBumpMm >= 5)) &&
        clinical.jSign === 'marked' &&
        !(imaging.trochlearBumpMm !== undefined &&
          imaging.trochlearBumpMm !== null &&
          imaging.trochlearBumpMm < 5);
      const antSevere =
        imaging.torsionMeasurementMethod === 'waidelich'
          ? 35
          : imaging.torsionMeasurementMethod === 'murphy' ||
            imaging.torsionMeasurementMethod === 'hernandez'
          ? 28
          : 30;
      const hasTorsionClin =
        (clinical.suspectedTorsionStatus ?? (clinical.suspectedTorsion ? 'positive' : 'negative')) ===
          'positive' ||
        clinical.jSign === 'marked' ||
        clinical.jSign === 'mild';
      const hasTorsion =
        (imaging.femoralAnteversionDeg !== null &&
          imaging.femoralAnteversionDeg >= antSevere &&
          hasTorsionClin) ||
        (imaging.externalTibialTorsionDeg !== null &&
          imaging.externalTibialTorsionDeg >= 40 &&
          hasTorsionClin) ||
        (imaging.mechanicalValgusDeg !== null && imaging.mechanicalValgusDeg > 5);
      const anyBonyDriver = !hasAdvancedPfOa && (hasTrueTtTg || hasAlta || hasTrochlea || hasTorsion);
      const anyDiagnosticThreshold =
        rawTtTgHigh ||
        (imaging.catonDeschampsIndex !== null && imaging.catonDeschampsIndex >= 1.3) ||
        imaging.trochlearDysplasia === 'dejour_B' ||
        imaging.trochlearDysplasia === 'dejour_D' ||
        imaging.dejourV3Direct === 'grade_3' ||
        (imaging.trochlearBumpMm !== undefined &&
          imaging.trochlearBumpMm !== null &&
          imaging.trochlearBumpMm >= 5) ||
        (imaging.femoralAnteversionDeg !== null && imaging.femoralAnteversionDeg > 25) ||
        (imaging.externalTibialTorsionDeg !== null && imaging.externalTibialTorsionDeg > 35) ||
        (imaging.mechanicalValgusDeg !== null && imaging.mechanicalValgusDeg > 5);

      const therapeuticSupported =
        surgicalConfirmed && !openOrYoungUnknownPhysis && !hasAdvancedPfOa && anyBonyDriver;

      const makeDomains = (
        therMet: boolean,
        therLabel: string,
        therSummary: string
      ): ThreeDomainEvidenceProfile => ({
        diagnostic: domain({
          applicable: true,
          statusMet: anyDiagnosticThreshold,
          statusLabelCs: anyDiagnosticThreshold
            ? 'Přítomny významné kostní odchylky'
            : 'Bez závažného kostního prahu',
          evidenceBasis: 'direct_diagnostic_validation',
          validatedCohort: 'general_or_non_instability',
          clinicalOutcomePriorityCs: 'Anatomická identifikace předchází slepé indikaci.',
          summaryCs: anyDiagnosticThreshold
            ? 'Alespoň jeden kostní parametr překročil anatomickou mez.'
            : 'Kostní parametry nepřekračují výrazné diagnostické meze.',
          limitationCs: 'Překročení anatomického čísla samo o sobě nezakládá indikaci operace.',
        }),
        prognostic: domain({
          applicable: anyDiagnosticThreshold,
          statusMet: anyDiagnosticThreshold && surgicalConfirmed,
          statusLabelCs: !surgicalConfirmed
            ? 'Prognóza izolovaného MPFL se mimo operační populaci nepřenáší'
            : anyDiagnosticThreshold
            ? 'Vyšší riziko selhání izolovaného MPFL v observačních datech'
            : 'Nízké kostní riziko selhání izolovaného MPFL',
          evidenceBasis: 'prognostic_association_only',
          validatedCohort: 'isolated_mpfl',
          clinicalOutcomePriorityCs:
            'Upozorňuje na zvýšené riziko selhání izolované MPFL v kohortě operovaných pacientů (Dandu 2025).',
          summaryCs: anyDiagnosticThreshold
            ? 'Výrazná dysplazie / bump / patella alta mohou zhoršit přežívání izolovaného MPFL.'
            : 'Bez výrazných prediktorů selhání MPFL.',
          limitationCs: 'Prognostický prediktor selhání izolovaného MPFL není sám o sobě RCT důkazem superiority kombinované operace.',
        }),
        therapeutic: domain({
          applicable: surgicalConfirmed,
          statusMet: therMet,
          statusLabelCs: therLabel,
          evidenceBasis: 'observational_and_consensus',
          validatedCohort: 'combined_procedures',
          clinicalOutcomePriorityCs:
            'Prioritou je redukce klinických recidiv a zlepšení funkce při kontrole rizik (pakloub, patella baja, ztuhlost, artróza) – nikoli normalizace čísel.',
          summaryCs: therSummary,
          limitationCs:
            'Výhradně observační studie (Level III–IV) a expertní konsenzus ESSKA (Level V); chybí RCT dokazující superioritu konkrétního numerického cut-offu.',
        }),
      });

      if (!surgicalConfirmed) {
        return {
          diagnosticThresholdMet: anyDiagnosticThreshold,
          indicationCriteriaMet: false,
          excluded: true,
          exclusionReasonCs:
            'Není potvrzena objektivní recidivující či refrakterní klinická instabilita – anatomické prahy nikdy neaktivují kostní operaci.',
          contraindicated: false,
          triggered: false,
          runtimeDetailCs: anyDiagnosticThreshold
            ? 'Přítomny kostní odchylky bez potvrzené operační indikace (kostní operace blokována).'
            : 'Bez klinické i anatomické indikace ke kostním výkonům.',
          evidenceDomains: makeDomains(
            false,
            'Vyloučeno – bez klinické indikace operace',
            'Diagnostická ani prognostická odchylka bez klinicky potvrzené instability neaktivuje kombinovanou kostní chirurgii.'
          ),
        };
      }
      if (openOrYoungUnknownPhysis) {
        return {
          diagnosticThresholdMet: anyDiagnosticThreshold,
          indicationCriteriaMet: false,
          excluded: false,
          contraindicated: true,
          contraindicationReasonCs:
            'Otevřené nebo neověřené mladistvé fýzy kontraindikují TTO, trochleoplastiku a dospělé osteotomie.',
          triggered: false,
          runtimeDetailCs: 'Dospělé kostní korekce blokovány pro ochranu růstových plotének.',
          evidenceDomains: makeDomains(
            false,
            'Kontraindikováno (ochrana fýz)',
            'U otevřených fýz je priorita ochrana růstu před kostními korekcemi.'
          ),
        };
      }
      if (hasAdvancedPfOa) {
        return {
          diagnosticThresholdMet: anyDiagnosticThreshold,
          indicationCriteriaMet: false,
          excluded: false,
          contraindicated: true,
          contraindicationReasonCs:
            'Pokročilá PF artróza (Iwano III–IV) kontraindikuje trochleoplastiku, distalizaci a TTO.',
          triggered: true,
          runtimeDetailCs: 'BEZPEČNOSTNÍ OMEZENÍ: Pokročilá artróza blokuje kostní korekce.',
          evidenceDomains: makeDomains(
            false,
            'Kontraindikováno (pokročilá artróza)',
            'U pokročilé artrózy převládá riziko progrese bolesti a chondropatie nad přínosem kostní korekce.'
          ),
        };
      }
      return {
        diagnosticThresholdMet: anyDiagnosticThreshold,
        indicationCriteriaMet: therapeuticSupported,
        excluded: false,
        contraindicated: false,
        triggered: therapeuticSupported,
        runtimeDetailCs: therapeuticSupported
          ? 'PODMÍNĚNÉ OBSERVAČNÍ/KONSENZUÁLNÍ ZVÁŽENÍ: Splněna klinická OPI i ověřená příčina; přínos kombinace oproti izolovanému MPFL je opřen pouze o observační data a konsenzus (bez RCT).'
          : 'Klinicky a anatomicky postačuje měkkotkáňová stabilizace (nebo příčina není jednoznačně prokázána).',
        evidenceDomains: makeDomains(
          therapeuticSupported,
          therapeuticSupported
            ? 'Zvážit na základě observačních dat (Level III–IV) a konsenzu (Level V) – bez RCT'
            : 'Kombinovaný kostní výkon není dostatečně podložen',
          therapeuticSupported
            ? 'Kombinovaná korekce se zvažuje pro snížení selhání při klinické korelaci (J-sign, pravé TT-TG, bump/alta) s vědomím vyšší chirurgické zátěže.'
            : 'Dostupné nálezy nepodporují přidání invazivní kostní procedury k MPFL.'
        ),
      };
    },
  },

  // =========================================================================
  // 4. BEZPEČNOSTNÍ POJISTKY
  // =========================================================================
  {
    id: 'PFTP-SAFE-001',
    version: '2.0.0',
    titleCs: 'Ochrana otevřených růstových plotének (pediatrický / adolescentní pacient)',
    ruleRole: 'safety_contraindication',
    clinicalDomainCs: 'Pediatrická ortopedie – prevence poruchy růstu',
    populationCs: 'Skeletálně nezralí pacienti s otevřenými či neověřenými fýzami (≤ 16 let)',
    targetCohort: 'isolated_mpfl',
    inputParametersCs: ['physealStatus (open)', 'age', 'mechanicalValgusDeg'],
    measurementMethodologyCs:
      'Hodnocení otevření distální femorální fýzy a apofýzy tuberositas tibiae na RTG / MRI.',
    activationConditionsCs: 'Fyzární status = otevřené růstové ploténky (nebo neznámé ≤ 16 let).',
    diagnosticThresholdCs: 'Otevřená distální femorální fýza a/nebo otevřená apofýza TT na RTG/MRI.',
    riskFactorSignificanceCs: 'Věk ≤ 16 let zvyšuje prognostické PISS (+1 b.) u 1. luxace.',
    indicationThresholdCs:
      'Při indikované operaci vyžaduje fyze šetřící epifyzární MPFL rekonstrukci (a řízený růst při valgozitě > 5°); TTO a trochleoplastika jsou kontraindikovány.',
    exclusionConditionsCs: ['Uzavírající se nebo uzavřené růstové ploténky'],
    contraindicationsCs: [
      'Trans-fyzární femorální tunel při MPFL rekonstrukci',
      'Kostní osteotomie tuberositas tibiae (riziko genu recurvatum)',
      'Prohlubující trochleoplastika (riziko epifyzeodézy)',
    ],
    recommendedActionCs:
      'Použít fyze šetřící epifyzární techniku MPFL rekonstrukce; kostní TTO a trochleoplastiku odložit až po uzávěru fýz.',
    clinicalRationaleCs:
      'Ochrana před závažnou iatrogenní komplikací (zástava růstu a osová deformita) při zachování dobré klinické stability.',
    alternativesCs: ['Měkkotkáňová realignace nebo vyčkání na zralost skeletu'],
    evidenceIds: ['nelitz_2013_pediatric', 'doyle_2025_pediatric_mpfl', 'esska_2024_part2'],
    evidenceQualityCs:
      'Prospektivní klinická série (Level IV, Nelitz 2013), systematický přehled (Level IV, Doyle 2025) a konsenzus ESSKA (Level V).',
    limitationsCs: 'Chybí dlouhodobé randomizované srovnání pediatrických štěpů.',
    conflictingInterpretations: [],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Ověřeno z abstraktů Nelitz 2013, Doyle 2025 a ESSKA 2024 Part 2.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const open = ctx.patientCase.anamnesis.physealStatus === 'open';
      const unknownYoung =
        ctx.patientCase.anamnesis.physealStatus === 'unknown' &&
        ctx.patientCase.anamnesis.age <= 16;
      const active = open || unknownYoung;
      return {
        diagnosticThresholdMet: active,
        indicationCriteriaMet: false,
        excluded: !active,
        contraindicated: active,
        contraindicationReasonCs: open
          ? 'Otevřené fýzy kontraindikují TTO, trochleoplastiku a trans-fyzární tunel.'
          : unknownYoung
          ? 'Neznámý stav fýz ve věku ≤ 16 let – do potvrzení uzávěru blokovat kostní výkony.'
          : undefined,
        triggered: active,
        runtimeDetailCs: open
          ? 'AKTIVNÍ BEZPEČNOSTNÍ POJISTKA: Blokovány TTO a trochleoplastika; povolena pouze fyze šetřící technika.'
          : unknownYoung
          ? 'PREVENTIVNÍ POJISTKA: Nutno ověřit uzávěr fýz před kostní operací.'
          : 'Fýzy uzavírající se či uzavřené.',
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: active,
            statusLabelCs: active ? 'Otevřené / neověřené mladistvé fýzy' : 'Skelet zralý / uzavírající se',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'general_or_non_instability',
            clinicalOutcomePriorityCs: 'Ověření uzávěru fýz předchází poruše růstu.',
            summaryCs: active ? 'Růstové ploténky vyžadují ochranu.' : 'Bez otevřené dětské fýzy.',
            limitationCs: 'Chronologický věk nenahrazuje RTG posouzení fýz.',
          }),
          prognostic: domain({
            applicable: active,
            statusMet: active,
            statusLabelCs: active ? 'Vyšší riziko iatrogenní deformity při porušení fýzy; +1 b. v PISS' : 'Nerelevantní',
            evidenceBasis: 'observational_only',
            validatedCohort: 'first_time_dislocation',
            clinicalOutcomePriorityCs: 'Mladší věk zvyšuje pravděpodobnost reluxace při konzervativní léčbě.',
            summaryCs: active ? 'Kombinuje zvýšenou biologickou vulnerabilitu růstové zóny a vyšší rekurenční sklon.' : 'Uzavřené fýzy.',
            limitationCs: 'Prognóza 1. luxace se nemění automaticky v operační nutnost.',
          }),
          therapeutic: domain({
            applicable: active,
            statusMet: false,
            statusLabelCs: active ? 'Bezpečnostní kontraindikace dospělých kostních výkonů' : 'Bez omezení fýzami',
            evidenceBasis: 'observational_and_consensus',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs: 'Minimalizace komplikací růstové chrupavky má absolutní prioritu.',
            summaryCs: active
              ? 'Při nutné stabilizaci použít výhradně fyze šetřící epifyzární MPFL.'
              : 'Dospělé výkony nejsou blokovány fyzárním statusem.',
            limitationCs: 'Opřeno o klinické série a expertní shodu (Level IV–V).',
          }),
        },
      };
    },
  },

  {
    id: 'PFTP-SAFE-002',
    version: '2.0.0',
    titleCs: 'Bezpečnostní ochrana při pokročilé PF artróze a fokálním poškození chrupavky',
    ruleRole: 'safety_contraindication',
    clinicalDomainCs: 'Chrupavka a pokročilá patelofemorální artróza (Iwano III–IV)',
    populationCs: 'Pacienti s pokročilou PF artrózou nebo lokalizovaným defektem chrupavky',
    targetCohort: 'combined_procedures',
    inputParametersCs: [
      'cartilageStatus',
      'pfOsteoarthritisStatus',
      'pfOaSeverity',
      'chondralLesionStatus',
      'chondralLocation',
      'chondralSeverity',
    ],
    measurementMethodologyCs:
      'MRI a axiální/bočný RTG pately (Iwano klasifikace, ICRS stupeň a lokalizace defektu).',
    activationConditionsCs:
      'Přítomnost pokročilé PF artrózy (Iwano III–IV) nebo mediálního / trochleárního ICRS III–IV defektu.',
    diagnosticThresholdCs: 'Iwano III–IV PF artróza; fokální defekt ICRS III–IV dle lokalizace.',
    riskFactorSignificanceCs:
      'Stabilizace či osteotomie u pokročilé artrózy nebo na poškozené mediální/trochleární ploše nesou vysoké riziko zhoršení bolesti a nekrózy laloku.',
    indicationThresholdCs:
      'Terapeutická bezpečnostní pojistka: kontraindikuje trochleoplastiku, distalizaci a čistou/AMZ TTO dle lokalizace léze.',
    exclusionConditionsCs: ['Intaktní chrupavka nebo pouze izolovaná laterální chondropatie bez pokročilé artrózy'],
    contraindicationsCs: [
      'Pokročilá PF artróza kontraindikuje trochleoplastiku, distalizaci TT, TTO a fokální biologickou obnovu',
      'Defekt chrupavky trochley ICRS III–IV kontraindikuje prohlubující trochleoplastiku',
      'Mediální chondropatie kontraindikuje Fulkersonovu AMZ i čistou medializaci TT',
    ],
    recommendedActionCs:
      'Upřednostnit klinickou symptomatičnost a prevenci artrotického přetížení před mechanickým srovnáváním os.',
    clinicalRationaleCs:
      'Klinické výsledky (bolest a progrese artrózy) po kostních osteotomiích či trochleoplastice jsou u poškozené kloubní plochy nepříznivé (Fulkerson 1990, ESSKA 2024 Part 2).',
    alternativesCs: ['Konzervativní léčba, případně patelofemorální či totální artroplastika u pokročilé OA'],
    evidenceIds: ['fulkerson_1990_amz', 'esska_2024_part2', 'dejour_2025_current'],
    evidenceQualityCs:
      'Klinická série AMZ (Level IV, Fulkerson 1990) a expertní konsenzus ESSKA (Level V).',
    limitationsCs: 'U stupně Iwano II je posouzení vysoce individuální dle dominance bolesti vs. luxací.',
    conflictingInterpretations: [],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Ověřeno z ESSKA 2024 Part 2, Dejour 2025 a Fulkerson 1990.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const { imaging } = ctx.patientCase;
      const advOa =
        imaging.cartilageStatus === 'advanced_pf_oa' ||
        (imaging.pfOsteoarthritisStatus === 'present' &&
          (imaging.pfOaSeverity === 'iwano_3' ||
            imaging.pfOaSeverity === 'iwano_4' ||
            !imaging.pfOaSeverity));
      const medialLesion =
        imaging.chondralLesionStatus === 'present' &&
        imaging.chondralLocation === 'patella_medial_odd';
      const trochFull =
        imaging.chondralLesionStatus === 'present' &&
        (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4') &&
        (imaging.chondralLocation === 'trochlea_central' ||
          imaging.chondralLocation === 'trochlea_lateral' ||
          imaging.chondralLocation === 'bipolar');
      const triggered = advOa || medialLesion || trochFull;
      return {
        diagnosticThresholdMet: triggered,
        indicationCriteriaMet: false,
        excluded: !triggered,
        contraindicated: triggered,
        contraindicationReasonCs: advOa
          ? 'Pokročilá PF artróza kontraindikuje trochleoplastiku, distalizaci a TTO a omezuje stabilizaci MPFL.'
          : trochFull
          ? 'Trochleární defekt ICRS III–IV kontraindikuje prohlubující trochleoplastiku.'
          : medialLesion
          ? 'Mediální patelární chondropatie kontraindikuje Fulkersonovu AMZ i čistou medializaci TT.'
          : undefined,
        triggered,
        runtimeDetailCs: triggered
          ? 'AKTIVNÍ BEZPEČNOSTNÍ BRÁNA CHRUPAVKY: Zohledněna artróza/lokalizace léze pro prevenci horších klinických výsledků.'
          : 'Bez kontraindikující artrózy či mediální/trochleární chondropatie.',
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: triggered,
            statusLabelCs: triggered ? 'Detekována limitující léze chrupavky / artróza' : 'Bez kontraindikující chondropatie',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'general_or_non_instability',
            clinicalOutcomePriorityCs: 'Lokalizace a stupeň poškození chrupavky limitují bezpečné výkony.',
            summaryCs: triggered ? 'Potvrzena pokročilá PF artróza či riziková fokální léze.' : 'Chrupavka bez limitující léze.',
            limitationCs: 'Hodnocení chrupavky na MRI závisí na kvalitě sekvencí.',
          }),
          prognostic: domain({
            applicable: triggered,
            statusMet: triggered,
            statusLabelCs: triggered ? 'Vysoké riziko progrese bolesti a selhání kostní korekce' : 'Bez artrózového rizika',
            evidenceBasis: 'observational_only',
            validatedCohort: 'combined_procedures',
            clinicalOutcomePriorityCs: 'Předpovídá nepříznivý funkční výsledek při přetížení postižené plochy.',
            summaryCs: triggered ? 'Pokročilá OA zhoršuje klinický výsledek stabilizací.' : 'Příznivý terén chrupavky.',
            limitationCs: 'Observační data Level IV.',
          }),
          therapeutic: domain({
            applicable: triggered,
            statusMet: false,
            statusLabelCs: triggered ? 'KONTRAINDIKACE dotčených výkonů' : 'Bez omezení chrupavkou',
            evidenceBasis: 'observational_and_consensus',
            validatedCohort: 'combined_procedures',
            clinicalOutcomePriorityCs: 'Prevence pooperační bolesti a chondrolýzy přednostně před biomechanickým přestavením.',
            summaryCs: triggered ? 'Blokuje výkony zvyšující tlak v poškozeném kompartmentu.' : 'Bez kontraindikace chrupavkou.',
            limitationCs: 'Expertní shoda a retrospektivní série.',
          }),
        },
      };
    },
  },

  {
    id: 'PFTP-SAFE-003',
    version: '2.0.0',
    titleCs: 'Rozlišení patelárního tiltu od kontraktury a zákaz izolovaného lateral release',
    ruleRole: 'safety_contraindication',
    clinicalDomainCs: 'Laterální retinakulum a sekundární vs. fixovaný patelární tilt',
    populationCs: 'Pacienti s laterálním tiltem pately nebo patelární instabilitou',
    targetCohort: 'isolated_mpfl',
    inputParametersCs: ['passiveTiltCorrectability', 'patellarTiltDeg', 'patellarGlide', 'hyperlaxityStatus'],
    measurementMethodologyCs:
      'Klinické vyšetření pasivní korigovatelnosti tiltu oproštěné od pouhého statického úhlu tiltu na CT/MRI.',
    activationConditionsCs: 'Hodnocen tilt pately nebo zvažován zásah na laterálním retinakulu.',
    diagnosticThresholdCs:
      'Skutečnou retinakulární kontrakturu určuje výhradně klinicky nekorigovatelný pasivní tilt nebo fixovaná lateralizace pately – žádný číselný úhel statického tiltu nesmí indikovat zásah na laterálním retinakulu.',
    riskFactorSignificanceCs: 'Izolované protětí laterálního retinakula vede ke zhoršení stability a riziku iatrogenní mediální subluxace.',
    indicationThresholdCs:
      'Pouze selektivní Z-prodloužení laterálního retinakula jako doplněk MPFL při klinicky prokázané retinakulární kontraktuře (bez jakéhokoli číselného prahu tiltu); izolovaný lateral release je kontraindikován.',
    exclusionConditionsCs: ['Pasivně korigovatelný patelární tilt (bez ohledu na úhel tiltu ve stupních na CT/MRI)'],
    contraindicationsCs: [
      'Izolovaný lateral release jako samostatná stabilizační operace pately (kontraindikováno)',
      'Lateral release při generalizované hyperlaxitě',
    ],
    recommendedActionCs:
      'Nikdy nepoužívat izolovaný lateral release ani číselný práh patelárního tiltu; při klinicky nekorigovatelném tiltu zvážit selektivní Z-prodloužení jen s MPFL.',
    clinicalRationaleCs:
      'Izolovaný lateral release prokazatelně selhává v klinických výsledcích stability a vyvolává závažné komplikace (mediální instabilita); vysoký statický úhel tiltu na CT/MRI bývá pouze sekundárním jevem bez kontraktury.',
    alternativesCs: ['Rekonstrukce MPFL bez zásahu na laterálním retinakulu u korigovatelného tiltu'],
    evidenceIds: ['migliorini_2021_lateral_release', 'dejour_2025_current', 'esska_2024_part2'],
    evidenceQualityCs:
      'Systematický přehled klinických výsledků a recidiv (Level III–IV, Migliorini 2021) a konsenzus ESSKA (Level V).',
    limitationsCs: 'Pasivní korigovatelnost vyžaduje klinické vyšetření uvolněného kolene.',
    conflictingInterpretations: [],
    verificationStatus: 'verified_active',
    verificationNoteCs: 'Ověřeno z Migliorini 2021, Dejour 2025 a ESSKA 2024 Part 2.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: (ctx: RuleEvaluationContext): RuleConditionCheck => {
      const { clinical } = ctx.patientCase;
      const notCorrectable =
        clinical.passiveTiltCorrectability === 'not_correctable' ||
        clinical.patellarGlide === 'fixed_lateral';
      return {
        diagnosticThresholdMet: notCorrectable,
        indicationCriteriaMet: false,
        excluded: !notCorrectable,
        contraindicated: true,
        contraindicationReasonCs: 'Izolovaný lateral release je jako samostatný stabilizační výkon kontraindikován.',
        triggered: true,
        runtimeDetailCs: notCorrectable
          ? 'Klinicky prokázána skutečná kontraktura (nekorigovatelný pasivní tilt / fixovaná lateralizace) – přípustné pouze selektivní prodloužení jako doplněk MPFL.'
          : 'Pasivní tilt korigovatelný / bez kontraktury – retinakulární uvolnění neindikováno bez ohledu na úhel tiltu na CT/MRI.',
        evidenceDomains: {
          diagnostic: domain({
            applicable: true,
            statusMet: notCorrectable,
            statusLabelCs: notCorrectable
              ? 'Klinicky prokázaná kontraktura laterálního retinakula'
              : 'Bez klinické kontraktury LR (číselný tilt není indikací)',
            evidenceBasis: 'direct_diagnostic_validation',
            validatedCohort: 'general_or_non_instability',
            clinicalOutcomePriorityCs: 'Odlišuje skutečnou kontrakturu od sekundárního statického tiltu při dysplazii.',
            summaryCs: notCorrectable
              ? 'Pasivní tilt nelze korigovat nebo je přítomna fixovaná lateralizace.'
              : 'Pasivní tilt je korigovatelný či nevyžaduje retinakulární zásah.',
            limitationCs: 'Závisí na klinickém vyšetření uvolněného kolene, nikoli na měření stupňů na snímku.',
          }),
          prognostic: domain({
            applicable: true,
            statusMet: (ctx.patientCase.imaging.patellarTiltDeg ?? 0) > 20,
            statusLabelCs: 'Tilt > 20° vstupuje pouze do validovaného PISS u 1. luxace',
            evidenceBasis: 'prognostic_association_only',
            validatedCohort: 'first_time_dislocation',
            clinicalOutcomePriorityCs: 'Nevytváří indikaci zásahu na laterálním retinakulu.',
            summaryCs: 'Statický tilt koreluje s dysplazií a insuficiencí MPFL.',
            limitationCs: 'Číselný práh patelárního tiltu neznamená retinakulární kontrakturu.',
          }),
          therapeutic: domain({
            applicable: true,
            statusMet: false,
            statusLabelCs: 'Izolovaný lateral release KONTRAINDIKOVÁN; prodloužení jen selektivní',
            evidenceBasis: 'observational_and_consensus',
            validatedCohort: 'isolated_mpfl',
            clinicalOutcomePriorityCs: 'Prevence vysoké míry reluxací a iatrogenní mediální subluxace (Migliorini 2021).',
            summaryCs: notCorrectable
              ? 'Přípustné výhradně šetrné Z-prodloužení spolu s MPFL.'
              : 'Zásah na laterálním retinakulu nezlepšuje stabilitu.',
            limitationCs: 'Systematický přehled Level III–IV a konsenzus Level V.',
          }),
        },
      };
    },
  },

  // =========================================================================
  // 5. NEOVĚŘENÁ PRAVIDLA – POVINNĚ OZNAČENA JAKO NEAKTIVNÍ
  // =========================================================================
  {
    id: 'PFTP-UNVER-001',
    version: '0.1.0-draft',
    titleCs: 'Statický klinický Q-úhel jako indikační hranice pro osteotomii tuberositas tibiae',
    ruleRole: 'surgical_indication',
    clinicalDomainCs: 'Neověřená pravidla – klinická goniometrie',
    populationCs: 'Pacienti s podezřením na maltracking pately',
    targetCohort: 'general_or_non_instability',
    inputParametersCs: ['Klinický Q-úhel (°) – v PFTP nepoužíván jako vstup pro indikaci'],
    measurementMethodologyCs: 'Povrchové goniometrické měření úhlu mezi SIAS, středem pately a TT.',
    activationConditionsCs: 'NEAKTIVNÍ – pravidlo je vyřazeno z rozhodovací logiky enginu.',
    diagnosticThresholdCs: 'V literatuře nejednotně uváděno > 15–20° bez spolehlivé korelace s CT/MRI.',
    riskFactorSignificanceCs: 'Nízká reprodukovatelnost mezi vyšetřujícími, silně ovlivněno subluxací pately.',
    indicationThresholdCs: 'Žádná – statický Q-úhel nesmí být použit k indikaci TTO.',
    exclusionConditionsCs: ['Veškeré klinické scénáře – nahrazeno CT/MRI TT-TG a TT-PCL.'],
    contraindicationsCs: ['Indikace TTO na základě samotného klinického Q-úhlu je medicínsky chybná.'],
    recommendedActionCs: 'Nepoužívat v rozhodování; nahradit CT/MRI měřením TT-TG a TT-PCL (White 2021).',
    clinicalRationaleCs: 'Pokud je patela subluxovaná laterálně, klinický Q-úhel se falešně snižuje.',
    alternativesCs: ['CT/MRI TT-TG a TT-PCL (White 2021, Seitlinger 2012)'],
    evidenceIds: ['white_2021_radiologic', 'esska_2024_part1'],
    evidenceQualityCs:
      'Systematický přehled reliability radiologických metrik (White 2021) a konsenzus ESSKA (Part 1) nepodporují Q-úhel jako operační práh.',
    limitationsCs: 'Chybí ověřená validace Q-úhlu jako operační indikační hranice.',
    conflictingInterpretations: [],
    verificationStatus: 'unverified_inactive',
    verificationNoteCs: 'NEOVĚŘENO / NEAKTIVNÍ: V enginu trvale blokováno.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: () => ({
      diagnosticThresholdMet: false,
      indicationCriteriaMet: false,
      excluded: true,
      exclusionReasonCs: 'Neověřené pravidlo je označeno jako neaktivní.',
      contraindicated: false,
      triggered: false,
      runtimeDetailCs: 'Neaktivní (neověřené pravidlo – klinický Q-úhel není akceptován jako práh).',
      evidenceDomains: unverifiedDomains('Klinický Q-úhel není validován pro indikaci TTO.'),
    }),
  },

  {
    id: 'PFTP-UNVER-002',
    version: '0.1.0-draft',
    titleCs: 'Univerzální povinný numerický práh pro rutinní kostní osteotomii u mírné patella alta (CDI 1,21–1,25)',
    ruleRole: 'surgical_indication',
    clinicalDomainCs: 'Neověřená pravidla – kostní prahy ESSKA',
    populationCs: 'Pacienti s hraničním CDI 1,21–1,25 bez výrazného J-signu',
    targetCohort: 'combined_procedures',
    inputParametersCs: ['catonDeschampsIndex (1,21–1,25)'],
    measurementMethodologyCs: 'Boční RTG nebo sagitální MRI (CDI).',
    activationConditionsCs: 'NEAKTIVNÍ – dle ESSKA 2024 Part 2 přesné univerzální prahy kostních výkonů nebyly ověřeny.',
    diagnosticThresholdCs: 'CDI > 1,20 spadá do diagnostického pásma patella alta.',
    riskFactorSignificanceCs: 'Mírně zvýšené riziko bez jednoznačného důkazu benefitu rutinní distalizace.',
    indicationThresholdCs: 'Neověřeno – nelze automaticky indikovat distalizaci TT při izolovaném CDI 1,21–1,25.',
    exclusionConditionsCs: ['Absence výrazného J-signu nebo recidivy po předchozím MPFL'],
    contraindicationsCs: ['Riziko iatrogenní patella baja a PF přetížení při zbytečné distalizaci.'],
    recommendedActionCs: 'Nepoužívat jako automatickou indikaci operace.',
    clinicalRationaleCs: 'ESSKA 2024 Part 2 výslovně uvádí absenci jednotného povinného numerického cut-offu.',
    alternativesCs: ['Izolovaná rekonstrukce MPFL při indikované operaci bez výrazného J-signu'],
    evidenceIds: ['esska_2024_part2', 'dandu_2025_mpfl_failure'],
    evidenceQualityCs:
      'Nedostatečná shoda literatury; konsenzus ESSKA 2024 Part 2 odmítá stanovit jednotný povinný numerický cut-off.',
    limitationsCs: 'Rozporné studie a chybějící RCT porovnávající prahy CDI 1,2 vs. 1,3 vs. 1,4.',
    conflictingInterpretations: [
      {
        topicCs: 'Hranice distalizace TT mezi CDI 1,20 a 1,30',
        interpretationACs:
          'Metaanalýza Dandu 2025 upozorňuje, že patella alta celkově zvyšuje riziko selhání izolovaného MPFL.',
        sourceAId: 'dandu_2025_mpfl_failure',
        interpretationBCs:
          'ESSKA 2024 Part 2 konstatuje absenci validovaného univerzálního numerického cut-offu pro povinnou distalizaci.',
        sourceBId: 'esska_2024_part2',
      },
    ],
    verificationStatus: 'unverified_inactive',
    verificationNoteCs: 'NEOVĚŘENO / NEAKTIVNÍ: V souladu s ESSKA 2024 Part 2 neaktivní.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: () => ({
      diagnosticThresholdMet: false,
      indicationCriteriaMet: false,
      excluded: true,
      exclusionReasonCs: 'Neověřené pravidlo je označeno jako neaktivní.',
      contraindicated: false,
      triggered: false,
      runtimeDetailCs: 'Neaktivní (chybí ověřený univerzální indikační cut-off pro CDI 1,21–1,25).',
      evidenceDomains: unverifiedDomains('Chybí důkaz zlepšení klinických výsledků pro rutinní distalizaci u CDI 1,21–1,25.'),
    }),
  },

  {
    id: 'PFTP-UNVER-003',
    version: '0.1.0-draft',
    titleCs: 'Dynamická 4D-CT / dynamická MRI jako samostatný operační práh',
    ruleRole: 'diagnostic_threshold',
    clinicalDomainCs: 'Neověřená pravidla – pokročilé dynamické zobrazení',
    populationCs: 'Pacienti s patelární instabilitou',
    targetCohort: 'general_or_non_instability',
    inputParametersCs: ['Dynamický tracking na 4D-CT / kinematické MRI (mimo standard PFTP)'],
    measurementMethodologyCs: 'Kinematické snímání aktivní extenze kolene v tunelu CT/MRI.',
    activationConditionsCs: 'NEAKTIVNÍ – chybí jednotná standardizace a validované prahy.',
    diagnosticThresholdCs: 'Není jednotně standardizováno napříč pracovišti.',
    riskFactorSignificanceCs: 'Výzkumně slibný dynamický popis maltrackingu.',
    indicationThresholdCs: 'Žádná – nepoužívat k rutinní indikaci výkonů.',
    exclusionConditionsCs: ['Standardní ambulantní rozhodování dle ESSKA 2024 Part 1'],
    contraindicationsCs: ['Zbytečná radiační zátěž u 4D-CT bez prokázané změny klinického výsledku.'],
    recommendedActionCs: 'Držet se standardizovaných statických metrik (TT-TG, TT-PCL, CDI, Dejour v3.0).',
    clinicalRationaleCs: 'White 2021 ukázal vysokou variabilitu nestandardizovaných dynamických metrik.',
    alternativesCs: ['Klinické posouzení J-signu + standardní MRI (Dejour v3.0)'],
    evidenceIds: ['white_2021_radiologic', 'barbosa_2023_imaging'],
    evidenceQualityCs:
      'Chybějící validace univerzálních chirurgických cut-offů (White 2021, Barbosa 2023).',
    limitationsCs: 'Heterogenní akviziční protokoly a absence referenčních norem.',
    conflictingInterpretations: [],
    verificationStatus: 'unverified_inactive',
    verificationNoteCs: 'NEOVĚŘENO / NEAKTIVNÍ: Pravidlo zůstává trvale neaktivní.',
    lastRevisedIso: RULES_LAST_REVISED_ISO,
    evaluate: () => ({
      diagnosticThresholdMet: false,
      indicationCriteriaMet: false,
      excluded: true,
      exclusionReasonCs: 'Neověřené pravidlo je označeno jako neaktivní.',
      contraindicated: false,
      triggered: false,
      runtimeDetailCs: 'Neaktivní (neověřené pravidlo – chybí standardizovaný práh 4D-CT/kinematické MRI).',
      evidenceDomains: unverifiedDomains('4D-CT a kinematické MRI nemají validovaný indikační práh.'),
    }),
  },
];

export function evaluateDecisionRules(ctx: RuleEvaluationContext): EvaluatedDecisionRule[] {
  return DECISION_RULES_DATABASE.map((rule) => {
    const isVerified = rule.verificationStatus === 'verified_active';

    const check = isVerified
      ? rule.evaluate(ctx)
      : {
          diagnosticThresholdMet: false,
          indicationCriteriaMet: false,
          excluded: true,
          exclusionReasonCs: 'Neověřené pravidlo je označeno jako neaktivní.',
          contraindicated: false,
          triggered: false,
          runtimeDetailCs: 'Neaktivní (neověřené pravidlo – bez vlivu na klinické doporučení).',
          evidenceDomains: unverifiedDomains(rule.verificationNoteCs),
        };

    // Striktní pojistka: diagnostické a prognostické pravidlo nesmí nikdy nastavit therapeutic.statusMet = true
    const enforcedDomains: ThreeDomainEvidenceProfile =
      isVerified && rule.ruleRole === 'surgical_indication'
        ? check.evidenceDomains
        : {
            ...check.evidenceDomains,
            therapeutic: {
              ...check.evidenceDomains.therapeutic,
              statusMet: false,
            },
          };

    const { evaluate: _omitEvaluate, ...metadata } = rule;
    return {
      ...metadata,
      activeInEngine: isVerified,
      diagnosticThresholdMet: isVerified ? check.diagnosticThresholdMet : false,
      indicationCriteriaMet:
        isVerified && rule.ruleRole === 'surgical_indication' ? check.indicationCriteriaMet : false,
      excluded: check.excluded,
      exclusionReasonCs: check.exclusionReasonCs,
      contraindicated: check.contraindicated,
      contraindicationReasonCs: check.contraindicationReasonCs,
      triggered: isVerified ? check.triggered : false,
      runtimeDetailCs: check.runtimeDetailCs,
      evidenceDomains: enforcedDomains,
    };
  });
}
