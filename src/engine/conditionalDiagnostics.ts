import { validateImagingMeasurements } from '../data/measurementMethodologies';
import { PatientCase } from '../models/clinical';

export interface ConditionalMeasurementPrompt {
  id:
    | 'high_tttg_etiology'
    | 'torsional_profile'
    | 'coronal_valgus'
    | 'spe_engagement'
    | 'revision_panel';
  visible: boolean;
  titleCs: string;
  whyRequestedCs: string;
  treatmentImpactCs: string;
  triggerReasonsCs: string[];
  showMldfaMpta?: boolean;
}

export interface ConditionalDiagnosticsPlan {
  highTttgEtiology: ConditionalMeasurementPrompt;
  torsionalProfile: ConditionalMeasurementPrompt;
  coronalValgus: ConditionalMeasurementPrompt;
  speEngagement: ConditionalMeasurementPrompt;
  revisionPanel: ConditionalMeasurementPrompt;
  mriFindingsRationale: {
    mpfl: { whyRequestedCs: string; treatmentImpactCs: string };
    ocf: { whyRequestedCs: string; treatmentImpactCs: string };
    chondral: { whyRequestedCs: string; treatmentImpactCs: string };
    pfOa: { whyRequestedCs: string; treatmentImpactCs: string };
  };
}

/**
 * Deterministicky vyhodnocuje, která doplňková měření mají být klinicky nabídnuta,
 * proč jsou požadována a jaké léčebné rozhodnutí mohou změnit.
 * Pokud výsledek nemá předpokládaný vliv na léčbu, panel není rutinně vyžadován.
 */
export function evaluateConditionalDiagnostics(
  patientCase: PatientCase,
  isSurgicalPlanning: boolean
): ConditionalDiagnosticsPlan {
  const { anamnesis, clinical, imaging } = patientCase;
  const validation = validateImagingMeasurements(imaging);

  const validTtTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgMod = imaging.ttTgModality ?? null;
  const ttTgPathoThreshold = ttTgMod === 'mri' ? 15 : 20;
  const isTtTgHigh = ttTgMod !== null && validTtTg !== null && validTtTg >= ttTgPathoThreshold;
  const hasHighTtTgUnclearCause =
    isTtTgHigh &&
    (imaging.ttPclMm === null ||
      imaging.ttPclMm < 24 ||
      imaging.trochlearDysplasia !== 'none' ||
      (imaging.sulcusAngleDeg !== null &&
        imaging.sulcusAngleDeg !== undefined &&
        imaging.sulcusAngleDeg >= 157) ||
      Boolean(imaging.sulcusAngleUnmeasurable) ||
      imaging.trochlearGrooveMedialization === 'present' ||
      (imaging.tibiofemoralRotationDeg !== null &&
        imaging.tibiofemoralRotationDeg !== undefined &&
        imaging.tibiofemoralRotationDeg > 10));

  const hasExistingTtTgWorkup =
    imaging.ttPclMm !== null ||
    (imaging.trochlearGrooveMedialization !== undefined &&
      imaging.trochlearGrooveMedialization !== 'not_assessed') ||
    (imaging.tibiofemoralRotationDeg !== null &&
      imaging.tibiofemoralRotationDeg !== undefined);

  const ttTgTriggers: string[] = [];
  if (isTtTgHigh) {
    ttTgTriggers.push(`vysoké ${ttTgMod!.toUpperCase()} TT–TG (${validTtTg} mm)`);
  }
  if (imaging.ttPclMm !== null && imaging.ttPclMm < 21) {
    ttTgTriggers.push(`TT–PCL v normě (${imaging.ttPclMm} mm < 21 mm)`);
  }

  // 2. Torsion suspicion
  const torsionClinicalPositive =
    clinical.suspectedTorsionStatus !== undefined
      ? clinical.suspectedTorsionStatus === 'positive'
      : clinical.suspectedTorsion;
  const ttTgTorsionDiscrepancy =
    isTtTgHigh && imaging.ttPclMm !== null && imaging.ttPclMm < 21;
  const hasSignificantTfRotation =
    imaging.tibiofemoralRotationDeg !== null &&
    imaging.tibiofemoralRotationDeg !== undefined &&
    imaging.tibiofemoralRotationDeg > 10;
  const hasExistingTorsionValues =
    imaging.femoralAnteversionDeg !== null || imaging.externalTibialTorsionDeg !== null;

  const torsionTriggers: string[] = [];
  if (torsionClinicalPositive) torsionTriggers.push('klinické podezření na torzní deformitu');
  if (ttTgTorsionDiscrepancy) torsionTriggers.push('vysoké TT–TG při normálním TT–PCL');
  if (hasSignificantTfRotation) {
    torsionTriggers.push(`tibiofemorální rotace ${imaging.tibiofemoralRotationDeg}°`);
  }

  // 3. Coronal valgus + mLDFA/MPTA when axial correction considered
  const valgusClinicalPositive =
    clinical.clinicalValgusStatus !== undefined
      ? clinical.clinicalValgusStatus === 'positive'
      : clinical.suspectedValgus;
  const hasExistingValgusValues =
    imaging.mechanicalValgusDeg !== null ||
    (imaging.mldfaDeg !== null && imaging.mldfaDeg !== undefined) ||
    (imaging.mptaDeg !== null && imaging.mptaDeg !== undefined) ||
    Boolean(imaging.axialCorrectionConsidered);

  const isAxialCorrectionConsidered =
    Boolean(imaging.axialCorrectionConsidered) ||
    (imaging.mechanicalValgusDeg !== null && imaging.mechanicalValgusDeg > 5) ||
    (imaging.mldfaDeg !== null && imaging.mldfaDeg !== undefined) ||
    (imaging.mptaDeg !== null && imaging.mptaDeg !== undefined);

  const valgusTriggers: string[] = [];
  if (valgusClinicalPositive) valgusTriggers.push('klinické genu valgum');
  if (imaging.mechanicalValgusDeg !== null && imaging.mechanicalValgusDeg > 5) {
    valgusTriggers.push(`HKA valgus ${imaging.mechanicalValgusDeg}° > 5°`);
  }

  // 4. SPE engagement
  const validCdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const hasPatellaAlta = validCdi !== null && validCdi > 1.2;
  const hasMarkedJSign = clinical.jSign === 'marked';
  const hasSuspectedEngagement = Boolean(imaging.suspectedInsufficientEngagement);
  const hasSpeValue =
    (imaging.speRatio !== undefined && imaging.speRatio !== null) ||
    (imaging.speTlMm !== undefined && imaging.speTlMm !== null) ||
    (imaging.spePlMm !== undefined && imaging.spePlMm !== null);

  const speTriggers: string[] = [];
  if (hasSuspectedEngagement) speTriggers.push('podezření na nedostatečný engagement');
  if (hasPatellaAlta) speTriggers.push(`patella alta (CDI ${validCdi!.toFixed(2)})`);
  if (hasMarkedJSign) speTriggers.push('výrazný J-sign');
  if (isSurgicalPlanning) speTriggers.push('operační plánování');

  // 5. Revision diagnostic panel
  const hasPriorSurgery =
    Boolean(anamnesis.previousStabilizationSurgery) &&
    anamnesis.previousStabilizationSurgery !== 'none';

  return {
    highTttgEtiology: {
      id: 'high_tttg_etiology',
      visible: hasHighTtTgUnclearCause || hasExistingTtTgWorkup,
      titleCs: 'Rozlišení příčiny vysokého TT–TG (TT–PCL, medializace žlábku, TF rotace)',
      whyRequestedCs:
        'Zvýšené TT–TG nemusí znamenat skutečnou lateralizaci tuberositas tibiae – může být způsobeno medializací trochleárního žlábku při dysplazii nebo zevní tibiofemorální rotací v extenzi.',
      treatmentImpactCs:
        'Rozhoduje, zda indikovat kostní medializaci TT (Elmslie–Trillat / Fulkerson), nebo zda od ní ustoupit ve prospěch MPFL + případné korekce rotace či trochley.',
      triggerReasonsCs: ttTgTriggers,
    },
    torsionalProfile: {
      id: 'torsional_profile',
      visible:
        torsionClinicalPositive ||
        ttTgTorsionDiscrepancy ||
        hasSignificantTfRotation ||
        hasExistingTorsionValues,
      titleCs: 'CT torzní profil dolní končetiny (antetorze femuru, zevní torze tibie)',
      whyRequestedCs:
        'Klinické podezření na torzní odchylku či diskrepance TT–TG / TT–PCL vyžaduje kvantifikaci rotační deformity na axiálním CT přes kyčel, koleno a hlezno.',
      treatmentImpactCs:
        'Při antetorzi femuru > 25–30° nebo zevní torzi tibie > 35° snižuje riziko selhání MPFL přidání derotační osteotomie femuru (DFO) či tibie místo izolované stabilizace.',
      triggerReasonsCs: torsionTriggers,
    },
    coronalValgus: {
      id: 'coronal_valgus',
      visible: valgusClinicalPositive || hasExistingValgusValues,
      titleCs: 'Vyšetření frontální osy DK (HKA a lokalizace mLDFA / MPTA)',
      whyRequestedCs:
        'Klinické genu valgum je nutné objektivizovat na dlouhém RTG snímku dolních končetin ve stoje (HKA). Při zvažování osové korekce určují mLDFA a MPTA etáž deformity.',
      treatmentImpactCs:
        'Valgus HKA > 5° mění plán na mediální hemiepifyzeodézu (otevřené fýzy) nebo varizační osteotomii; mLDFA < 85° vede k femorální DFO, zatímco MPTA > 90° lokalizuje korekci do tibie.',
      triggerReasonsCs: valgusTriggers,
      showMldfaMpta: isAxialCorrectionConsidered,
    },
    speEngagement: {
      id: 'spe_engagement',
      visible:
        hasSuspectedEngagement ||
        hasPatellaAlta ||
        hasMarkedJSign ||
        isSurgicalPlanning ||
        hasSpeValue,
      titleCs: 'Doplňkové funkční měření: Sagittal patellofemoral engagement (SPE)',
      whyRequestedCs:
        'Sagitální MRI poměr TL / PL objektivizuje skutečný funkční překryv chrupavky pately a trochley v extenzi (odlišuje krátkou trochleu od čisté výšky pately).',
      treatmentImpactCs:
        'SPE < 0,45 při hraniční patella alta podporuje distalizaci TT, zatímco zachovaný SPE ≥ 0,45 varuje před nadměrnou distalizací a přetížením PF kloubu.',
      triggerReasonsCs: speTriggers,
    },
    revisionPanel: {
      id: 'revision_panel',
      visible: hasPriorSurgery,
      titleCs: 'Revizní diagnostický panel (stav po předchozí stabilizační operaci)',
      whyRequestedCs:
        'Recidiva po předchozí operaci bývá nejčastěji způsobena chybnou polohou femorálního tunelu MPFL, osteolýzou nebo přehlédnutým kostním driverem (bump, alta, TT–TG, torze/osa).',
      treatmentImpactCs:
        'Určuje nutnost přemístění femorálního tunelu do Schöttleho bodu, jednodobé vs. dvoudobé revize při rozšířeném tunelu (spongioplastika) a cíleného doplnění kostní korekce.',
      triggerReasonsCs: [
        anamnesis.previousStabilizationSurgery === 'mpfl'
          ? 'předchozí MPFL'
          : anamnesis.previousStabilizationSurgery === 'tto_or_bony'
          ? 'předchozí TTO / kostní výkon'
          : 'předchozí kombinovaná stabilizace',
      ],
    },
    mriFindingsRationale: {
      mpfl: {
        whyRequestedCs:
          'MPFL je hlavní pasivní mediální stabilizátor pately v 0–30° flexe; posouzení na MRI odlišuje akutní rupturu/avulzi od chronického ztenčení či intaktního vazu.',
        treatmentImpactCs:
          'Ovlivňuje indikaci a typ rekonstrukce MPFL (u akutních i recidivujících lézí preferována anatomická rekonstrukce před suturou dle ESSKA 2024).',
      },
      ocf: {
        whyRequestedCs:
          'MRI po luxaci detekuje volná či dislokovaná osteochondrální a čistě chondrální tělesa, která jsou na prostém RTG často přehlédnuta.',
        treatmentImpactCs:
          'Dislokovaný fragment (zejména ≥ 10 mm / ≥ 1 cm² či v zátěžové zóně) mění strategii na časnou operační refixaci fragmentu + MPFL.',
      },
      chondral: {
        whyRequestedCs:
          'Hodnotí fokální poškození kloubní chrupavky pately a trochley mimo akutní OCF fragment.',
        treatmentImpactCs:
          'Defekty ICRS III–IV (≥ 1 cm²) vyžadují současnou biologickou obnovu (AMIC/MACI/OATS); laterální/distální chondropatie upřednostňuje anteromedializaci dle Fulkersona.',
      },
      pfOa: {
        whyRequestedCs:
          'Identifikuje pokročilé degenerativní změny patelofemorálního skloubení (Iwano III–IV / zúžení štěrbiny).',
        treatmentImpactCs:
          'Významná PF artróza kontraindikuje prohlubující trochleoplastiku a zásadně omezuje přínos rekonstrukčních stabilizačních výkonů.',
      },
    },
  };
}
