import { validateImagingMeasurements } from '../data/measurementMethodologies';
import { computeAutoDejourV3 } from '../engine/dejourV3';
import {
  DejourV3Grade,
  PatientCase,
  RecommendationStrength,
  SelectedProcedure,
  TreatmentStrategy,
} from '../models/clinical';
import { PROCEDURE_CATALOG } from './procedureCatalog';
import { getBonyCorrectionEvidenceMeta } from './bonyCorrectionEvidence';
import { assessCombinedDeformities } from './combinedDeformityAssessor';
import { buildExpandableSurgicalPlan } from './surgicalPlanBuilder';

export interface ProcedureSelectionOutput {
  recommendedProcedures: SelectedProcedure[];
  contraindicatedProcedures: SelectedProcedure[];
}

function makeSelected(
  procedureId: string,
  strength: RecommendationStrength,
  rationaleCs: string,
  technicalNotesCs?: string,
  patientCase?: PatientCase
): SelectedProcedure {
  const item = PROCEDURE_CATALOG[procedureId];
  const bonyMeta = getBonyCorrectionEvidenceMeta(item.id, patientCase);
  return {
    procedureId: item.id,
    nameCs: item.nameCs,
    shortNameCs: item.shortNameCs,
    category: item.category,
    strength,
    rationaleCs,
    technicalNotesCs: technicalNotesCs ?? item.keyStepsCs[0] ?? '',
    evidenceIds: item.evidenceIds,
    surgicalPlan: patientCase ? buildExpandableSurgicalPlan(item.id, patientCase) : undefined,
    ...(bonyMeta ?? {}),
  };
}

export function selectSurgicalProcedures(
  patientCase: PatientCase,
  strategy: TreatmentStrategy
): ProcedureSelectionOutput {
  const combinedSignals = assessCombinedDeformities(patientCase, strategy).signals;
  const makeForCase = (
    procedureId: string,
    strength: RecommendationStrength,
    rationaleCs: string,
    technicalNotesCs?: string
  ) => makeSelected(procedureId, strength, rationaleCs, technicalNotesCs, patientCase);
  const { anamnesis, clinical, imaging } = patientCase;
  const recommended: SelectedProcedure[] = [];
  const contraindicated: SelectedProcedure[] = [];

  const isImmature = anamnesis.physealStatus === 'open';
  const isPhysisUnknown = anamnesis.physealStatus === 'unknown';
  const treatAsImmature = isImmature || (isPhysisUnknown && anamnesis.age <= 16);
  const validation = validateImagingMeasurements(imaging);
  const ttTg = validation.ttTgState === 'valid' ? imaging.ttTgMm : null;
  const ttTgModality = imaging.ttTgModality ?? null;
  const ttPcl = imaging.ttPclMm;
  const grooveMedialized = imaging.trochlearGrooveMedialization === 'present';
  const tfRotation = imaging.tibiofemoralRotationDeg ?? null;
  const highTfRotation = tfRotation !== null && tfRotation > 10;
  const cdi = validation.cdiState === 'valid' ? imaging.catonDeschampsIndex : null;
  const spe = validation.speState === 'valid' ? imaging.speRatio ?? null : null;
  const anteversion = imaging.femoralAnteversionDeg;
  const tibialTorsion = imaging.externalTibialTorsionDeg;
  const valgus = imaging.mechanicalValgusDeg;
  const mldfa = imaging.mldfaDeg ?? null;
  const mpta = imaging.mptaDeg ?? null;
  const bump = validation.bumpState === 'valid' ? imaging.trochlearBumpMm ?? null : null;
  const lti =
    validation.ltiState === 'valid' ? imaging.lateralTrochlearInclinationDeg ?? null : null;
  const sulcus = validation.saState === 'valid' ? imaging.sulcusAngleDeg ?? null : null;

  const hasFullThicknessChondral =
    imaging.cartilageStatus === 'focal_full_thickness' ||
    (imaging.chondralLesionStatus === 'present' &&
      (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4'));
  const hasAnyChondropathy =
    imaging.cartilageStatus === 'focal_partial' ||
    imaging.cartilageStatus === 'focal_full_thickness' ||
    imaging.chondralLesionStatus === 'present';
  const hasAdvancedPfOa =
    imaging.cartilageStatus === 'advanced_pf_oa' ||
    (imaging.pfOsteoarthritisStatus === 'present' &&
      (imaging.pfOaSeverity === 'iwano_3' ||
        imaging.pfOaSeverity === 'iwano_4' ||
        !imaging.pfOaSeverity));
  const hasMedialOnlyChondropathy =
    imaging.chondralLesionStatus === 'present' &&
    imaging.chondralLocation === 'patella_medial_odd';
  const hasTrochlearFullThicknessChondral =
    imaging.chondralLesionStatus === 'present' &&
    (imaging.chondralSeverity === 'icrs_3' || imaging.chondralSeverity === 'icrs_4') &&
    (imaging.chondralLocation === 'trochlea_central' ||
      imaging.chondralLocation === 'trochlea_lateral' ||
      imaging.chondralLocation === 'bipolar');
  const torsionClinPositiveOrMaltracking =
    (clinical.suspectedTorsionStatus ?? (clinical.suspectedTorsion ? 'positive' : 'negative')) ===
      'positive' ||
    clinical.jSign === 'marked' ||
    clinical.jSign === 'mild';

  const autoV3 = computeAutoDejourV3(imaging);
  const directV3: DejourV3Grade | null =
    imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none' ? imaging.dejourV3Direct : null;
  const effectiveV3: DejourV3Grade | null =
    directV3 ??
    (autoV3.computedGrade === 'grade_0' ||
    autoV3.computedGrade === 'grade_1' ||
    autoV3.computedGrade === 'grade_2' ||
    autoV3.computedGrade === 'grade_3'
      ? autoV3.computedGrade
      : null);

  const rehabFailed =
    anamnesis.rehabStatus === 'completed_ineffective' ||
    (anamnesis.rehabStatus === undefined && anamnesis.rehabCompleted);

  const valgusClinicallySuspected =
    clinical.clinicalValgusStatus !== undefined
      ? clinical.clinicalValgusStatus === 'positive'
      : clinical.suspectedValgus;

  const passiveTiltNotCorrectable =
    clinical.passiveTiltCorrectability !== undefined
      ? clinical.passiveTiltCorrectability === 'not_correctable'
      : clinical.lateralRetinaculumTightness;

  // Modality-aware TT-TG threshold (Dejour 2021, DOI: 10.1186/s40634-021-00430-2)
  // Require explicit CT or MRI selection before evaluating TT-TG thresholds.
  const ttTgPathologicThreshold = ttTgModality === 'mri' ? 15 : 20;
  const ttTgBorderlineThreshold = ttTgModality === 'mri' ? 13 : 17;
  const isTtTgPathologic =
    ttTgModality !== null && ttTg !== null && ttTg >= ttTgPathologicThreshold;

  const isPainWithoutInstability =
    (anamnesis.dislocationPattern === 'pain_without_instability' &&
      clinical.apprehensionTest !== 'positive') ||
    ((anamnesis.dislocationPattern === 'subjective_instability' ||
      anamnesis.dislocationPattern === 'recurrent_subluxation') &&
      anamnesis.dominantSymptom === 'anterior_pain' &&
      clinical.apprehensionTest === 'negative');

  if (!isPainWithoutInstability || clinical.hyperlaxityStatus === 'positive' || clinical.hyperlaxityBeighton) {
    contraindicated.push(
      makeForCase(
        'isolated_lateral_release',
        'contraindicated',
        'Izolovaný lateral release nezajišťuje stabilitu pately, neřeší insuficienci MPFL a nese riziko iatrogenní mediální instability.',
        'Při prokázané skutečné retinakulární kontraktuře (nekorigovatelný pasivní tilt) preferovat selektivní laterální prodloužení jako doplněk MPFL.'
      )
    );
  }

  const shouldSelectSurgicalPlan =
    strategy === 'surgical_urgent_osteochondral' ||
    strategy === 'surgical_indicated' ||
    strategy === 'surgical_consider_high_risk';

  if (strategy === 'urgent_acute_evaluation') {
    return {
      recommendedProcedures: recommended,
      contraindicatedProcedures: contraindicated,
    };
  }

  if (!shouldSelectSurgicalPlan) {
    if (
      isPainWithoutInstability &&
      rehabFailed &&
      hasFullThicknessChondral &&
      !hasAdvancedPfOa &&
      imaging.osteochondralFracture === 'none'
    ) {
      recommended.push(
        makeForCase(
          'cartilage_restoration',
          'conditional',
          'Fokální defekt chrupavky plné tloušťky (ICRS III–IV) při přední bolesti bez objektivní instability a po selhání RHB – zvážit samostatné biologické ošetření chrupavky bez rekonstrukce MPFL.',
          'Bez rekonstrukce MPFL, pokud není přítomna objektivní instabilita ani pozitivní apprehension test.'
        )
      );
    } else if (
      anamnesis.dislocationPattern === 'first_time' &&
      hasFullThicknessChondral &&
      !hasAdvancedPfOa &&
      imaging.osteochondralFracture === 'none' &&
      (imaging.chondralSizeCm2 === undefined ||
        imaging.chondralSizeCm2 === null ||
        imaging.chondralSizeCm2 >= 1.0)
    ) {
      recommended.push(
        makeForCase(
          'cartilage_restoration',
          'conditional',
          `První luxace s plnotloušťkovou / osteochondrální lézí v kontaktní zóně (${
            imaging.chondralSizeCm2 !== undefined && imaging.chondralSizeCm2 !== null
              ? `${imaging.chondralSizeCm2} cm² ≥ 1 cm²`
              : '≥ 1 cm²'
          }) – dle ESSKA 2024 Part 2 je indikováno reparační či biologické ošetření defektu (refixace / AMIC / MACI / OATS) místo prosté exstirpace (není-li akutní dislokovaný fragment, lze časně či odloženě).`,
          'Záchovný či biologický reparační výkon na chrupavce v kontaktní zóně dle ESSKA 2024 Part 2.'
        )
      );
    }

    if (
      isPainWithoutInstability &&
      rehabFailed &&
      hasAnyChondropathy &&
      !hasMedialOnlyChondropathy &&
      !hasAdvancedPfOa &&
      ttTgModality !== null &&
      ttTg !== null &&
      ttTg >= (ttTgModality === 'mri' ? 14 : 18) &&
      (cdi === null || cdi >= 0.8) &&
      !treatAsImmature
    ) {
      recommended.push(
        makeForCase(
          'tto_fulkerson',
          'conditional',
          'Zvážit odlehčující anteromedializaci dle Fulkersona pouze po vyčerpání cílené RHB (≥ 6 měsíců) pro korelující laterální/distální chondropatii.',
          'Bez rekonstrukce MPFL, pokud není přítomna klinická instabilita ani pozitivní apprehension test.'
        )
      );
    }

    return {
      recommendedProcedures: recommended,
      contraindicatedProcedures: contraindicated,
    };
  }

  // 1. Acute osteochondral fracture handling (ESSKA 2024 Part 2: repair ≥ 1 cm² / displaced fragment)
  if (imaging.osteochondralFracture === 'displaced_fragment') {
    const ocfDetailParts: string[] = [];
    if (imaging.ocfSizeMm !== undefined && imaging.ocfSizeMm !== null) {
      ocfDetailParts.push(`velikost ${imaging.ocfSizeMm} mm`);
    }
    if (imaging.ocfLocation) {
      const locMap: Record<string, string> = {
        patella_medial: 'mediální faceta pately',
        patella_central: 'centrální patela',
        lateral_femoral_condyle: 'laterální kondyl femuru',
        trochlea: 'trochlea',
        loose_body: 'volné kloubní těleso',
      };
      ocfDetailParts.push(locMap[imaging.ocfLocation] ?? imaging.ocfLocation);
    }
    if (imaging.ocfCharacter === 'pure_chondral') {
      ocfDetailParts.push('čistě chondrální fragment');
    } else if (imaging.ocfCharacter === 'osteochondral_bone_cap') {
      ocfDetailParts.push('osteochondrální s kostní lamelou');
    }

    recommended.push(
      makeForCase(
        'ocf_fixation',
        'primary',
        `Dislokovaný fragment${
          ocfDetailParts.length > 0 ? ` (${ocfDetailParts.join(', ')})` : ''
        } – dle ESSKA 2024 je indikována anatomická refixace či biologická obnova (zejména ≥ 10 mm / ≥ 1 cm² v zátěžové zóně) před prostou exstirpací.`,
        imaging.ocfCharacter === 'pure_chondral'
          ? 'U čistě chondrálního fragmentu zvážit suturou/biologickou fixaci nebo AMIC/MACI, není-li možná stabilní osteosyntéza.'
          : 'Anatomická repozice a fixace vstřebatelnými piny či mini-šrouby; není-li refixace možná, biologická obnova defektu.'
      )
    );
  } else if (hasFullThicknessChondral && !hasAdvancedPfOa && imaging.osteochondralFracture === 'none') {
    const chondralSize = imaging.chondralSizeCm2 ?? null;
    const isSmallChondral = chondralSize !== null && chondralSize < 1.0;
    const chondralDetailParts: string[] = [];
    if (chondralSize !== null) chondralDetailParts.push(`plocha ${chondralSize} cm²`);
    if (imaging.chondralSeverity) {
      chondralDetailParts.push(
        imaging.chondralSeverity === 'icrs_4'
          ? 'ICRS IV'
          : imaging.chondralSeverity === 'icrs_3'
          ? 'ICRS III'
          : 'ICRS I–II'
      );
    }
    if (imaging.chondralLocation) {
      const chLocMap: Record<string, string> = {
        patella_medial_odd: 'mediální/odd faceta pately',
        patella_lateral: 'laterální faceta pately',
        patella_central: 'centrální hřeben pately',
        trochlea_lateral: 'laterální trochlea',
        trochlea_central: 'centrální trochlea',
        bipolar: 'bipolární léze',
      };
      chondralDetailParts.push(chLocMap[imaging.chondralLocation] ?? imaging.chondralLocation);
    }
    recommended.push(
      makeForCase(
        'cartilage_restoration',
        isSmallChondral ? 'conditional' : 'adjunctive',
        `Fokální defekt chrupavky plné tloušťky${
          chondralDetailParts.length > 0 ? ` (${chondralDetailParts.join(', ')})` : ' (ICRS III–IV)'
        }${
          isSmallChondral
            ? ' < 1 cm² – zvážit debridement či mikrofraktury/AMIC dle symptomů.'
            : ' – v kontaktní zóně vyžaduje současné biologické ošetření (AMIC / MACI / OATS) při stabilizaci pately.'
        }`,
        'Ošetření chrupavky provést současně se stabilizací dráhy pately.'
      )
    );
  }

  // 2. Proximal soft-tissue stabilization (MPFL reconstruction preferred over repair per ESSKA 2024 Part 2)
  if (!isPainWithoutInstability) {
    const rev = patientCase.revisionDiagnostics;
    const hasPriorSurgery =
      Boolean(anamnesis.previousStabilizationSurgery) &&
      anamnesis.previousStabilizationSurgery !== 'none';
    const revisionNotes: string[] = [];
    if (hasPriorSurgery && rev) {
      if (rev.femoralTunnelPosition === 'malpositioned_anterior_proximal') {
        revisionNotes.push(
          'korekce chybného předního/proximálního femorálního tunelu do Schöttleho bodu'
        );
      } else if (rev.femoralTunnelPosition === 'widened_osteolysis') {
        revisionNotes.push(
          'při rozšířeném tunelu / osteolýze zvážit dvoudobou revizi se spongioplastikou'
        );
      }
      if (rev.missedBonyDrivers === 'unaddressed_dysplasia_alta_tttg') {
        revisionNotes.push('současně korigovat přehlédnutý kostní driver (dysplazie/alta/TT–TG)');
      } else if (rev.missedBonyDrivers === 'unaddressed_torsion_valgus') {
        revisionNotes.push('současně korigovat přehlédnutou torzní/osovou vadu');
      }
      if (rev.priorHardwareConflict === 'hardware_in_situ_conflict') {
        revisionNotes.push('extrakce či obejití kolidujícího fixačního materiálu');
      }
    }

    if (treatAsImmature) {
      recommended.push(
        makeForCase(
          'mpfl_physeal_sparing',
          hasAdvancedPfOa || strategy === 'surgical_consider_high_risk' ? 'conditional' : 'primary',
          hasAdvancedPfOa
            ? 'Pokročilá PF artróza omezuje vhodnost mediální stabilizace – zvážit jen individuálně.'
            : isPhysisUnknown
            ? 'Stav růstových plotének je u mladého pacienta neznámý – do RTG/MRI potvrzení uzávěru zvolit fyze šetřící rekonstrukci MPFL.'
            : 'Otevřené růstové ploténky vyžadují fyze šetřící rekonstrukci MPFL (femorální fixace striktně epifyzárně distálně od fýzy pod skiaskopií).',
          revisionNotes.length > 0
            ? `Revizní plán: ${revisionNotes.join('; ')}. Kontraindikace trans-fyzárního tunelu.`
            : 'Kontraindikace standardního trans-fyzárního tunelu; výběr štěpu (hamstringy/quadriceps/allograft) má srovnatelnou stabilitu.'
        )
      );
    } else {
      const mpflReviewFactors: string[] = [];
      if (
        imaging.trochlearDysplasia === 'dejour_B' ||
        imaging.trochlearDysplasia === 'dejour_D' ||
        effectiveV3 === 'grade_3' ||
        (bump !== null && bump >= 5)
      ) {
        mpflReviewFactors.push(
          imaging.trochlearDysplasia === 'dejour_B' || imaging.trochlearDysplasia === 'dejour_D'
            ? 'Dejour B/D s bumpem (OR 3,28)'
            : 'těžká dysplazie / bump ≥ 5 mm (OR 3,28)'
        );
      }
      if (cdi !== null && cdi > 1.3) {
        mpflReviewFactors.push(`CDI ${cdi.toFixed(2)} > 1,3 (OR 2,72)`);
      }
      if (clinical.jSign === 'mild' || clinical.jSign === 'marked') {
        mpflReviewFactors.push('pozitivní preoperační J-sign (OR 3,04)');
      }

      const hasMajorAxialOrTorsional =
        (anteversion !== null && anteversion >= 30) ||
        (tibialTorsion !== null && tibialTorsion >= 40) ||
        (valgus !== null && valgus > 5);
      const hasTrueTtTg =
        isTtTgPathologic && !((ttPcl !== null && ttPcl < 21) || grooveMedialized || highTfRotation);

      recommended.push(
        makeForCase(
          'mpfl_reconstruction',
          hasAdvancedPfOa || strategy === 'surgical_consider_high_risk' ? 'conditional' : 'primary',
          hasAdvancedPfOa
            ? 'Pokročilá PF artróza (Iwano III–IV) zvyšuje riziko přetížení kloubu po rekonstrukci MPFL – indikaci zvážit pouze při dominující mechanické luxaci.'
            : hasPriorSurgery
            ? `Revizní anatomická rekonstrukce MPFL${
                rev?.graftStatus === 'ruptured_absent'
                  ? ' (ruptura původního štěpu)'
                  : rev?.graftStatus === 'elongated_insufficient'
                  ? ' (elongace původního štěpu)'
                  : ''
              } s řešením příčiny selhání předchozí stabilizace.`
            : strategy === 'surgical_urgent_osteochondral'
            ? 'Současná anatomická rekonstrukce MPFL (preferovaná před prostou suturou dle ESSKA 2024) snižuje riziko recidivy luxace.'
            : mpflReviewFactors.length > 0 || hasMajorAxialOrTorsional
            ? `Rekonstrukce MPFL s důkladným posouzením potřeby kombinované korekce (${[
                ...mpflReviewFactors,
                hasMajorAxialOrTorsional ? 'významná osová/torzní deformita' : null,
              ]
                .filter(Boolean)
                .join(
                  '; '
                )}) – tyto nálezy vedou k pečlivé rozvaze kombinace (Dandu 2025, PMID 33954219), nikoliv k automatické indikaci kostního výkonu.`
            : hasTrueTtTg
            ? `Anatomická rekonstrukce MPFL (samotné zvýšené TT–TG ${ttTg} mm v přehledu PMC10722933 ani Dandu 2025 neprokázalo rozdíl v reluxacích oproti MPFLR+TTO; bez výrazného klinického maltrackingu může stačit izolovaná MPFL rekonstrukce).`
            : 'Izolovaná anatomická rekonstrukce MPFL u objektivní instability bez závažných nekorigovaných kostních abnormalit (rekonstrukce > sutura dle ESSKA 2024).',
          revisionNotes.length > 0
            ? `Revizní technické kroky: ${revisionNotes.join('; ')}. Fixace v Schöttleho bodě v 30° flexi.`
            : 'Fixace v Schöttleho bodě pod skiaskopií, dotažení v 30° flexi bez přepětí.'
        )
      );
    }
  }

  // Při urgentním dislokovaném OCF je elektivní kostní „menu à la carte“ přerušeno (řeší se akutně OCF + MPFL)
  if (strategy === 'surgical_urgent_osteochondral') {
    return {
      recommendedProcedures: recommended,
      contraindicatedProcedures: contraindicated,
    };
  }

  // 3. Skeletally immature (or unverified young) bony contraindications & pediatric alternatives
  if (treatAsImmature) {
    if (isTtTgPathologic) {
      contraindicated.push(
        makeForCase(
          'tto_elmslie_trillat',
          'contraindicated',
          isPhysisUnknown
            ? 'Kostní osteotomie TT je blokována, dokud RTG/MRI nepotvrdí uzávěr růstových plotének.'
            : 'Kostní osteotomie tuberositas tibiae je u otevřených růstových plotének kontraindikována pro riziko předčasné epifyzeodézy apofýzy TT a genu recurvatum.',
          'Vyčkat do uzávěru fýz, nebo při extrémní či habituální luxaci zvážit měkkotkáňovou modifikaci.'
        )
      );
      if (
        anamnesis.dislocationPattern === 'habitual_or_fixed' ||
        anamnesis.dislocationPattern === 'recurrent'
      ) {
        recommended.push(
          makeForCase(
            'grammont_roux_goldthwait',
            'conditional',
            `Při otevřených/neověřených fýzách a patologickém TT-TG (${ttTg} mm na ${ttTgModality!.toUpperCase()}) lze u těžké či habituální instability zvážit měkkotkáňovou distální realignaci šetřící apofýzu.`,
            'Technika dle Grammonta nebo Roux-Goldthwait bez porušení růstové ploténky.'
          )
        );
      }
    }

    if (cdi !== null && cdi >= 1.3) {
      contraindicated.push(
        makeForCase(
          'tto_distalization',
          'contraindicated',
          'Otevřené nebo neověřené mladistvé fýzy kontraindikují kostní distalizaci tuberositas tibiae.',
          'Do uzávěru fýz preferovat fyze šetřící MPFL.'
        )
      );
    }

    if (isTtTgPathologic && cdi !== null && cdi >= 1.3) {
      contraindicated.push(
        makeForCase(
          'tto_combined_medial_distal',
          'contraindicated',
          'Otevřené nebo neověřené mladistvé fýzy kontraindikují kombinovanou kostní osteotomii TT.',
          'Do uzávěru fýz preferovat fyze šetřící rekonstrukci MPFL.'
        )
      );
    }

    if (isTtTgPathologic && hasAnyChondropathy) {
      contraindicated.push(
        makeForCase(
          'tto_fulkerson',
          'contraindicated',
          'Otevřené nebo neověřené mladistvé fýzy kontraindikují Fulkersonovu AMZ osteotomii TT.',
          'Do uzávěru fýz preferovat fyze šetřící MPFL.'
        )
      );
    }

    if (
      imaging.trochlearDysplasia === 'dejour_B' ||
      imaging.trochlearDysplasia === 'dejour_C' ||
      imaging.trochlearDysplasia === 'dejour_D' ||
      effectiveV3 === 'grade_2' ||
      effectiveV3 === 'grade_3' ||
      (bump !== null && bump >= 5)
    ) {
      contraindicated.push(
        makeForCase(
          'trochleoplasty_bereiter_dejour',
          'contraindicated',
          isPhysisUnknown
            ? 'Prohlubující trochleoplastika je blokována do ověření uzávěru distální femorální fýzy.'
            : 'Prohlubující trochleoplastika je u otevřených růstových plotének kontraindikována pro riziko poranění distální femorální fýzy a chrupavky.',
          'Do uzávěru fýz preferovat fyze šetřící MPFL rekonstrukci a případnou korekci osy.'
        )
      );
    }

    if (tibialTorsion !== null && tibialTorsion > 35) {
      contraindicated.push(
        makeForCase(
          'derotation_tibial',
          'contraindicated',
          'Otevřené růstové ploténky kontraindikují derotační osteotomii proximální tibie před uzávěrem fýz.',
          'Vyčkat do uzávěru růstových plotének.'
        )
      );
    }

    if ((valgus !== null && valgus > 5) || valgusClinicallySuspected) {
      if (valgus !== null && valgus > 5) {
        contraindicated.push(
          makeForCase(
            'varus_dfo',
            'contraindicated',
            'U otevřených růstových plotének je dospělá varizační osteotomie distálního femuru kontraindikována – metodou volby je řízený růst.',
            'Dočasná mediální hemiepifyzeodéza (tension-band plate).'
          )
        );
      }
      const tibialValgusDominant =
        mpta !== null && mpta > 90 && (mldfa === null || mldfa >= 85);
      const femoralValgusDetail =
        mldfa !== null && mldfa < 85 ? ` (mLDFA ${mldfa}° < 85°)` : '';
      recommended.push(
        makeForCase(
          'guided_growth_valgus',
          valgus !== null && valgus > 5 ? 'adjunctive' : 'conditional',
          valgus !== null && valgus > 5
            ? tibialValgusDominant
              ? `Valgozita HKA ${valgus}° s tibiální dominancí (MPTA ${mpta}° > 90°) při otevřených fýzách – zvážit mediální hemiepifyzeodézu proximální tibie místo distálního femuru.`
              : `Naměřená valgozita (${valgus}°${femoralValgusDetail}) při otevřených fýzách je vhodná ke korekci pomocí dočasné mediální hemiepifyzeodézy (řízený růst).`
            : 'Klinické podezření na valgozitu při otevřených fýzách – při potvrzení valgozity > 5° na dlouhé ose DK indikovat mediální hemiepifyzeodézu dle lokalizace mLDFA / MPTA.',
          tibialValgusDominant
            ? 'Extraperiostální dlaha na mediální proximální fýzu tibie.'
            : 'Extraperiostální dlaha na mediální distální fýzu femuru.'
        )
      );
    }
  } else {
    // 4. Skeletally mature ("menu à la carte")

    // 4A. Tibial Tubercle Osteotomy – Medialization / Anteromedialization
    const ttTgEtiologyAssessed =
      ttPcl !== null ||
      (Boolean(imaging.trochlearGrooveMedialization) &&
        imaging.trochlearGrooveMedialization !== 'not_assessed') ||
      tfRotation !== null;
    const ttPclNormalDespiteHighTtTg =
      isTtTgPathologic && ttPcl !== null && ttPcl < 21;
    const isFalseOrMixedTtTgElevation =
      ttPclNormalDespiteHighTtTg || grooveMedialized || highTfRotation;
    const isTtTgUnverifiedCause =
      isTtTgPathologic && !isFalseOrMixedTtTgElevation && !ttTgEtiologyAssessed;
    const missingChondralLocation =
      imaging.chondralLesionStatus === 'present' && !imaging.chondralLocation;

    if (isTtTgPathologic && ttTgModality !== null) {
      const modalityDetail =
        ttTgModality === 'mri'
          ? `MRI TT-TG (${ttTg} mm ≥ 15 mm, nad prahem > 13–14 mm dle Dejoura 2021)`
          : `CT TT-TG (${ttTg} mm ≥ 20 mm)`;

      if (hasAdvancedPfOa || hasMedialOnlyChondropathy) {
        if (hasAnyChondropathy) {
          contraindicated.push(
            makeForCase(
              'tto_fulkerson',
              'contraindicated',
              hasMedialOnlyChondropathy
                ? 'Mediální patelární chondropatie kontraindikuje anteromedializaci (zvyšuje zátěž mediální facety).'
                : 'Pokročilá PF artróza kontraindikuje anteromedializační osteotomii TT.',
              'Zvážit izolované řešení dle celkového stavu kloubu.'
            )
          );
        } else {
          contraindicated.push(
            makeForCase(
              'tto_elmslie_trillat',
              'contraindicated',
              hasMedialOnlyChondropathy
                ? 'Mediální patelární chondropatie kontraindikuje medializaci TT.'
                : 'Pokročilá PF artróza kontraindikuje medializační osteotomii TT.',
              'Zvážit individuální stabilizaci bez přetížení mediálního kompartmentu.'
            )
          );
        }
      } else if (isFalseOrMixedTtTgElevation) {
        const confoundingCauses: string[] = [];
        if (ttPclNormalDespiteHighTtTg) {
          confoundingCauses.push(`TT-PCL v normě (${ttPcl} mm < 21 mm)`);
        }
        if (grooveMedialized) {
          confoundingCauses.push('medializovaný trochleární žlábek');
        }
        if (highTfRotation) {
          confoundingCauses.push(`zvýšená zevní tibiofemorální rotace (${tfRotation}° > 10°)`);
        }
        recommended.push(
          makeForCase(
            hasAnyChondropathy ? 'tto_fulkerson' : 'tto_elmslie_trillat',
            'conditional',
            `${modalityDetail}, avšak zjištěna jiná příčina zvýšení (${confoundingCauses.join(
              ', '
            )}). Slepá kostní medializace TT není primárně vhodná – před indikací TTO korigovat či vyloučit rotaci a dysplazii trochley.`,
            'Před definitivním rozhodnutím o TTO vyhodnotit CT torzní profil a podíl dysplazie trochley.'
          )
        );
      } else if (isTtTgUnverifiedCause) {
        recommended.push(
          makeForCase(
            hasAnyChondropathy ? 'tto_fulkerson' : 'tto_elmslie_trillat',
            'conditional',
            `${modalityDetail} bez ověření anatomické příčiny (TT–PCL, medializace žlábku, tibiofemorální rotace) nesmí automaticky znamenat osteotomii TT – doplnit diferenciaci pravé lateralizace TT před definitivní indikací.`,
            'Doplnit TT–PCL (< 21 vs ≥ 21 mm), posouzení medializace žlábku a TF rotace.'
          )
        );
      } else {
        const overlappingDrivers: string[] = [];
        if (combinedSignals.shouldDeferMedialTtoToDddfo) {
          overlappingDrivers.push('derotace femuru měnící TT–TG');
        }
        if (combinedSignals.shouldDeferMedialTtoToTrochleoplasty) {
          overlappingDrivers.push('trochleoplastika měnící polohu žlábku');
        }
        if (combinedSignals.shouldDeferMedialTtoToValgus) {
          overlappingDrivers.push('osová korekce valgu snižující Q-úhel');
        }
        const hasOverlappingDeferral = overlappingDrivers.length > 0;
        const hasPriorStabilization =
          Boolean(anamnesis.previousStabilizationSurgery) &&
          anamnesis.previousStabilizationSurgery !== 'none';
        const hasClinicalMaltrackingCorrelate =
          clinical.jSign === 'marked' || hasPriorStabilization;

        if (hasAnyChondropathy) {
          recommended.push(
            makeForCase(
              'tto_fulkerson',
              isPhysisUnknown ||
                hasOverlappingDeferral ||
                missingChondralLocation ||
                imaging.chondralLocation === 'patella_central' ||
                imaging.chondralLocation === 'trochlea_central' ||
                imaging.chondralLocation === 'bipolar' ||
                (cdi !== null && cdi < 0.8)
                ? 'conditional'
                : 'adjunctive',
              missingChondralLocation
                ? `${modalityDetail} s chondropatií – před indikací Fulkersonovy AMZ nutno upřesnit lokalizaci léze na MRI (vyloučit mediální či centrální postižení) a ověřit kontaktní poměry.`
                : hasOverlappingDeferral
                ? `${modalityDetail} s chondropatií při překrývajícím se výkonu (${overlappingDrivers.join(
                    ', '
                  )}): nesčítat výkony mechanicky – Fulkersonovu AMZ zvážit podmíněně s ohledem na změnu polohy žlábku a rozložení PF zatížení (riziko nadbytečné mediální korekce).`
                : `${modalityDetail} v kombinaci s chondropatií PF kloubu – anteromedializace dle Fulkersona koriguje osu a odlehčuje laterální/distální facetu (s ohledem na lokalizaci léze a kontaktní poměry).`,
              'Šikmý řez 30–45° umožňující mediální i ventrální posun (vyhnout se přetížení mediální či centrální zóny).'
            )
          );
        } else {
          recommended.push(
            makeForCase(
              'tto_elmslie_trillat',
              isPhysisUnknown || hasOverlappingDeferral || !hasClinicalMaltrackingCorrelate
                ? 'conditional'
                : 'adjunctive',
              isPhysisUnknown
                ? `${modalityDetail} – při neznámém stavu fýz podmíněně zvážit až po RTG/MRI potvrzení uzávěru růstových plotének.`
                : hasOverlappingDeferral
                ? `${modalityDetail} při souběžném překrývajícím se výkonu (${overlappingDrivers.join(
                    ', '
                  )}): nesčítat výkony mechanicky – medializaci TT ponechat pouze podmíněně až po zohlednění korekce primárního driveru pro riziko nadbytečné korekce.`
                : !hasClinicalMaltrackingCorrelate
                ? `${modalityDetail} samotné neprokazuje potřebu medializace (přehled PMC10722933 nezjistil rozdíl reluxací mezi izolovanou MPFLR a MPFLR+TTO ani nad 20 mm, s vědomím retrospektivního zkreslení a malých podskupin). Bez pozitivního J-signu či selhání předchozí MPFL zvážit pouze podmíněně oproti izolované MPFLR.`
                : `${modalityDetail} s klinicky korelujícím maltrackingem (J-sign / revize) při potvrzené lateralizaci TT – zvážit medializaci TT s MPFL při vědomí retrospektivních limitací PMC10722933.`,
              ttTgModality === 'mri'
                ? 'Klinický cíl: snížení laterálního vektoru extenzorového aparátu pro prevenci recidiv a zlepšení funkce bez mediálního přetížení (komparativní nerandomizované přehledy / konsenzus).'
                : 'Klinický cíl: snížení laterálního vektoru extenzorového aparátu pro prevenci recidiv a zlepšení funkce bez mediálního přetížení či pakloubu (PMC10722933 bez RCT superiority).'
            )
          );
        }
      }
    } else if (
      ttTgModality !== null &&
      ttTg !== null &&
      ttTg >= ttTgBorderlineThreshold &&
      clinical.jSign === 'marked'
    ) {
      recommended.push(
        makeForCase(
          'tto_elmslie_trillat',
          'conditional',
          `Hraniční ${ttTgModality.toUpperCase()} TT-TG (${ttTg} mm) s výrazným J-signem – v rámci kombinované korekce lze individuálně zvážit mírnou medializaci TT (zejména při selhání předchozího MPFL).`,
          'U primárních výkonů s TT-TG pod patologickým prahem často postačuje MPFL s případnou korekcí trochley či rotace.'
        )
      );
    }

    // 4B. Patella Alta – TT Distalization (CDI > 1.2 vs > 1.3 + targeted SPE)
    const hasPriorSurgForDist =
      Boolean(anamnesis.previousStabilizationSurgery) &&
      anamnesis.previousStabilizationSurgery !== 'none';
    const strongDistalizationCorrelate =
      clinical.jSign === 'marked' ||
      (spe !== null && spe < 0.45 && (clinical.jSign === 'mild' || hasPriorSurgForDist)) ||
      (hasPriorSurgForDist && !(spe !== null && spe >= 0.45));

    if (hasAdvancedPfOa && ((cdi !== null && cdi > 1.2) || (spe !== null && spe < 0.45))) {
      contraindicated.push(
        makeForCase(
          'tto_distalization',
          'contraindicated',
          'Pokročilá patelofemorální artróza kontraindikuje distalizaci TT pro riziko nárůstu kontaktních tlaků a zhoršení bolesti.',
          'Vyhnout se zvyšování kloubního tlaku distalizací.'
        )
      );
    } else if (cdi !== null && cdi >= 1.3) {
      recommended.push(
        makeForCase(
          'tto_distalization',
          isPhysisUnknown || (spe !== null && spe >= 0.45) || !strongDistalizationCorrelate
            ? 'conditional'
            : 'adjunctive',
          !strongDistalizationCorrelate
            ? `Prognostický práh patella alta (CDI ${cdi.toFixed(2)} ≥ 1,30, Dandu 2025 OR 2,72)${
                spe !== null ? ` · SPE ${spe.toFixed(2)}` : ''
              } sám o sobě automaticky neindikuje distalizaci TT – bez výrazného J-signu (či funkční poruchy engagementu při SPE < 0,45) zvážit pouze podmíněně oproti izolované MPFL.`
            : `Prognostický práh patella alta (CDI ${cdi.toFixed(2)} ≥ 1,30, Dandu 2025)${
                spe !== null ? ` · SPE ${spe.toFixed(2)}` : ''
              } s klinickým korelátem (výrazný J-sign / revize) – zvážit distalizaci TT k MPFL; Pintore et al. (2026) podporuje SPE pro hodnocení efektu distalizace.`,
          spe !== null && spe >= 0.45
            ? 'Zachovaný SPE ≥ 0,45 – ani CDI > 1,30 neindikuje distalizaci automaticky; postupovat obezřetně pro prevenci iatrogenní patella baja.'
            : 'Klinický cíl: obnova včasného engagementu (hodnotitelného pomocí SPE dle Pintore 2026) a snížení recidiv bez iatrogenní patella baja či pakloubu.'
        )
      );
    } else if (
      cdi !== null &&
      cdi > 1.2 &&
      cdi < 1.3 &&
      (clinical.jSign === 'marked' || (spe !== null && spe < 0.45 && clinical.jSign !== 'absent'))
    ) {
      recommended.push(
        makeForCase(
          'tto_distalization',
          'conditional',
          `Diagnostická patella alta (CDI ${cdi.toFixed(2)} > 1,20) s ${
            spe !== null && spe < 0.45
              ? `sníženým SPE (${spe.toFixed(2)} < 0,45)`
              : 'výrazným J-signem'
          } – ani diagnostický práh > 1,20 ani SPE (Pintore 2026) samy o sobě neindikují distalizaci; zvážit podmíněně jako doplněk MPFL.`,
          'SPE slouží k funkčnímu zhodnocení efektu distalizace (Pintore 2026), nikoli jako samostatná indikace.'
        )
      );
    } else if (cdi !== null && cdi <= 1.2 && spe !== null && spe < 0.45 && clinical.jSign === 'marked') {
      recommended.push(
        makeForCase(
          'tto_distalization',
          'conditional',
          `Normální CDI (${cdi.toFixed(2)} ≤ 1,20) nevylučuje abnormální SPE (${spe.toFixed(
            2
          )} < 0,45); Pintore et al. (2026) podporuje SPE pro hodnocení výsledku distalizace, avšak samotné abnormální SPE bez patella alta a výrazného J-signu distalizaci neindikuje.`,
          'Ověřit délku trochley na sagitální MRI a vyloučit iatrogenní patella baja (CDI < 0,80).'
        )
      );
    }

    // 4C. Trochlear Dysplasia & Dejour 3.0 – Trochleoplasty (Dejour 2025 v3.0 + Dandu 2025 + Aljadaan 2025)
    const hasHighBumpMri = bump !== null && bump >= 5;
    const hasSevereMriMetrics =
      hasHighBumpMri ||
      effectiveV3 === 'grade_3' ||
      effectiveV3 === 'grade_2' ||
      (sulcus !== null && sulcus >= 157 && lti !== null && lti < 14);

    const isHighGradeSpurDysplasia =
      imaging.trochlearDysplasia === 'dejour_B' ||
      imaging.trochlearDysplasia === 'dejour_D' ||
      effectiveV3 === 'grade_3' ||
      hasHighBumpMri;
    const isModerateDysplasia =
      imaging.trochlearDysplasia === 'dejour_C' ||
      (effectiveV3 === 'grade_2' && !isHighGradeSpurDysplasia);
    const isMildDysplasiaOnly =
      (imaging.trochlearDysplasia === 'dejour_A' || effectiveV3 === 'grade_1') &&
      !isHighGradeSpurDysplasia &&
      !isModerateDysplasia;

    if (
      (hasAdvancedPfOa || hasTrochlearFullThicknessChondral) &&
      (isHighGradeSpurDysplasia || isModerateDysplasia || hasSevereMriMetrics)
    ) {
      contraindicated.push(
        makeForCase(
          'trochleoplasty_bereiter_dejour',
          'contraindicated',
          hasTrochlearFullThicknessChondral
            ? 'Fokální defekt chrupavky trochley plné tloušťky (ICRS III–IV) kontraindikuje prohlubující trochleoplastiku pro riziko nekrózy laloku.'
            : 'Významná patelofemorální artróza je kontraindikací prohlubující trochleoplastiky (riziko chondrolýzy a progrese bolesti).',
          'Zvážit symptomatický postup, biologické ošetření chrupavky nebo artroplastiku PF skloubení.'
        )
      );
    } else if (isHighGradeSpurDysplasia) {
      const strongTrochleaIndication =
        (clinical.jSign === 'marked' ||
          anamnesis.dislocationPattern === 'habitual_or_fixed' ||
          (Boolean(anamnesis.previousStabilizationSurgery) &&
            anamnesis.previousStabilizationSurgery !== 'none')) &&
        !(bump !== null && bump < 5);

      const reasonParts: string[] = [];
      if (imaging.trochlearDysplasia === 'dejour_B') reasonParts.push('Dejour B');
      if (imaging.trochlearDysplasia === 'dejour_D') reasonParts.push('Dejour D');
      if (effectiveV3 === 'grade_3') reasonParts.push('Dejour 3.0 typ 3');
      if (hasHighBumpMri) reasonParts.push(`centrální bump ${bump} mm ≥ 5 mm`);

      recommended.push(
        makeForCase(
          'trochleoplasty_bereiter_dejour',
          strongTrochleaIndication && !isPhysisUnknown ? 'adjunctive' : 'conditional',
          strongTrochleaIndication && !isPhysisUnknown
            ? `Těžká trochleární dysplazie (${reasonParts.join(', ')}) s výrazným J-signem a zachovalou chrupavkou – v observačních kohortách predikuje bump selhání izolovaného MPFL (Dandu 2025) a J-sign (PMID 33954219). Dejour 3.0 byla validována diagnosticky, nikoli jako přímý prediktor přínosu operace; trochleoplastika se dle komparativních nerandomizovaných studií (Aljadaan 2025) provádí vždy s MPFL.`
            : `Těžká dysplazie (${reasonParts.join(', ')}) sama o sobě bez výrazného J-signu (či při bumpu < 5 mm nebo neověřených fýzách) neznamená indikaci trochleoplastiky (Dejour 3.0 byla validována především diagnosticky, nikoli jako prediktor přínosu trochleoplastiky) – zvážit podmíněně oproti MPFL.`,
          'Technika dle Bereitera nebo Dejoura s okamžitou pooperační CPM mobilizací (vždy s MPFL).'
        )
      );
    } else if (isModerateDysplasia) {
      const modLabel =
        imaging.trochlearDysplasia === 'dejour_C'
          ? 'Dejour typ C (asymetrické facety bez výrazného centrálního bumpu)'
          : 'Dejour 3.0 typ 2 (konvexní/neměřitelná geometrie bez bumpu ≥ 5 mm)';
      recommended.push(
        makeForCase(
          'trochleoplasty_bereiter_dejour',
          'conditional',
          `Dysplazie ${modLabel} – zvážit trochleoplastiku při výrazném J-signu, výrazném oploštění laterální facety (LTI pod prahem 14° dle Dejour 3.0) nebo selhání předchozí MPFL rekonstrukce.`,
          'Často postačuje MPFL rekonstrukce + korekce distálního či torzního alignmentu.'
        )
      );
    } else if (isMildDysplasiaOnly) {
      contraindicated.push(
        makeForCase(
          'trochleoplasty_bereiter_dejour',
          'contraindicated',
          'U lehké trochleární dysplazie (Dejour typ A nebo Dejour 3.0 typ 1 bez bumpu ≥ 5 mm) není trochleoplastika indikována.',
          'Stabilita se řeší pomocí MPFL rekonstrukce a korekce případné patella alta či TT-TG.'
        )
      );
    }

    // 4D. Rotational & Coronal Osteotomies (Klasan 2024, Dickschas 2017)
    const torsionMethod = imaging.torsionMeasurementMethod ?? 'not_specified';
    const antSevere =
      torsionMethod === 'waidelich'
        ? 35
        : torsionMethod === 'murphy' || torsionMethod === 'hernandez'
        ? 28
        : 30;
    if (anteversion !== null && anteversion > 25) {
      recommended.push(
        makeForCase(
          'derotation_dfo',
          anteversion >= antSevere &&
            torsionMethod !== 'not_specified' &&
            torsionClinPositiveOrMaltracking &&
            !hasAdvancedPfOa &&
            !isPhysisUnknown
            ? 'adjunctive'
            : 'conditional',
          `Zvýšená femorální anteverze (${anteversion}°; CT metodika: ${
            torsionMethod === 'not_specified' ? 'neuvedena – nutno doplnit (Waidelich vs. Murphy)' : torsionMethod
          }) – posoudit klinickou relevanci, metodiku měření a kombinované deformity; samotná hodnota > 25° neindikuje automatickou derotační osteotomii (Klasan 2024).`,
          'Zevně-derotační suprakondylická osteotomie femuru s cílovou anteverzí ~12–15° v kombinaci s MPFL (pouze při potvrzeném maltrackingu a jasné CT metodice).'
        )
      );
    }

    if (tibialTorsion !== null && tibialTorsion > 30) {
      recommended.push(
        makeForCase(
          'derotation_tibial',
          tibialTorsion >= 40 && torsionClinPositiveOrMaltracking && !hasAdvancedPfOa && !isPhysisUnknown
            ? 'adjunctive'
            : 'conditional',
          `Zvýšená zevní tibiální torze (${tibialTorsion}°) – posoudit dle závažnosti deformity, klinického maltrackingu, poměru TT–TG/TT–PCL a ostatních abnormalit (Dickschas 2017).`,
          'Vnitřně-derotační osteotomie tibie (při korekci > 15° v kombinaci s osteotomií fibuly).'
        )
      );
    }

    if (valgus !== null && valgus > 5) {
      const hasFemoralValgus = mldfa !== null && mldfa < 85;
      const hasIsolatedTibialValgus =
        mpta !== null && mpta > 90 && (mldfa === null || mldfa >= 85);

      recommended.push(
        makeForCase(
          'varus_dfo',
          hasIsolatedTibialValgus || hasAdvancedPfOa || isPhysisUnknown
            ? 'conditional'
            : valgus >= 7
            ? 'adjunctive'
            : 'conditional',
          hasIsolatedTibialValgus
            ? `Valgozita HKA ${valgus}° > 5° vychází dominantně z proximální tibie (MPTA ${mpta}° > 90°, mLDFA ${
                mldfa ?? 'norma'
              }°) – místo femorální DFO preferovat varizační osteotomii proximální tibie (MCWHTO).`
            : hasFemoralValgus
            ? `Významná valgozita mechanické osy DK (${valgus}° > 5° při femorální deformitě mLDFA ${mldfa}° < 85°) zvyšuje laterálně působící sílu na patelu – zvážit varizační DFO.`
            : `Významná valgozita mechanické osy DK (${valgus}° > 5°) zvyšuje laterálně působící sílu na patelu – indikována osová korekce (doplnit mLDFA/MPTA pro volbu femorální vs. tibiální etáže).`,
          hasIsolatedTibialValgus
            ? 'Mediální zavírací varizační osteotomie proximální tibie do neutrální mechanické osy.'
            : 'Mediální zavírací nebo laterální otevírací DFO do neutrální osy (0–1°).'
        )
      );
    }
  }

  // 5. Lateral retinacular lengthening (never isolated release! Migliorini 2021)
  const hasTightLateralTilt =
    passiveTiltNotCorrectable || clinical.patellarGlide === 'fixed_lateral';

  if (hasTightLateralTilt && !isPainWithoutInstability) {
    recommended.push(
      makeForCase(
        'lateral_lengthening',
        'adjunctive',
        'Nekorigovatelný pasivní laterální tilt nebo fixovaná lateralizace pately vyžaduje selektivní laterální retinakulární prodloužení jako doplněk rekonstrukce MPFL.',
        'Z-plastika laterálního retinakula se zachováním jeho kontinuity (nikoli prosté protětí).'
      )
    );
  }

  return {
    recommendedProcedures: recommended,
    contraindicatedProcedures: contraindicated,
  };
}
