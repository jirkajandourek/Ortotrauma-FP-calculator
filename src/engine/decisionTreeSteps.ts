import { validateImagingMeasurements } from '../data/measurementMethodologies';
import {
  ClinicalDecisionResult,
  PatientCase,
} from '../models/clinical';

export type DecisionTreeNodeId =
  | 'phenotype'
  | 'osteochondral_cartilage'
  | 'skeletal_maturity'
  | 'first_time_profile'
  | 'dynamic_maltracking'
  | 'trochlea_patella_height'
  | 'tt_tg_lateralization'
  | 'targeted_workup'
  | 'result';

export interface DecisionTreeEvidenceRef {
  evidenceId: string;
  shortLabelCs: string;
  roleCs: string;
}

export interface DecisionTreeNodeDescriptor {
  id: DecisionTreeNodeId;
  orderLabel: string;
  shortTitleCs: string;
  questionCs: string;
  whyPriorityCs: string;
  skippedIfCs: string;
  status: 'applicable' | 'skipped';
  skipReasonCs?: string;
  isTriggeredExtra?: boolean;
  triggerReasonCs?: string;
  summaryValueCs: string;
  evidenceRefs: DecisionTreeEvidenceRef[];
}

export interface DecisionTreePlan {
  nodes: DecisionTreeNodeDescriptor[];
  activePathIds: DecisionTreeNodeId[];
  earlyExitReasonCs: string | null;
  requiresTargetedWorkup: boolean;
  targetedTriggers: {
    highTtTgWorkup: boolean;
    torsionOrValgusWorkup: boolean;
    revisionWorkup: boolean;
  };
}

/**
 * Čistý výchozí případ pro průchod rozhodovacím stromem:
 * nezaplavuje vyšetření předvyplněnými normálními hodnotami z presetu.
 */
export function createCleanDecisionTreeCase(): PatientCase {
  return {
    side: 'right',
    anamnesis: {
      age: 20,
      physealStatus: 'closed',
      dislocationPattern: 'recurrent',
      traumaEnergy: 'low_energy',
      priorDislocationsCount: '2_3',
      activityLevel: 'recreational',
      rehabCompleted: false,
      rehabStatus: 'not_done',
      contralateralInstability: false,
      contralateralStatus: 'no',
      dominantSymptom: 'instability',
      functionalLimitation: 'sport_only',
      previousStabilizationSurgery: 'none',
      patientPreference: 'undecided',
      enableOptionalPissScore: false,
      kujalaScore: null,
      lysholmScore: null,
    },
    clinical: {
      apprehensionTest: 'not_examined',
      jSign: 'not_examined',
      patellarGlide: 'not_examined',
      passiveTiltCorrectability: 'not_examined',
      effusion: 'not_examined',
      hyperlaxityBeighton: false,
      hyperlaxityStatus: 'not_examined',
      beightonScore: null,
      suspectedValgus: false,
      clinicalValgusStatus: 'not_examined',
      suspectedTorsion: false,
      suspectedTorsionStatus: 'not_examined',
      lateralRetinaculumTightness: false,
      romStatus: 'not_examined',
    },
    imaging: {
      osteochondralFracture: 'none',
      trochlearDysplasia: 'none',
      dejourV3Direct: 'none',
      catonDeschampsIndex: null,
      ttTgMm: null,
      ttTgModality: null,
      sulcusAngleDeg: null,
      lateralTrochlearInclinationDeg: null,
      trochlearBumpMm: null,
      speRatio: null,
      ttPclMm: null,
      trochlearGrooveMedialization: 'not_assessed',
      tibiofemoralRotationDeg: null,
      mpflStatus: 'not_evaluated',
      chondralLesionStatus: 'not_evaluated',
      pfOsteoarthritisStatus: 'not_evaluated',
      patellarTiltDeg: null,
      cartilageStatus: 'normal',
      femoralAnteversionDeg: null,
      torsionMeasurementMethod: 'not_specified',
      externalTibialTorsionDeg: null,
      mechanicalValgusDeg: null,
      axialCorrectionConsidered: false,
      mldfaDeg: null,
      mptaDeg: null,
    },
    revisionDiagnostics: {
      femoralTunnelPosition: 'not_evaluated',
      graftStatus: 'not_evaluated',
      missedBonyDrivers: 'not_evaluated',
      priorHardwareConflict: 'not_evaluated',
    },
    clinicalNote: '',
  };
}

function summarizePhenotypeNode(patientCase: PatientCase): string {
  const { anamnesis, clinical } = patientCase;
  const patternMap: Record<PatientCase['anamnesis']['dislocationPattern'], string> = {
    first_time: 'První luxace',
    recurrent: 'Recidivující luxace',
    recurrent_subluxation: 'Recidivující subluxace',
    habitual_or_fixed: 'Habituelní / fixovaná luxace',
    subjective_instability: 'Subjektivní instabilita',
    pain_without_instability: 'Bolest bez instability',
  };
  const parts = [patternMap[anamnesis.dislocationPattern]];
  if (
    anamnesis.previousStabilizationSurgery &&
    anamnesis.previousStabilizationSurgery !== 'none'
  ) {
    parts.push('Po stabilizaci (revize)');
  }
  if (clinical.apprehensionTest === 'positive') parts.push('Apprehension +');
  else if (clinical.apprehensionTest === 'negative') parts.push('Apprehension −');
  return parts.join(' · ');
}

function summarizeOsteochondralNode(patientCase: PatientCase): string {
  const { imaging } = patientCase;
  if (imaging.osteochondralFracture === 'displaced_fragment') {
    const size = imaging.ocfSizeMm ? ` (${imaging.ocfSizeMm} mm)` : '';
    return `Dislokovaný OCF${size}`;
  }
  if (
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    imaging.pfOsteoarthritisStatus === 'present'
  ) {
    return 'Pokročilá PF artróza (Iwano III–IV)';
  }
  if (
    imaging.chondralLesionStatus === 'present' ||
    imaging.cartilageStatus === 'focal_full_thickness'
  ) {
    const size = imaging.chondralSizeCm2 ? ` (${imaging.chondralSizeCm2} cm²)` : '';
    return `Fokální defekt chrupavky${size}`;
  }
  if (imaging.osteochondralFracture === 'small_avulsion') {
    return 'Malá avulze bez dislokace';
  }
  return 'Bez OCF a bez pokročilé PF artrózy';
}

function summarizeMaturityNode(patientCase: PatientCase): string {
  const { anamnesis } = patientCase;
  const physisMap: Record<PatientCase['anamnesis']['physealStatus'], string> = {
    open: 'Otevřené fýzy',
    closing: 'Zavírající se fýzy',
    closed: 'Uzavřené fýzy',
    unknown: 'Fýzy neznámé',
  };
  return `${anamnesis.age} let · ${physisMap[anamnesis.physealStatus]}`;
}

function summarizeFirstTimeNode(patientCase: PatientCase): string {
  const { anamnesis } = patientCase;
  const parts: string[] = [];
  if (anamnesis.contralateralStatus === 'yes' || anamnesis.contralateralInstability) {
    parts.push('Kontralaterální +');
  } else {
    parts.push('Bilat. negativní');
  }
  if (anamnesis.activityLevel === 'pivoting_competitive') {
    parts.push('Pivoting sport');
  } else if (anamnesis.activityLevel === 'recreational') {
    parts.push('Rekreační aktivita');
  } else {
    parts.push('Nízká zátěž');
  }
  return parts.join(' · ');
}

function summarizeDynamicNode(patientCase: PatientCase): string {
  const { clinical, anamnesis } = patientCase;
  const jSignMap: Record<PatientCase['clinical']['jSign'], string> = {
    absent: 'J-sign 0',
    mild: 'Mírný J-sign',
    marked: 'Výrazný J-sign',
    not_examined: 'J-sign nevyšetřen',
  };
  const parts = [jSignMap[clinical.jSign]];
  if (
    clinical.passiveTiltCorrectability === 'not_correctable' ||
    clinical.lateralRetinaculumTightness
  ) {
    parts.push('Kontraktura LR');
  }
  if (clinical.clinicalValgusStatus === 'positive' || clinical.suspectedValgus) {
    parts.push('Suspektní valgus');
  }
  if (clinical.suspectedTorsionStatus === 'positive' || clinical.suspectedTorsion) {
    parts.push('Suspektní torze');
  }
  if (anamnesis.rehabStatus === 'completed_ineffective') {
    parts.push('RHB selhala');
  }
  return parts.join(' · ');
}

function summarizeTrochleaCdiNode(patientCase: PatientCase): string {
  const { imaging } = patientCase;
  const parts: string[] = [];
  if (imaging.trochlearDysplasia !== 'none') {
    parts.push(imaging.trochlearDysplasia.replace('dejour_', 'Dejour '));
  } else if (imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none') {
    parts.push(`Dejour 3.0 (${imaging.dejourV3Direct.replace('grade_', 'typ ')})`);
  } else {
    parts.push('Trochlea bez Dejour typu');
  }

  if (imaging.trochlearBumpMm !== null && imaging.trochlearBumpMm !== undefined) {
    parts.push(`Bump ${imaging.trochlearBumpMm} mm`);
  }
  if (imaging.catonDeschampsIndex !== null) {
    parts.push(`CDI ${imaging.catonDeschampsIndex.toFixed(2)}`);
  } else {
    parts.push('CDI nezadáno');
  }
  if (imaging.speRatio !== null && imaging.speRatio !== undefined) {
    parts.push(`SPE ${imaging.speRatio.toFixed(2)}`);
  }
  return parts.join(' · ');
}

function summarizeTtTgNode(patientCase: PatientCase): string {
  const { imaging } = patientCase;
  if (imaging.ttTgMm === null) return 'TT-TG nezadáno';
  const mod =
    imaging.ttTgModality === 'ct'
      ? 'CT'
      : imaging.ttTgModality === 'mri'
      ? 'MRI'
      : 'modalita neuvedena';
  return `TT-TG ${imaging.ttTgMm} mm (${mod})`;
}

function summarizeTargetedNode(
  patientCase: PatientCase,
  triggers: DecisionTreePlan['targetedTriggers']
): string {
  const parts: string[] = [];
  const { imaging, revisionDiagnostics } = patientCase;
  if (triggers.highTtTgWorkup) {
    parts.push(
      imaging.ttPclMm !== null ? `TT-PCL ${imaging.ttPclMm} mm` : 'TT-PCL doplnit'
    );
  }
  if (triggers.torsionOrValgusWorkup) {
    if (imaging.femoralAnteversionDeg !== null) {
      parts.push(`Anteverze ${imaging.femoralAnteversionDeg}°`);
    }
    if (imaging.externalTibialTorsionDeg !== null) {
      parts.push(`Tib. torze ${imaging.externalTibialTorsionDeg}°`);
    }
    if (imaging.mechanicalValgusDeg !== null) {
      parts.push(`HKA valgus ${imaging.mechanicalValgusDeg}°`);
    }
    if (parts.length === 0) parts.push('Torze / osa k doplnění');
  }
  if (triggers.revisionWorkup) {
    if (revisionDiagnostics?.femoralTunnelPosition === 'malpositioned_anterior_proximal') {
      parts.push('Malpozice tunelu');
    } else if (revisionDiagnostics?.graftStatus === 'ruptured_absent') {
      parts.push('Selhaný štěp');
    } else {
      parts.push('Revizní profil');
    }
  }
  return parts.join(' · ') || 'Cílené dovyšetření';
}

/**
 * Dynamicky sestaví priority rozhodovacího stromu podle aktuálně zadaných údajů:
 * zobrazuje pouze uzly, které mají pro danou populaci a větev skutečnou rozhodovací váhu.
 */
export function buildDecisionTreePlan(
  patientCase: PatientCase,
  decision?: ClinicalDecisionResult
): DecisionTreePlan {
  const { anamnesis, clinical, imaging } = patientCase;
  const validation = validateImagingMeasurements(imaging);

  const hasPriorStabilization =
    Boolean(anamnesis.previousStabilizationSurgery) &&
    anamnesis.previousStabilizationSurgery !== 'none';

  const isPainWithoutInstability =
    (anamnesis.dislocationPattern === 'pain_without_instability' &&
      clinical.apprehensionTest !== 'positive') ||
    ((anamnesis.dislocationPattern === 'subjective_instability' ||
      anamnesis.dislocationPattern === 'recurrent_subluxation') &&
      anamnesis.dominantSymptom === 'anterior_pain' &&
      clinical.apprehensionTest === 'negative');

  const isFirstTime =
    !hasPriorStabilization && anamnesis.dislocationPattern === 'first_time';

  const hasDisplacedOcf = imaging.osteochondralFracture === 'displaced_fragment';

  const isImmature =
    anamnesis.physealStatus === 'open' ||
    (anamnesis.physealStatus === 'unknown' && anamnesis.age <= 16);

  const ttTgVal = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgMod = imaging.ttTgModality ?? null;
  const isHighTtTg =
    ttTgVal !== null &&
    ttTgMod !== null &&
    ttTgVal >= (ttTgMod === 'mri' ? 15 : 20);

  const torsionOrValgusSuspected =
    clinical.suspectedTorsionStatus === 'positive' ||
    clinical.suspectedTorsion ||
    clinical.clinicalValgusStatus === 'positive' ||
    clinical.suspectedValgus ||
    imaging.femoralAnteversionDeg !== null ||
    imaging.externalTibialTorsionDeg !== null ||
    imaging.mechanicalValgusDeg !== null;

  const targetedTriggers = {
    highTtTgWorkup: isHighTtTg && !isPainWithoutInstability,
    torsionOrValgusWorkup: torsionOrValgusSuspected && !isPainWithoutInstability,
    revisionWorkup: hasPriorStabilization && !isPainWithoutInstability,
  };

  const requiresTargetedWorkup =
    targetedTriggers.highTtTgWorkup ||
    targetedTriggers.torsionOrValgusWorkup ||
    targetedTriggers.revisionWorkup;

  let earlyExitReasonCs: string | null = null;
  if (isPainWithoutInstability && !hasDisplacedOcf) {
    earlyExitReasonCs =
      'Přední bolest kolene bez objektivní instability (apprehension negativní): dle lyonské klasifikace (Dejour 2025) nejde o OPI; rekonstrukce MPFL ani kostní korekce pouze dle MRI morfologie nejsou indikovány.';
  } else if (hasDisplacedOcf) {
    earlyExitReasonCs =
      'Dislokovaný osteochondrální fragment (OCF) přerušuje elektivní kostní algoritmus: prioritou je časná záchrana chrupavky (ESSKA 2024 Part 2) ± souběžná stabilizace MPFL.';
  }

  const skipOsteotomyForPain = isPainWithoutInstability;
  const skipElectiveBonyForFirstTime = isFirstTime && !hasDisplacedOcf;

  const nodes: DecisionTreeNodeDescriptor[] = [
    {
      id: 'phenotype',
      orderLabel: '01',
      shortTitleCs: 'Fenotyp a stabilita',
      questionCs: 'O jaký klinický obraz patelofemorální poruchy se jedná?',
      whyPriorityCs:
        'Rozlišení první luxace, objektivní recidivující instability (OPI), revizního stavu a izolované bolesti bez instability (PPS/PPI) zásadně mění strategii. Morfologická odchylka na MRI bez klinické instability nikdy neindikuje stabilizační operaci.',
      skippedIfCs: 'Povinný vstupní uzel',
      status: 'applicable',
      summaryValueCs: summarizePhenotypeNode(patientCase),
      evidenceRefs: [
        {
          evidenceId: 'dejour_2025_current',
          shortLabelCs: 'Dejour 2025 (OPI vs. PPI/PPS)',
          roleCs: 'Klasifikace fenotypů a zákaz operace bez klinické instability',
        },
        {
          evidenceId: 'esska_2024_part1',
          shortLabelCs: 'ESSKA 2024 Part 1',
          roleCs: 'Iniciální stratifikace první luxace',
        },
      ],
    },
    {
      id: 'osteochondral_cartilage',
      orderLabel: '02',
      shortTitleCs: 'Chrupavka, OCF a artróza',
      questionCs:
        'Je přítomen dislokovaný osteochondrální fragment, fokální defekt chrupavky ≥ 1 cm² nebo pokročilá PF artróza?',
      whyPriorityCs:
        'Dislokovaný OCF nebo defekt ≥ 1 cm² v kontaktní zóně je urgentní/časná indikace k záchrannému reparačnímu výkonu. Naopak pokročilá PF artróza (Iwano III–IV) kontraindikuje prohlubující trochleoplastiku a omezuje kostní distalizaci.',
      skippedIfCs: 'Povinný bezpečnostní uzel pro chrupavku',
      status: 'applicable',
      summaryValueCs: summarizeOsteochondralNode(patientCase),
      evidenceRefs: [
        {
          evidenceId: 'esska_2024_part2',
          shortLabelCs: 'ESSKA 2024 Part 2',
          roleCs: 'Refixace/obnova defektů ≥ 1 cm² v kontaktní zóně',
        },
      ],
    },
    {
      id: 'skeletal_maturity',
      orderLabel: '03',
      shortTitleCs: 'Skeletální zralost a věk',
      questionCs: 'Jaký je věk pacienta a stav růstových plotének (fýz)?',
      whyPriorityCs:
        'Otevřené růstové ploténky jsou jedním z nejsilnějších prediktorů recidivy po první luxaci (OR 2,72; mladší věk OR 2,61), ale zároveň absolutně kontraindikují TTO, trochleoplastiku a klasické DFO pro riziko zástavy růstu a genua recurvata.',
      skippedIfCs: 'Přeskočí se u čisté bolesti kolene bez instability (PPS)',
      status: skipOsteotomyForPain ? 'skipped' : 'applicable',
      skipReasonCs: skipOsteotomyForPain
        ? 'Přeskočeno: izolovaná bolest kolene bez instability nesměřuje k chirurgické stabilizaci.'
        : undefined,
      summaryValueCs: summarizeMaturityNode(patientCase),
      evidenceRefs: [
        {
          evidenceId: 'huntington_2020_recurrence',
          shortLabelCs: 'Huntington 2020 (OR 2,72 / 2,61)',
          roleCs: 'Riziko recidivy u mladších pacientů a otevřených fýz po 1. luxaci',
        },
        {
          evidenceId: 'doyle_2025_pediatric_mpfl',
          shortLabelCs: 'Doyle 2025 / Nelitz 2013',
          roleCs: 'Fyze šetřící MPFL a kontraindikace osteotomií přes otevřenou fýzu',
        },
      ],
    },
    {
      id: 'first_time_profile',
      orderLabel: '04',
      shortTitleCs: 'Rizikový profil 1. luxace',
      questionCs:
        'Jsou u první luxace přítomny faktory vysokého rizika recidivy a jaký je postoj k RHB?',
      whyPriorityCs:
        'Po první nekomplikované luxaci bez OCF zůstává metodou první volby strukturovaná fyzioterapie (ortéza dlouhodobě nesnižuje recidivu). Individuální zvážení časné MPFLR připadá v úvahu při kumulaci rizik (mladší věk, otevřené fýzy, vysoké sportovní nároky, kontralaterální instabilita) a souhlasu pacienta.',
      skippedIfCs: 'Zobrazuje se pouze u první luxace pately',
      status: isFirstTime && !hasDisplacedOcf ? 'applicable' : 'skipped',
      skipReasonCs: hasDisplacedOcf
        ? 'Přeskočeno: dislokovaný OCF již zakládá přímou operační indikaci k záchraně chrupavky + MPFL.'
        : !isFirstTime
        ? 'Přeskočeno: uzel je určen výhradně pro stratifikaci první luxace (nepřenášíme pravidla mezi populacemi).'
        : undefined,
      summaryValueCs: summarizeFirstTimeNode(patientCase),
      evidenceRefs: [
        {
          evidenceId: 'esska_2024_part2',
          shortLabelCs: 'ESSKA 2024 Part 2',
          roleCs: 'Strukturovaná RHB primárně; zbytečnost dlouhodobé ortézy',
        },
        {
          evidenceId: 'balcarek_2014_piss',
          shortLabelCs: 'Balcarek 2014 (PISS)',
          roleCs: 'Stratifikace rizika recidivy po 1. luxaci',
        },
      ],
    },
    {
      id: 'dynamic_maltracking',
      orderLabel: '05',
      shortTitleCs: 'J-sign, LR a klinická osa',
      questionCs:
        'Jaký je stupeň J-signu, pasivní korigovatelnost pately a klinické podezření na osovou/torzní vadu?',
      whyPriorityCs:
        'Pozitivní preoperační J-sign je nezávislým prediktorem selhání izolované rekonstrukce MPFL (OR 3,04). Pasivní nekorigovatelnost tiltu (nikoliv samotná numerická hodnota tiltu) rozhoduje o prodloužení laterálního retinakula; klinický valgus či torze spouštějí cílené CT/dlouhou osu.',
      skippedIfCs: 'Přeskočí se u čisté bolesti bez instability nebo při přerušení urgentním OCF',
      status:
        skipOsteotomyForPain || hasDisplacedOcf ? 'skipped' : 'applicable',
      skipReasonCs: skipOsteotomyForPain
        ? 'Přeskočeno: u bolesti bez instability se maltracking neřeší stabilizační chirurgií.'
        : hasDisplacedOcf
        ? 'Přeskočeno v rychlém stromu: u dislokovaného OCF rozhoduje záchrana fragmentu (± souběžná MPFLR).'
        : undefined,
      summaryValueCs: summarizeDynamicNode(patientCase),
      evidenceRefs: [
        {
          evidenceId: 'pmid_33954219_jsign',
          shortLabelCs: 'PMID 33954219 (J-sign OR 3,04)',
          roleCs: 'Nezávislý prediktor selhání izolované MPFLR',
        },
        {
          evidenceId: 'dejour_2025_current',
          shortLabelCs: 'Dejour 2025',
          roleCs: 'Tilt jako sekundární fenomén vs. klinická kontraktura LR',
        },
      ],
    },
    {
      id: 'trochlea_patella_height',
      orderLabel: '06',
      shortTitleCs: 'Trochlea a výška pately (CDI)',
      questionCs:
        'Jaká je morfologie trochley (Dejour B/D s bumpem ≥ 5 mm) a výška pately (CDI / SPE)?',
      whyPriorityCs:
        'V kohortě izolované MPFLR predikují selhání zejména Dejour B/D s trochleárním bumpem (OR 3,28) a CDI > 1,3 (OR 2,72). Diagnostický práh CDI > 1,2 ani patologické SPE < 0,45 samy neindikují distalizaci bez souhlasného maltrackingu; u 1. luxace jde pouze o prognostický faktor (OR 4,15 dysplazie; OR 2,38 alta).',
      skippedIfCs: 'Přeskočí se u čisté bolesti bez instability nebo při přerušení urgentním OCF',
      status:
        skipOsteotomyForPain || hasDisplacedOcf ? 'skipped' : 'applicable',
      skipReasonCs: skipOsteotomyForPain
        ? 'Přeskočeno: u PPS/PPI bez instability trochleoplastika ani distalizace nepřicházejí v úvahu.'
        : hasDisplacedOcf
        ? 'Přeskočeno: akutní priorita je refixace OCF a MPFL.'
        : undefined,
      summaryValueCs: summarizeTrochleaCdiNode(patientCase),
      evidenceRefs: [
        {
          evidenceId: 'dandu_2025_mpfl_failure',
          shortLabelCs: 'Dandu 2025 (Bump OR 3,28 · CDI > 1,3 OR 2,72)',
          roleCs: 'Metaanalýza selhání izolované MPFLR',
        },
        {
          evidenceId: 'pintore_2026_spe_distalization',
          shortLabelCs: 'Pintore 2026 (SPE)',
          roleCs: 'Funkční hodnocení engagementu pately',
        },
        {
          evidenceId: 'dejour_2025_mri_v3',
          shortLabelCs: 'Dejour 3.0 (diagnostická validace)',
          roleCs: 'Rozlišení diagnostické klasifikace od indikace trochleoplastiky',
        },
      ],
    },
    {
      id: 'tt_tg_lateralization',
      orderLabel: '07',
      shortTitleCs: 'TT–TG a lateralizace TT',
      questionCs:
        'Jaká je vzdálenost TT–TG a na jaké zobrazovací modalitě byla změřena (CT vs. MRI)?',
      whyPriorityCs:
        'CT a MRI mají odlišné prahy (CT ≥ 20 mm vs. MRI ≥ 15 mm). Podle systematického přehledu PMC10722933 není samotné TT–TG > 20 mm statisticky významným prediktorem reluxace po izolované MPFLR ani neprokazuje superioritu MPFLR+TTO bez klinického maltrackingu a bez odlišení medializace žlábku / rotace kolene.',
      skippedIfCs: 'Přeskočí se u PPS nebo při dislokovaném OCF',
      status:
        skipOsteotomyForPain || hasDisplacedOcf ? 'skipped' : 'applicable',
      skipReasonCs: skipOsteotomyForPain
        ? 'Přeskočeno: u izolované bolesti bez instability neřešíme medializaci TT.'
        : hasDisplacedOcf
        ? 'Přeskočeno: elektivní kostní osteotomie se v akutním OCF režimu odsouvá.'
        : undefined,
      summaryValueCs: summarizeTtTgNode(patientCase),
      evidenceRefs: [
        {
          evidenceId: 'guevel_2023_tto_mpfl',
          shortLabelCs: 'Guevel 2023 (PMC10722933)',
          roleCs: 'TT–TG > 20 mm samostatně neprokazuje nutnost TTO',
        },
        {
          evidenceId: 'dejour_2021_guidelines',
          shortLabelCs: 'Dejour 2021 (CT vs. MRI práh)',
          roleCs: 'Modality měření TT–TG (CT > 20 vs. MRI > 13–14 mm)',
        },
      ],
    },
    {
      id: 'targeted_workup',
      orderLabel: '08',
      shortTitleCs: 'Cílené spouštěče (TT-PCL / torze / revize)',
      questionCs:
        'Doplňující parametry vyžádané předchozím nálezem (TT–PCL, torzní CT / dlouhá osa nebo revizní diagnostika)',
      whyPriorityCs:
        'Tento uzel se aktivuje výhradně tehdy, když zvýšené TT–TG vyžaduje odlišení pravé lateralizace TT (TT–PCL) od rotace kolene, když klinika budí podezření na torzi/valgozitu, nebo jde o revizi po předchozí stabilizaci.',
      skippedIfCs: 'Automaticky přeskočeno, pokud není spuštěn žádný cílený trigger',
      status: requiresTargetedWorkup ? 'applicable' : 'skipped',
      isTriggeredExtra: requiresTargetedWorkup,
      triggerReasonCs: requiresTargetedWorkup
        ? [
            targetedTriggers.highTtTgWorkup ? 'zvýšené TT–TG' : '',
            targetedTriggers.torsionOrValgusWorkup ? 'suspektní torze / valgus' : '',
            targetedTriggers.revisionWorkup ? 'stav po předchozí stabilizaci' : '',
          ]
            .filter(Boolean)
            .join(', ')
        : undefined,
      skipReasonCs: !requiresTargetedWorkup
        ? 'Automaticky přeskočeno: TT–TG není patologické, torze ani valgozita nejsou klinicky suspektní a nejde o revizi.'
        : undefined,
      summaryValueCs: summarizeTargetedNode(patientCase, targetedTriggers),
      evidenceRefs: [
        {
          evidenceId: 'seitlinger_2012_ttpcl',
          shortLabelCs: 'Seitlinger 2012 (TT–PCL)',
          roleCs: 'Odlišení pravé lateralizace TT od rotace kolene',
        },
        {
          evidenceId: 'dickschas_2017_torsion',
          shortLabelCs: 'Dickschas 2017 / Klasan 2024',
          roleCs: 'Posouzení femorální anteverze a kombinovaných deformit',
        },
      ],
    },
    {
      id: 'result',
      orderLabel: '09',
      shortTitleCs: 'Evidence-based doporučení',
      questionCs: 'Souhrnný klinický postup a indikační stratifikace',
      whyPriorityCs:
        'Deterministický výstup kombinuje zadané prioritní parametry s oddělenou diagnostickou, prognostickou a terapeutickou evidencí a upozorní na chybějící klíčová data či situace bez RCT opory.',
      skippedIfCs: 'Závěrečný výstup',
      status: 'applicable',
      summaryValueCs: decision
        ? decision.strategyLabelCs
        : isImmature
        ? 'Připraveno k vyhodnocení (pediatrická větev)'
        : skipElectiveBonyForFirstTime
        ? 'Připraveno k vyhodnocení (1. luxace)'
        : 'Připraveno k vyhodnocení',
      evidenceRefs: [
        {
          evidenceId: 'esska_2024_part2',
          shortLabelCs: 'ESSKA 2024 Part 2',
          roleCs: 'Souhrnný léčebný rámec',
        },
      ],
    },
  ];

  const activePathIds = nodes
    .filter((node) => node.status === 'applicable')
    .map((node) => node.id);

  return {
    nodes,
    activePathIds,
    earlyExitReasonCs,
    requiresTargetedWorkup,
    targetedTriggers,
  };
}
