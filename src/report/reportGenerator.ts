import { validateImagingMeasurements } from '../data/measurementMethodologies';
import { computeAutoDejourV3, formatDejourV3GradeCs } from '../engine/dejourV3';
import {
  formatPatientPreferenceCs,
  resolvePatientPreference,
} from '../engine/therapeuticAlgorithm';
import { EVIDENCE_DATABASE } from '../evidence/evidenceDb';
import {
  ClinicalDecisionResult,
  OutpatientReport,
  PatientCase,
} from '../models/clinical';
import {
  buildStructuredClinicalReport,
  ReportGenerationOptions,
} from './structuredReportBuilder';

function formatSideCs(side: PatientCase['side']): string {
  return side === 'right' ? 'Pravé koleno (l. dx.)' : 'Levé koleno (l. sin.)';
}

function formatPhysisCs(physis: PatientCase['anamnesis']['physealStatus']): string {
  if (physis === 'open') return 'otevřené růstové ploténky';
  if (physis === 'closing') return 'uzavírající se růstové ploténky';
  if (physis === 'unknown') return 'neznámý stav růstových plotének (nutno ověřit)';
  return 'uzavřené růstové ploténky';
}

function formatPatternCs(
  pattern: PatientCase['anamnesis']['dislocationPattern']
): string {
  switch (pattern) {
    case 'first_time':
      return 'první luxace pately';
    case 'recurrent':
      return 'recidivující luxace pately';
    case 'recurrent_subluxation':
    case 'subjective_instability':
      return 'recidivující subluxace / subjektivní instabilita';
    case 'pain_without_instability':
      return 'přední bolest bez objektivní instability';
    case 'habitual_or_fixed':
      return 'habituelní / obligátní luxace pately';
  }
}

function formatTriStateCs(val: 'positive' | 'negative' | 'not_examined'): string {
  if (val === 'positive') return 'pozitivní';
  if (val === 'negative') return 'negativní';
  return 'nevyšetřeno';
}

export function generateOutpatientReport(
  patientCase: PatientCase,
  decision: ClinicalDecisionResult,
  aiExplanation?: string | null,
  options: ReportGenerationOptions = {}
): OutpatientReport {
  const anonymized = Boolean(options.anonymized);
  const now = new Date();
  const dateStr = anonymized
    ? '[DATUM ANONYMIZOVÁNO]'
    : now.toLocaleDateString('cs-CZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });

  const { anamnesis, clinical, imaging } = patientCase;

  const priorCountLabel =
    anamnesis.priorDislocationsCount === '0'
      ? '0'
      : anamnesis.priorDislocationsCount === '1'
      ? '1'
      : anamnesis.priorDislocationsCount === '2_3'
      ? '2–3'
      : anamnesis.priorDislocationsCount === '4_plus'
      ? '≥ 4'
      : 'neznámo';

  const priorSurgeryLabel =
    anamnesis.previousStabilizationSurgery === 'mpfl'
      ? 'po rekonstrukci/sutuře MPFL'
      : anamnesis.previousStabilizationSurgery === 'tto_or_bony'
      ? 'po osteotomii TT / kostním výkonu'
      : anamnesis.previousStabilizationSurgery === 'combined_or_other'
      ? 'po kombinované / jiné stabilizaci'
      : 'žádná';

  const rehabLabel =
    anamnesis.rehabStatus === 'completed_effective'
      ? 'dokončena – s dobrým efektem'
      : anamnesis.rehabStatus === 'completed_ineffective'
      ? 'dokončena (≥ 3–6 měs.) – bez dostatečného efektu'
      : anamnesis.rehabStatus === 'in_progress'
      ? 'probíhá'
      : anamnesis.rehabCompleted
      ? 'absolvována bez dostatečného efektu'
      : 'dosud neabsolvována';

  const valgusStatus =
    clinical.clinicalValgusStatus ?? (clinical.suspectedValgus ? 'positive' : 'negative');
  const torsionStatus =
    clinical.suspectedTorsionStatus ?? (clinical.suspectedTorsion ? 'positive' : 'negative');
  const hyperlaxityStatus =
    clinical.hyperlaxityStatus ?? (clinical.hyperlaxityBeighton ? 'positive' : 'negative');
  const passiveTiltStatus =
    clinical.passiveTiltCorrectability ??
    (clinical.lateralRetinaculumTightness ? 'not_correctable' : 'correctable');

  const anamnesisLines = [
    `Strana postižení: ${formatSideCs(patientCase.side)}`,
    `Věk a skeletální zralost: ${anamnesis.age} let (${formatPhysisCs(anamnesis.physealStatus)})`,
    `Typ patologie: ${formatPatternCs(anamnesis.dislocationPattern)}${
      anamnesis.priorDislocationsCount ? ` · počet předchozích luxací: ${priorCountLabel}` : ''
    }`,
    ...(anamnesis.dislocationPattern !== 'pain_without_instability'
      ? [
          `Mechanismus první luxace: ${
            anamnesis.traumaEnergy === 'low_energy'
              ? 'nízkoenergetický / bezkontaktní'
              : anamnesis.traumaEnergy === 'high_energy'
              ? 'vysokoenergetický úraz'
              : 'neúrazový / neznámý'
          }`,
        ]
      : []),
    `Dominantní symptom: ${
      anamnesis.dominantSymptom === 'instability'
        ? 'instabilita'
        : anamnesis.dominantSymptom === 'mixed'
        ? 'smíšený (instabilita + bolest)'
        : 'přední bolest kolene'
    } · funkční omezení: ${
      anamnesis.functionalLimitation === 'severe'
        ? 'výrazné omezení'
        : anamnesis.functionalLimitation === 'daily_activities'
        ? 'běžné denní aktivity'
        : anamnesis.functionalLimitation === 'none'
        ? 'bez omezení'
        : 'pouze při sportu'
    } (${
      anamnesis.activityLevel === 'pivoting_competitive'
        ? 'vrcholový / pivotový sport'
        : anamnesis.activityLevel === 'recreational'
        ? 'rekreační aktivita'
        : 'běžná zátěž'
    })`,
    `Předchozí stabilizační operace: ${priorSurgeryLabel}`,
    ...(anamnesis.previousStabilizationSurgery &&
    anamnesis.previousStabilizationSurgery !== 'none' &&
    patientCase.revisionDiagnostics
      ? [
          `Revizní diagnostický nález: ${[
            patientCase.revisionDiagnostics.femoralTunnelPosition &&
            patientCase.revisionDiagnostics.femoralTunnelPosition !== 'not_evaluated'
              ? `femorální tunel: ${
                  patientCase.revisionDiagnostics.femoralTunnelPosition === 'anatomical_schottle'
                    ? 'anatomický (Schöttle)'
                    : patientCase.revisionDiagnostics.femoralTunnelPosition ===
                      'malpositioned_anterior_proximal'
                    ? 'malpozice (přední/proximální)'
                    : 'rozšířený / osteolýza'
                }`
              : 'femorální tunel: nehodnoceno',
            patientCase.revisionDiagnostics.graftStatus &&
            patientCase.revisionDiagnostics.graftStatus !== 'not_evaluated'
              ? `štěp: ${
                  patientCase.revisionDiagnostics.graftStatus === 'intact_functional'
                    ? 'intaktní'
                    : patientCase.revisionDiagnostics.graftStatus === 'elongated_insufficient'
                    ? 'elongovaný / insuficientní'
                    : 'ruptura / chybí'
                }`
              : 'štěp: nehodnoceno',
            patientCase.revisionDiagnostics.missedBonyDrivers &&
            patientCase.revisionDiagnostics.missedBonyDrivers !== 'not_evaluated'
              ? `kostní drivery: ${
                  patientCase.revisionDiagnostics.missedBonyDrivers === 'none_identified'
                    ? 'bez zjevného přehlédnutého driveru'
                    : patientCase.revisionDiagnostics.missedBonyDrivers ===
                      'unaddressed_dysplasia_alta_tttg'
                    ? 'přehlédnutá dysplazie / alta / TT-TG'
                    : 'přehlédnutá torze / valgus'
                }`
              : 'kostní drivery: nehodnoceno',
            patientCase.revisionDiagnostics.priorHardwareConflict === 'hardware_in_situ_conflict'
              ? 'kolizní OS materiál in situ'
              : patientCase.revisionDiagnostics.priorHardwareConflict === 'none'
              ? 'bez kolize OS materiálu'
              : null,
          ]
            .filter(Boolean)
            .join(' · ')}`,
        ]
      : []),
    `Dosavadní rehabilitace: ${rehabLabel}`,
    `Preference pacienta: ${formatPatientPreferenceCs(resolvePatientPreference(anamnesis))}`,
    `Kontralaterální instabilita: ${
      anamnesis.contralateralStatus === 'unknown'
        ? 'neznámo'
        : anamnesis.contralateralInstability
        ? 'ano'
        : 'ne'
    }`,
    ...((anamnesis.kujalaScore !== undefined && anamnesis.kujalaScore !== null) ||
    (anamnesis.lysholmScore !== undefined && anamnesis.lysholmScore !== null)
      ? [
          `Volitelná funkční skóre: ${[
            anamnesis.kujalaScore !== undefined && anamnesis.kujalaScore !== null
              ? `Kujala ${anamnesis.kujalaScore}/100`
              : null,
            anamnesis.lysholmScore !== undefined && anamnesis.lysholmScore !== null
              ? `Lysholm ${anamnesis.lysholmScore}/100`
              : null,
          ]
            .filter(Boolean)
            .join(' · ')}`,
        ]
      : []),
    ...(anonymized
      ? ['Poznámka z ambulance: [odstraněno při anonymizaci]']
      : patientCase.clinicalNote?.trim()
      ? [`Poznámka z ambulance: ${patientCase.clinicalNote.trim()}`]
      : []),
  ];

  const clinicalLines = [
    `Apprehension test: ${formatTriStateCs(clinical.apprehensionTest)}`,
    `J-sign: ${
      clinical.jSign === 'marked'
        ? 'výrazný terminální'
        : clinical.jSign === 'mild'
        ? 'mírný'
        : clinical.jSign === 'not_examined'
        ? 'nevyšetřeno'
        : 'negativní'
    }`,
    `Patellar glide: ${
      clinical.patellarGlide === 'hypermobile'
        ? 'hypermobilní (≥ 3 kvadranty)'
        : clinical.patellarGlide === 'fixed_lateral'
        ? 'fixovaná lateralizace'
        : clinical.patellarGlide === 'not_examined'
        ? 'nevyšetřeno'
        : 'fyziologický (1–2 kvadranty)'
    }`,
    `Pasivní korigovatelnost laterálního tiltu: ${
      passiveTiltStatus === 'not_correctable'
        ? 'nekorigovatelný (zkrácení laterálního retinakula)'
        : passiveTiltStatus === 'not_examined'
        ? 'nevyšetřeno'
        : 'korigovatelný (norma)'
    }`,
    `Rozsah pohybu (ROM): ${
      clinical.romStatus === 'limited'
        ? 'omezený / kloubní blokáda'
        : clinical.romStatus === 'not_examined'
        ? 'nevyšetřeno'
        : 'plný rozsah'
    } · výpotek: ${
      clinical.effusion === 'acute_hemarthrosis'
        ? 'akutní hemartros'
        : clinical.effusion === 'chronic_effusion'
        ? 'chronický výpotek'
        : clinical.effusion === 'not_examined'
        ? 'nevyšetřeno'
        : 'bez výpotku'
    }`,
    `Hyperlaxita: ${formatTriStateCs(hyperlaxityStatus)}${
      clinical.beightonScore !== undefined && clinical.beightonScore !== null
        ? ` (Beighton ${clinical.beightonScore}/9)`
        : ''
    }`,
    `Klinické genu valgum: ${formatTriStateCs(valgusStatus)} · podezření na torzní deformitu: ${formatTriStateCs(torsionStatus)}`,
    `Urgentní screening před elektivním plánem: ${
      decision.urgentTriage.detectedConditions.length > 0
        ? decision.urgentTriage.detectedConditions.map((c) => c.labelCs).join(', ')
        : 'bez akutního red-flag nálezu'
    }`,
  ];

  const validation = validateImagingMeasurements(imaging);
  const autoV3 = computeAutoDejourV3(imaging);
  const directV3 =
    imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none' ? imaging.dejourV3Direct : null;

  const ocfDetails =
    imaging.osteochondralFracture !== 'none'
      ? [
          imaging.ocfLocation ? `lokalizace: ${imaging.ocfLocation}` : null,
          imaging.ocfSizeMm !== undefined && imaging.ocfSizeMm !== null
            ? `velikost: ${imaging.ocfSizeMm} mm`
            : null,
          imaging.ocfSeverity ? `závažnost: ${imaging.ocfSeverity}` : null,
          imaging.ocfCharacter
            ? `charakter: ${
                imaging.ocfCharacter === 'pure_chondral' ? 'čistě chondrální' : 'osteochondrální'
              }`
            : null,
        ]
          .filter(Boolean)
          .join(', ')
      : '';

  const mpflStatusLabel =
    !imaging.mpflStatus || imaging.mpflStatus === 'not_evaluated'
      ? 'nehodnoceno na MRI'
      : imaging.mpflStatus === 'intact'
      ? 'intaktní'
      : `${
          imaging.mpflStatus === 'sprain_partial'
            ? 'parciální léze'
            : imaging.mpflStatus === 'complete_tear'
            ? 'kompletní ruptura'
            : 'chronická insuficience'
        }${
          imaging.mpflTearLocation || imaging.mpflSeverity || imaging.mpflLesionCharacter
            ? ` (${[
                imaging.mpflTearLocation && imaging.mpflTearLocation !== 'unknown'
                  ? `lokalizace: ${imaging.mpflTearLocation}`
                  : null,
                imaging.mpflSeverity ? `závažnost: ${imaging.mpflSeverity}` : null,
                imaging.mpflLesionCharacter ? `charakter: ${imaging.mpflLesionCharacter}` : null,
              ]
                .filter(Boolean)
                .join(', ')})`
            : ''
        }`;

  const chondralLine =
    imaging.chondralLesionStatus === 'present'
      ? `Chondrální léze (MRI): přítomna (${[
          imaging.chondralLocation ? `lokalizace: ${imaging.chondralLocation}` : null,
          imaging.chondralSizeCm2 !== undefined && imaging.chondralSizeCm2 !== null
            ? `velikost: ${imaging.chondralSizeCm2} cm²`
            : null,
          imaging.chondralSeverity ? `závažnost: ${imaging.chondralSeverity.toUpperCase()}` : null,
          imaging.chondralCharacter ? `charakter: ${imaging.chondralCharacter}` : null,
        ]
          .filter(Boolean)
          .join(', ')})`
      : imaging.chondralLesionStatus === 'absent'
      ? 'Chondrální léze (MRI): nepřítomna'
      : imaging.cartilageStatus !== 'normal' && imaging.cartilageStatus !== 'advanced_pf_oa'
      ? `Chondrální léze: ${
          imaging.cartilageStatus === 'focal_full_thickness'
            ? 'fokální defekt plné tloušťky (ICRS III–IV)'
            : 'parciální chondropatie (ICRS II)'
        }`
      : 'Chondrální léze (MRI): nehodnoceno';

  const pfOaLine =
    imaging.pfOsteoarthritisStatus === 'present'
      ? `Významná PF artróza (MRI): přítomna (${[
          imaging.pfOaLocation ? `lokalizace: ${imaging.pfOaLocation}` : null,
          imaging.pfOaExtent ? `rozsah: ${imaging.pfOaExtent}` : null,
          imaging.pfOaSeverity ? `závažnost: ${imaging.pfOaSeverity.toUpperCase()}` : null,
          imaging.pfOaCharacter ? `charakter: ${imaging.pfOaCharacter}` : null,
        ]
          .filter(Boolean)
          .join(', ')})`
      : imaging.pfOsteoarthritisStatus === 'absent'
      ? 'Významná PF artróza (MRI): nepřítomna'
      : imaging.cartilageStatus === 'advanced_pf_oa'
      ? 'Významná PF artróza: pokročilá artróza'
      : 'Významná PF artróza (MRI): nehodnoceno';

  const imagingLines = [
    `Osteochondrální fragment: ${
      imaging.osteochondralFracture === 'displaced_fragment'
        ? `ANO – dislokovaný fragment${ocfDetails ? ` (${ocfDetails})` : ''}`
        : imaging.osteochondralFracture === 'small_avulsion'
        ? `drobná marginální avulze${ocfDetails ? ` (${ocfDetails})` : ''}`
        : 'nepřítomno'
    }`,
    `Stav MPFL (MRI): ${mpflStatusLabel}`,
    chondralLine,
    pfOaLine,
    ...(imaging.trochlearDysplasia !== 'none'
      ? [
          `Trochleární dysplazie (přímé zadání Dejour A–D): ${imaging.trochlearDysplasia.replace(
            'dejour_',
            'typ '
          )}`,
        ]
      : directV3 === null && !autoV3.hasAnyMetric
      ? ['Trochleární dysplazie: nehodnoceno / nezadáno']
      : []),
    ...(directV3 !== null
      ? [`Trochleární dysplazie (přímé zadání Dejour 3.0): ${formatDejourV3GradeCs(directV3)}`]
      : autoV3.hasAnyMetric
      ? [`Automatická MRI klasifikace Dejour 3.0: ${autoV3.labelCs}`]
      : []),
    `1. Caton-Deschampsův index (CDI): ${
      imaging.catonDeschampsIndex !== null
        ? `${imaging.catonDeschampsIndex.toFixed(2)}${
            imaging.cdiInputMode === 'distances' &&
            imaging.cdiAtMm !== null &&
            imaging.cdiAtMm !== undefined &&
            imaging.cdiApMm !== null &&
            imaging.cdiApMm !== undefined
              ? ` (AT ${imaging.cdiAtMm} mm / AP ${imaging.cdiApMm} mm)`
              : ''
          }${validation.cdiState === 'out_of_range' ? ' [MIMO VALIDNÍ ROZSAH]' : ''}`
        : validation.cdiState === 'out_of_range'
        ? 'neplatné vzdálenosti AT/AP [MIMO VALIDNÍ ROZSAH]'
        : 'nezadáno'
    }`,
    `2. TT-TG vzdálenost (${
      imaging.ttTgModality ? imaging.ttTgModality.toUpperCase() : 'modalita nezvolena'
    }): ${
      imaging.ttTgMm !== null
        ? `${imaging.ttTgMm} mm${
            validation.ttTgState === 'out_of_range' ? ' [MIMO VALIDNÍ ROZSAH]' : ''
          }`
        : 'nezadáno'
    }${imaging.ttPclMm !== null ? ` · TT-PCL: ${imaging.ttPclMm} mm` : ''}${
      imaging.trochlearGrooveMedialization && imaging.trochlearGrooveMedialization !== 'not_assessed'
        ? ` · medializace žlábku: ${
            imaging.trochlearGrooveMedialization === 'present' ? 'přítomna' : 'nepřítomna'
          }`
        : ''
    }${
      imaging.tibiofemoralRotationDeg !== undefined && imaging.tibiofemoralRotationDeg !== null
        ? ` · TF rotace: ${imaging.tibiofemoralRotationDeg}°`
        : ''
    }`,
    `3. Sulcus angle (SA): ${
      imaging.sulcusAngleUnmeasurable
        ? 'anatomicky neměřitelný (konvexní trochlea)'
        : imaging.sulcusAngleDeg !== undefined && imaging.sulcusAngleDeg !== null
        ? `${imaging.sulcusAngleDeg}°${
            validation.saState === 'out_of_range' ? ' [MIMO VALIDNÍ ROZSAH]' : ''
          }`
        : 'nezadáno'
    }`,
    `4. Lateral trochlear inclination (LTI): ${
      imaging.ltiUnmeasurable
        ? 'anatomicky neměřitelná (konvexní trochlea)'
        : imaging.lateralTrochlearInclinationDeg !== undefined &&
          imaging.lateralTrochlearInclinationDeg !== null
        ? `${imaging.lateralTrochlearInclinationDeg}°${
            validation.ltiState === 'out_of_range' ? ' [MIMO VALIDNÍ ROZSAH]' : ''
          }`
        : 'nezadáno'
    }`,
    `5. Central trochlear bump: ${
      imaging.trochlearBumpMm !== undefined && imaging.trochlearBumpMm !== null
        ? `${imaging.trochlearBumpMm} mm${
            validation.bumpState === 'out_of_range' ? ' [MIMO VALIDNÍ ROZSAH]' : ''
          }`
        : 'nezadáno'
    }`,
    ...((imaging.speRatio !== undefined && imaging.speRatio !== null) ||
    validation.speState === 'out_of_range'
      ? [
          `Doplňkové funkční měření SPE: ${
            imaging.speRatio !== undefined && imaging.speRatio !== null
              ? `${imaging.speRatio.toFixed(2)}${
                  imaging.speInputMode === 'distances' &&
                  imaging.speTlMm !== null &&
                  imaging.speTlMm !== undefined &&
                  imaging.spePlMm !== null &&
                  imaging.spePlMm !== undefined
                    ? ` (TL ${imaging.speTlMm} mm / PL ${imaging.spePlMm} mm)`
                    : ''
                } (${
                  validation.speState === 'out_of_range'
                    ? 'MIMO VALIDNÍ ROZSAH'
                    : imaging.speRatio < 0.45
                    ? 'nedostatečný < 0,45'
                    : 'dostatečný ≥ 0,45'
                })`
              : 'neplatné vzdálenosti TL/PL [MIMO VALIDNÍ ROZSAH]'
          }`,
        ]
      : []),
    ...(imaging.patellarTiltDeg !== null
      ? [`Patelární tilt (doplňkový parametr): ${imaging.patellarTiltDeg}°`]
      : []),
    ...(imaging.femoralAnteversionDeg !== null ||
    imaging.externalTibialTorsionDeg !== null ||
    imaging.mechanicalValgusDeg !== null ||
    (imaging.mldfaDeg !== undefined && imaging.mldfaDeg !== null) ||
    (imaging.mptaDeg !== undefined && imaging.mptaDeg !== null)
      ? [
          `Osové / torzní parametry: ${[
            imaging.femoralAnteversionDeg !== null
              ? `femorální anteverze ${imaging.femoralAnteversionDeg}°${
                  imaging.torsionMeasurementMethod &&
                  imaging.torsionMeasurementMethod !== 'not_specified'
                    ? ` (metoda ${imaging.torsionMeasurementMethod})`
                    : ''
                }`
              : null,
            imaging.externalTibialTorsionDeg !== null
              ? `zevní torze tibie ${imaging.externalTibialTorsionDeg}°`
              : null,
            imaging.mechanicalValgusDeg !== null
              ? `HKA mechanický valgus ${imaging.mechanicalValgusDeg}°`
              : null,
            imaging.mldfaDeg !== undefined && imaging.mldfaDeg !== null
              ? `mLDFA ${imaging.mldfaDeg}°`
              : null,
            imaging.mptaDeg !== undefined && imaging.mptaDeg !== null
              ? `MPTA ${imaging.mptaDeg}°`
              : null,
          ]
            .filter(Boolean)
            .join(', ')}`,
        ]
      : []),
  ];

  const conclusionLines = [
    ...(decision.urgentTriage.isUrgent
      ? [
          `URGENTNÍ UPOZORNĚNÍ: ${decision.urgentTriage.bannerTitleCs}`,
          ...decision.urgentTriage.detectedConditions.map(
            (c) => `  - [URGENTNÍ] ${c.labelCs}: ${c.immediateActionCs}`
          ),
        ]
      : []),
    `Klinický fenotyp: ${decision.phenotype.labelCs} – ${decision.phenotype.rationaleCs}`,
    ...(decision.phenotype.morphologyOnlyWarningCs
      ? [`Poznámka k MRI morfologii: ${decision.phenotype.morphologyOnlyWarningCs}`]
      : []),
    `Rozhodnutí PFTP (databáze pravidel v${decision.rulesDatabaseVersion}): ${decision.strategyLabelCs} (${decision.urgencyLabelCs})`,
    decision.riskStratification.pissApplicable && decision.riskStratification.pissEnabled
      ? `Validovaná stratifikace PISS (1. luxace): ${decision.riskStratification.pissScore}/${decision.riskStratification.pissMaxScore} bodů – ${decision.riskStratification.estimatedRecurrenceRiskCs}`
      : `Validované PISS skóre: neaplikuje se (${decision.riskStratification.pissInapplicabilityReasonCs ?? decision.riskStratification.estimatedRecurrenceRiskCs})`,
    'Hlavní rizikové faktory recidivy (7 domén):',
    ...decision.riskStratification.mainRecurrenceRiskFactors.map(
      (rf) =>
        `  - ${rf.labelCs}: ${
          rf.status === 'present'
            ? 'PŘÍTOMEN'
            : rf.status === 'borderline'
            ? 'HRANIČNÍ'
            : rf.status === 'unknown'
            ? 'NEZNÁMO/CHYBÍ'
            : 'nepřítomen'
        } (${rf.valueSummaryCs})`
    ),
    ...(decision.riskStratification.prognosticStudyContext
      ? [
          `Prognostické metaanalýzy a prediktory selhání MPFL:`,
          `  - 1. luxace: ${decision.riskStratification.prognosticStudyContext.firstTimeDislocationMetaCs}`,
          `  - Izolovaná MPFL: ${decision.riskStratification.prognosticStudyContext.isolatedMpflPredictorsCs}`,
          `  - Posouzení pro aktuální případ: ${decision.riskStratification.prognosticStudyContext.isolatedMpflReviewSummaryCs}`,
          `  - ${decision.riskStratification.prognosticStudyContext.oddsRatioStatisticalGuardrailCs}`,
        ]
      : []),
    `Klinická rozvaha: ${decision.summaryCs}`,
    'Rozřazení do terapeutických větví algoritmu (ESSKA 2024 / Dejour):',
    ...decision.therapeuticPlan.tracks.map(
      (t) => `  - ${t.titleCs} [${t.statusLabelCs}]: ${t.summaryCs}`
    ),
    'Oddělení výsledků podle populace (priorita klinických výstupů; bez automatického přenosu mezi kohortami):',
    ...decision.populationOutcomes.map(
      (pop) =>
        `  - ${pop.titleCs} [${pop.relevanceLabelCs}]: ${pop.clinicalOutcomesSummaryCs} (Evidence: ${pop.evidenceBasisLabelCs} | Upozornění: ${pop.nonTransferWarningCs})`
    ),
    ...(decision.therapeuticPlan.osteochondralAssessment.hasLesion
      ? [
          `Osteochondrální / chondrální rozvaha: ${decision.therapeuticPlan.osteochondralAssessment.strategyCs}`,
          `  - Samostatné ošetření léze: ${decision.therapeuticPlan.osteochondralAssessment.isolatedTreatmentNeedCs}`,
          `  - Souběžná stabilizace pately: ${decision.therapeuticPlan.osteochondralAssessment.concurrentStabilizationNeedCs}`,
        ]
      : []),
    ...(decision.therapeuticPlan.ambiguousEvidenceAlternatives.length > 0
      ? [
          'Alternativy při nejednoznačné či hraniční evidenci:',
          ...decision.therapeuticPlan.ambiguousEvidenceAlternatives.map(
            (alt) => `  - ${alt.topicCs}: Možnost A (${alt.optionACs}) vs. Možnost B (${alt.optionBCs})`
          ),
        ]
      : []),
    ...(decision.combinedDeformityAssessment.hasCombinedDeformities
      ? [
          `Posouzení kombinovaných deformit (${decision.combinedDeformityAssessment.activeDriversCount} odchylky): ${decision.combinedDeformityAssessment.summaryCs}`,
          ...decision.combinedDeformityAssessment.overlappingCorrectionWarningsCs.map(
            (w) => `  - [UPOZORNĚNÍ NA OVERKOREKCI] ${w}`
          ),
          ...decision.combinedDeformityAssessment.interactions.map(
            (inter) =>
              `  - ${inter.mechanismCs}: ${inter.interactionExplanationCs} Doporučení: ${inter.sequencingRecommendationCs}`
          ),
        ]
      : []),
    ...(decision.recommendedProcedures.length > 0
      ? [
          'Doporučené operační výkony a operační plán:',
          ...decision.recommendedProcedures.flatMap((p) => {
            const header = `  - [${
              p.strength === 'primary'
                ? 'ZÁKLADNÍ'
                : p.strength === 'adjunctive'
                ? 'PŘÍDATNÝ'
                : 'KE ZVÁŽENÍ'
            }] ${p.nameCs}: ${p.rationaleCs}`;
            const bonyLines =
              p.isBonyCorrection && p.bonyCorrectionEvidenceLabelCs && p.bonyCorrectionJustificationCs
                ? [
                    `      Opora kostní korekce: ${p.bonyCorrectionEvidenceLabelCs}`,
                    `      Zdůvodnění kostní korekce: ${p.bonyCorrectionJustificationCs}`,
                  ]
                : [];
            if (!p.surgicalPlan) return [header, ...bonyLines];
            const planLines = [
              header,
              ...bonyLines,
              `      Cíl: ${p.surgicalPlan.anatomicalTargetCs}`,
              `      Princip: ${p.surgicalPlan.executionPrincipleCs}`,
              ...(p.surgicalPlan.mpflBiomechanicsCs
                ? [`      MPFL biomechanika: ${p.surgicalPlan.mpflBiomechanicsCs}`]
                : []),
              ...(p.surgicalPlan.ttoDirectionAndGoalCs
                ? [`      TTO směr & cíl: ${p.surgicalPlan.ttoDirectionAndGoalCs}`]
                : []),
              `      Superiorita technik: ${p.surgicalPlan.techniqueSuperiorityNoteCs}`,
              `      Omezení plánování: ${p.surgicalPlan.planningLimitsNoteCs}`,
            ];
            return planLines;
          }),
          `  Poznámka k operačnímu plánu: ${decision.combinedDeformityAssessment.surgeonDecisionDisclaimerCs}`,
        ]
      : decision.strategy === 'urgent_acute_evaluation'
      ? ['Elektivní operační výkony pozastaveny – vyžadováno akutní ortopedické vyšetření.']
      : ['Operační výkon v tuto chvíli není primárně indikován.']),
    ...(decision.contraindicatedProcedures.length > 0
      ? [
          'Kontraindikované / nevhodné postupy:',
          ...decision.contraindicatedProcedures.map(
            (p) => `  - [NEVHODNÉ] ${p.shortNameCs}: ${p.rationaleCs}`
          ),
        ]
      : []),
    'Posouzení jednotlivých operačních výkonů dle příčin (16 technik):',
    ...decision.procedureEvaluations
      .filter((pe) => pe.status !== 'not_supported')
      .map(
        (pe) =>
          `  - [${pe.statusLabelCs}] ${pe.shortNameCs} (klinická příčina: ${pe.clinicalCauseCs}; anatomická příčina: ${pe.anatomicalCauseCs}) – ${pe.rationaleCs}${
            pe.isBonyCorrection && pe.bonyCorrectionEvidenceLabelCs && pe.bonyCorrectionJustificationCs
              ? ` | ${pe.bonyCorrectionEvidenceLabelCs}: ${pe.bonyCorrectionJustificationCs}`
              : ''
          } | Role: ${pe.combinationRoleCs} | Přínos: ${pe.expectedBenefitMechanismCs} | Rizika: ${pe.mainRisksCs.join('; ')} | Alternativa: ${pe.alternativeCs}${
            pe.missingDataCs ? ` | Chybí doplnit: ${pe.missingDataCs}` : ''
          }`
      ),
    `  - Nepodpořené výkony v aktuální klinické situaci (${
      decision.procedureEvaluations.filter((pe) => pe.status === 'not_supported').length
    }): ${
      decision.procedureEvaluations
        .filter((pe) => pe.status === 'not_supported')
        .map((pe) => pe.shortNameCs)
        .join(', ') || 'žádné'
    }`,
  ];

  const planLines = [
    ...(decision.diagnosticWorkupGapsCs.length > 0
      ? [
          'Doporučené doplnění diagnostiky:',
          ...decision.diagnosticWorkupGapsCs.map((g) => `  - ${g}`),
        ]
      : []),
    `Rehabilitační / konzervativní postup: ${decision.conservativeProtocol.immobilizationCs}`,
    'Hlavní cíle rehabilitace:',
    ...decision.conservativeProtocol.mainGoalsCs.map((g) => `  - ${g}`),
    'Fáze rehabilitace a kritéria progrese:',
    ...decision.conservativeProtocol.phasesCs.map(
      (ph) => `  - ${ph.phase}: ${ph.exercisesCs} [Progrese: ${ph.progressionCriteriaCs}]`
    ),
    'Důvody přehodnocení léčby:',
    ...decision.conservativeProtocol.reassessmentReasonsCs.map((r) => `  - ${r}`),
    ...(!anonymized && aiExplanation?.trim()
      ? ['', 'Doplňující komentář pro lékaře (AI vysvětlení):', aiExplanation.trim()]
      : []),
  ];

  const evidenceLines = decision.referencedEvidenceIds
    .map((id) => EVIDENCE_DATABASE[id])
    .filter(Boolean)
    .map(
      (ev) =>
        `${ev.authors} (${ev.year}): ${ev.title}. ${ev.journal} [LoE ${ev.evidenceLevel}${
          ev.pmidOrDoi ? ` · ${ev.pmidOrDoi}` : ''
        }].`
    );

  const sections = [
    { headingCs: 'Anamnéza a charakter potíží', linesCs: anamnesisLines },
    { headingCs: 'Objektivní klinický nález', linesCs: clinicalLines },
    { headingCs: 'Zobrazovací parametry (RTG / MRI / CT)', linesCs: imagingLines },
    { headingCs: 'Klinický závěr a indikační rozvaha', linesCs: conclusionLines },
    { headingCs: 'Plán léčby, diagnostiky a rehabilitace', linesCs: planLines },
    ...(evidenceLines.length > 0
      ? [{ headingCs: 'Citovaná medicínská evidence', linesCs: evidenceLines }]
      : []),
  ];

  const structuredReport = buildStructuredClinicalReport(patientCase, decision, { anonymized });

  const plainTextCs = [
    anonymized
      ? `ANONYMIZOVANÝ AMBULANTNÍ ORTOPEDICKÝ NÁLEZ A PLÁN LÉČBY (PFTP)`
      : `AMBULANTNÍ ORTOPEDICKÝ NÁLEZ A PLÁN LÉČBY (PFTP)`,
    `Datum vyhodnocení: ${dateStr}`,
    ...(anonymized
      ? ['[ANONYMIZOVANÝ VÝSTUP: osobní identifikátory, datum a volná poznámka odstraněny]']
      : []),
    `============================================================`,
    ...sections.flatMap((s) => [`\n${s.headingCs.toUpperCase()}`, ...s.linesCs]),
    `\nUPOZORNĚNÍ: PFTP je odborně nevalidovaný podpůrný nástroj (automatické testy neprokazují klinickou validitu ani bezpečnost v praxi) a nenahrazuje individuální peroperační a klinický úsudek ošetřujícího operatéra.`,
  ].join('\n');

  return {
    generatedAtIso: now.toISOString(),
    anonymized,
    titleCs: structuredReport.titleCs,
    plainTextCs,
    sections,
    structuredReport,
  };
}
