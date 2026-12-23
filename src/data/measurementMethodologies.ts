import { ImagingParameters, MeasurementInputState } from '../models/clinical';

export type MeasurementParameterId =
  | 'cdi'
  | 'tt_tg'
  | 'sa'
  | 'lti'
  | 'central_bump'
  | 'spe';

export interface MeasurementMethodologySpec {
  id: MeasurementParameterId;
  orderLabelCs: string;
  nameCs: string;
  abbr: string;
  unitCs: string;
  landmarksCs: string;
  projectionOrPlaneCs: string;
  referenceValueCs: string;
  sourceCitation: string;
  limitationsCs: string;
  validRange: {
    min: number;
    max: number;
    labelCs: string;
  };
  modalityComparisonCs?: {
    ct: string;
    mri: string;
  };
}

export const MEASUREMENT_METHODOLOGIES: Record<
  MeasurementParameterId,
  MeasurementMethodologySpec
> = {
  cdi: {
    id: 'cdi',
    orderLabelCs: '1.',
    nameCs: 'Caton–Deschampsův index',
    abbr: 'CDI',
    unitCs: 'bezrozměrný poměr (AT / AP)',
    landmarksCs:
      'AT: vzdálenost od dolního (distálního) okraje kloubní plochy pately k přednímu hornímu okraji tibiálního plató. AP: délka kloubní chrupavčité plochy pately.',
    projectionOrPlaneCs:
      'Pravý boční RTG snímek kolene v ~30° flexi (překrytí zadních kontur kondylů femuru) nebo střední sagitální MRI řez v rovině maximální délky chrupavky pately.',
    referenceValueCs:
      'Norma: 0,80–1,20 · Patella alta: > 1,20 (výrazná ≥ 1,30) · Patella baja: < 0,80.',
    sourceCitation:
      'Caton et al. (1982); ESSKA 2024 Part 1 (DOI: 10.1002/ksa.12620); Dandu et al. (AJSM 2025, DOI: 10.1177/03635465241266594).',
    limitationsCs:
      'Vyžaduje čistě bočnou projekci bez rotace; při výrazné artróze či po předchozí osteotomii TT může být orientační bod tibiálního plató hůře definovatelný; RTG a MRI hodnoty se mohou mírně lišit dle flexe a tonu kvadricepsu (Dejour 2025 v MRI protokolu uvádí PHI > 1,16).',
    validRange: {
      min: 0.4,
      max: 2.5,
      labelCs: '0,40–2,50',
    },
  },
  tt_tg: {
    id: 'tt_tg',
    orderLabelCs: '2.',
    nameCs: 'Tuberositas tibiae – trochleární sulkus',
    abbr: 'TT–TG',
    unitCs: 'mm',
    landmarksCs:
      'CT (kostní body): nejhlubší kostní bod trochleárního sulku vs. nejprominentnější přední bod tuberositas tibiae. MRI (chrupavčité/šlachové body): nejhlubší chrupavčitý bod sulku vs. střed úponu lig. patellae na TT. Vzdálenost se měří rovnoběžně se zadní bikondylární linií femuru (PCL).',
    projectionOrPlaneCs:
      'Axiální CT nebo MRI kolene v plné extenzi (natažená končetina, uvolněný kvadriceps) – superpozice dvou definovaných axiálních řezů (proximální trochleární řez s kompletním obloukem a řez v úrovni TT / úponu lig. patellae).',
    referenceValueCs:
      'CT: norma < 15 mm · hraniční 15–19 mm · patol. ≥ 20 mm. MRI: norma ≤ 13 mm · hraniční 13–14 mm · patol. ≥ 15 mm.',
    sourceCitation:
      'Dejour et al. (1994); Updated Guidelines (2021, DOI: 10.1186/s40634-021-00430-2); ESSKA 2024 Part 1 (DOI: 10.1002/ksa.12620).',
    limitationsCs:
      'CT a MRI hodnoty nejsou přímo zaměnitelné (MRI bývá o ~2–4 mm nižší). Flexe či rotace kolene při vyšetření výrazně mění výsledek. U konvexní trochley je dno sulku obtížně definovatelné; při normálním TT–PCL (< 21 mm) může vysoké TT–TG odrážet rotaci kolene či torzi.',
    validRange: {
      min: 0,
      max: 45,
      labelCs: '0–45 mm',
    },
    modalityComparisonCs: {
      ct: 'Kostní orientační body (norma < 15 mm, patologické ≥ 20 mm).',
      mri: 'Chrupavčité/šlachové orientační body (norma ≤ 13 mm, patologické ≥ 15 mm).',
    },
  },
  sa: {
    id: 'sa',
    orderLabelCs: '3.',
    nameCs: 'Úhel sulku (Sulcus angle)',
    abbr: 'SA',
    unitCs: 'stupně (°)',
    landmarksCs:
      'Vrchol leží v nejhlubším bodě chrupavčitého trochleárního sulku; ramena úhlu procházejí nejvyššími body mediální a laterální facety přední trochley.',
    projectionOrPlaneCs:
      'Standardizovaná MPR axiální MRI rovina (kolmá k zadní bikondylární ose a anatomické ose femuru) na prvním kraniokaudálním řezu s kompletně zobrazenou trochleární chrupavkou.',
    referenceValueCs:
      'Dejour 3.0 (MPR MRI): norma < 157° · dysplazie ≥ 157° (nepřevádět na klasickou RTG hranici 145°).',
    sourceCitation:
      'Dejour et al. (KSSTA 2025, DOI: 10.1002/ksa.12539); Barbosa et al. (2023, DOI: 10.1186/s43019-023-00180-8).',
    limitationsCs:
      'U ploché nebo konvexní trochley bez konkávního žlábku je SA anatomicky neměřitelný (Dejour 3.0 typ 2 nebo 3). Výsledek závisí na přesném MPR nastavení roviny a volbě nejproximálnějšího chrupavčitého řezu.',
    validRange: {
      min: 100,
      max: 180,
      labelCs: '100–180°',
    },
  },
  lti: {
    id: 'lti',
    orderLabelCs: '4.',
    nameCs: 'Laterální trochleární inklinace',
    abbr: 'LTI',
    unitCs: 'stupně (°)',
    landmarksCs:
      'Úhel sevřený linií sklonu chrupavčité/subchondrální plochy laterální facety trochley a referenční zadní bikondylární linií femuru (PCL).',
    projectionOrPlaneCs:
      'Standardizovaná MPR axiální MRI rovina na nejproximálnějším řezu s kompletní trochleární chrupavkou (případně dvoudělená metoda dle Carrillona / MPR dle Dejour 3.0).',
    referenceValueCs:
      'Dejour 3.0 (MPR MRI): norma ≥ 14° · dysplazie < 14° (nepřevádět na klasickou mez 11° jako náhradu Dejour 3.0).',
    sourceCitation:
      'Dejour et al. (KSSTA 2025, DOI: 10.1002/ksa.12539); Imaging evaluation review (2023, DOI: 10.1186/s43019-023-00180-8).',
    limitationsCs:
      'Při těžce konvexní či aplastické laterální facetě je LTI anatomicky neměřitelná. Volba proximálního vs. distálnějšího řezu a použití chrupavčité vs. kostní linie může hodnotu měnit.',
    validRange: {
      min: 0,
      max: 45,
      labelCs: '0–45°',
    },
  },
  central_bump: {
    id: 'central_bump',
    orderLabelCs: '5.',
    nameCs: 'Centrální trochleární prominence (bump)',
    abbr: 'Central bump',
    unitCs: 'mm',
    landmarksCs:
      'Kolmá vzdálenost od nejvíce anteriorně prominujícího bodu centrální trochley (chrupavka/subchondrální kost sulku) k přímce prodloužené podél přední kortikalis distální diafýzy femuru.',
    projectionOrPlaneCs:
      'Střední MPR sagitální MRI řez vedený centrálním trochleárním žlábkem, orientovaný kolmo k zadní bikondylární / epikondylární linii.',
    referenceValueCs:
      'Dejour 3.0: < 5 mm (bez těžké prominence – typ 0/1/2) · ≥ 5 mm (těžký centrální bump – typ 3).',
    sourceCitation:
      'Dejour et al. (KSSTA 2025, DOI: 10.1002/ksa.12539); Dandu et al. (AJSM 2025, DOI: 10.1177/03635465241266594).',
    limitationsCs:
      'Citlivé na polohu středového sagitálního řezu a na délku zobrazené přední kortikalis distálního femuru v MRI poli (FOV). Měří centrální prominenci, nikoli izolovanou laterální ostruhu.',
    validRange: {
      min: 0,
      max: 20,
      labelCs: '0–20 mm',
    },
  },
  spe: {
    id: 'spe',
    orderLabelCs: 'Doplňkové',
    nameCs: 'Sagitální patelofemorální engagement',
    abbr: 'SPE',
    unitCs: 'bezrozměrný poměr (TL / PL)',
    landmarksCs:
      'PL: maximální délka kloubní chrupavky pately na nejširším sagitálním řezu. TL: délka překryvu chrupavky trochley s délkou patelární chrupavky na řezu s nejproximálnějším rozsahem trochleární chrupavky.',
    projectionOrPlaneCs:
      'Dva paralelní sagitální MRI řezy kolene v extenzi: řez 1 (nejdelší chrupavčitá plocha pately = PL) a řez 2 (nejproximálnější rozsah chrupavky trochley v kontaktu = TL).',
    referenceValueCs: 'Norma ≥ 0,45 · Nedostatečný funkční engagement < 0,45.',
    sourceCitation:
      'Dejour et al. (2013); Updated treatment guidelines (2021, DOI: 10.1186/s40634-021-00430-2).',
    limitationsCs:
      'Výsledek ovlivňuje flexe kolene a aktivace kvadricepsu při MRI; při těžké proximální dysplazii může být proximální hranice chrupavky trochley neostrá. Vedle původního prahu < 0,45 uvádí Dejour et al. (EFORT Open Reviews 2025) pro MRI protokol práh SPE < 0,38 (38 %).',
    validRange: {
      min: 0,
      max: 1.5,
      labelCs: '0,00–1,50',
    },
  },
};

export interface DistanceCalculationResult {
  value: number | null;
  state: 'missing' | 'valid' | 'out_of_range';
  errorCs?: string;
}

export const CDI_DISTANCE_BOUNDS = {
  atMinMm: 5,
  atMaxMm: 120,
  apMinMm: 10,
  apMaxMm: 80,
};

export const SPE_DISTANCE_BOUNDS = {
  tlMinMm: 0,
  tlMaxMm: 60,
  plMinMm: 10,
  plMaxMm: 70,
};

export function computeCdiFromDistances(
  atMm: number | null | undefined,
  apMm: number | null | undefined
): DistanceCalculationResult {
  if (atMm === null || atMm === undefined || apMm === null || apMm === undefined) {
    return { value: null, state: 'missing' };
  }
  if (apMm <= 0 || atMm < 0) {
    return {
      value: null,
      state: 'out_of_range',
      errorCs: 'Vzdálenosti AT (≥ 0 mm) a AP (> 0 mm) musí být kladné.',
    };
  }
  const ratio = Number((atMm / apMm).toFixed(2));
  const { min, max } = MEASUREMENT_METHODOLOGIES.cdi.validRange;
  if (
    atMm < CDI_DISTANCE_BOUNDS.atMinMm ||
    atMm > CDI_DISTANCE_BOUNDS.atMaxMm ||
    apMm < CDI_DISTANCE_BOUNDS.apMinMm ||
    apMm > CDI_DISTANCE_BOUNDS.apMaxMm ||
    ratio < min ||
    ratio > max
  ) {
    return {
      value: ratio,
      state: 'out_of_range',
      errorCs: `Vypočtený CDI (${ratio.toFixed(2)}) nebo vstupní vzdálenosti (AT ${CDI_DISTANCE_BOUNDS.atMinMm}–${CDI_DISTANCE_BOUNDS.atMaxMm} mm, AP ${CDI_DISTANCE_BOUNDS.apMinMm}–${CDI_DISTANCE_BOUNDS.apMaxMm} mm) jsou mimo validní rozsah.`,
    };
  }
  return { value: ratio, state: 'valid' };
}

export function computeSpeFromDistances(
  tlMm: number | null | undefined,
  plMm: number | null | undefined
): DistanceCalculationResult {
  if (tlMm === null || tlMm === undefined || plMm === null || plMm === undefined) {
    return { value: null, state: 'missing' };
  }
  if (plMm <= 0 || tlMm < 0) {
    return {
      value: null,
      state: 'out_of_range',
      errorCs: 'Vzdálenosti TL (≥ 0 mm) a PL (> 0 mm) musí být kladné.',
    };
  }
  const ratio = Number((tlMm / plMm).toFixed(2));
  const { min, max } = MEASUREMENT_METHODOLOGIES.spe.validRange;
  if (
    tlMm < SPE_DISTANCE_BOUNDS.tlMinMm ||
    tlMm > SPE_DISTANCE_BOUNDS.tlMaxMm ||
    plMm < SPE_DISTANCE_BOUNDS.plMinMm ||
    plMm > SPE_DISTANCE_BOUNDS.plMaxMm ||
    ratio < min ||
    ratio > max
  ) {
    return {
      value: ratio,
      state: 'out_of_range',
      errorCs: `Vypočtený SPE (${ratio.toFixed(2)}) nebo vstupní vzdálenosti (TL ${SPE_DISTANCE_BOUNDS.tlMinMm}–${SPE_DISTANCE_BOUNDS.tlMaxMm} mm, PL ${SPE_DISTANCE_BOUNDS.plMinMm}–${SPE_DISTANCE_BOUNDS.plMaxMm} mm) jsou mimo validní rozsah.`,
    };
  }
  return { value: ratio, state: 'valid' };
}

export function getParameterInputState(
  value: number | null | undefined,
  isUnmeasurable: boolean,
  paramId: MeasurementParameterId
): { state: MeasurementInputState; reasonCs?: string } {
  if (isUnmeasurable) {
    return { state: 'anatomically_unmeasurable' };
  }
  if (value === null || value === undefined || Number.isNaN(value)) {
    return { state: 'missing' };
  }
  const spec = MEASUREMENT_METHODOLOGIES[paramId];
  if (value < spec.validRange.min || value > spec.validRange.max) {
    return {
      state: 'out_of_range',
      reasonCs: `${spec.abbr} (${value}) je mimo validní rozsah (${spec.validRange.labelCs}).`,
    };
  }
  return { state: 'valid' };
}

export interface ImagingValidationSummary {
  cdiState: MeasurementInputState;
  ttTgState: MeasurementInputState;
  saState: MeasurementInputState;
  ltiState: MeasurementInputState;
  bumpState: MeasurementInputState;
  speState: MeasurementInputState;
  outOfRangeMessagesCs: string[];
  hasAnyOutOfRange: boolean;
}

export function validateImagingMeasurements(
  imaging: ImagingParameters
): ImagingValidationSummary {
  const outOfRangeMessagesCs: string[] = [];

  // CDI (handles both direct mode and distance mode errors)
  let cdiState: MeasurementInputState;
  if (imaging.cdiInputMode === 'distances') {
    const calc = computeCdiFromDistances(imaging.cdiAtMm, imaging.cdiApMm);
    if (calc.state === 'out_of_range') {
      cdiState = 'out_of_range';
      outOfRangeMessagesCs.push(
        calc.errorCs ?? 'CDI vypočtený ze vzdáleností AT/AP je mimo validní rozsah.'
      );
    } else if (calc.state === 'missing') {
      // Check if one distance was typed and is out of bounds
      if (
        (imaging.cdiAtMm !== null &&
          imaging.cdiAtMm !== undefined &&
          (imaging.cdiAtMm < CDI_DISTANCE_BOUNDS.atMinMm ||
            imaging.cdiAtMm > CDI_DISTANCE_BOUNDS.atMaxMm)) ||
        (imaging.cdiApMm !== null &&
          imaging.cdiApMm !== undefined &&
          (imaging.cdiApMm < CDI_DISTANCE_BOUNDS.apMinMm ||
            imaging.cdiApMm > CDI_DISTANCE_BOUNDS.apMaxMm))
      ) {
        cdiState = 'out_of_range';
        outOfRangeMessagesCs.push(
          `Zadaná vzdálenost AT (${CDI_DISTANCE_BOUNDS.atMinMm}–${CDI_DISTANCE_BOUNDS.atMaxMm} mm) nebo AP (${CDI_DISTANCE_BOUNDS.apMinMm}–${CDI_DISTANCE_BOUNDS.apMaxMm} mm) pro CDI je mimo validní rozsah.`
        );
      } else {
        cdiState = 'missing';
      }
    } else {
      cdiState = 'valid';
    }
  } else {
    const check = getParameterInputState(imaging.catonDeschampsIndex, false, 'cdi');
    cdiState = check.state;
    if (check.reasonCs) outOfRangeMessagesCs.push(check.reasonCs);
  }

  // TT-TG
  const ttTgCheck = getParameterInputState(imaging.ttTgMm, false, 'tt_tg');
  if (ttTgCheck.reasonCs) outOfRangeMessagesCs.push(ttTgCheck.reasonCs);

  // SA
  const saCheck = getParameterInputState(
    imaging.sulcusAngleDeg,
    Boolean(imaging.sulcusAngleUnmeasurable),
    'sa'
  );
  if (saCheck.reasonCs) outOfRangeMessagesCs.push(saCheck.reasonCs);

  // LTI
  const ltiCheck = getParameterInputState(
    imaging.lateralTrochlearInclinationDeg,
    Boolean(imaging.ltiUnmeasurable),
    'lti'
  );
  if (ltiCheck.reasonCs) outOfRangeMessagesCs.push(ltiCheck.reasonCs);

  // Central bump
  const bumpCheck = getParameterInputState(imaging.trochlearBumpMm, false, 'central_bump');
  if (bumpCheck.reasonCs) outOfRangeMessagesCs.push(bumpCheck.reasonCs);

  // SPE (handles both direct mode and distance mode errors)
  let speState: MeasurementInputState;
  if (imaging.speInputMode === 'distances') {
    const calc = computeSpeFromDistances(imaging.speTlMm, imaging.spePlMm);
    if (calc.state === 'out_of_range') {
      speState = 'out_of_range';
      outOfRangeMessagesCs.push(
        calc.errorCs ?? 'SPE vypočtený ze vzdáleností TL/PL je mimo validní rozsah.'
      );
    } else if (calc.state === 'missing') {
      if (
        (imaging.speTlMm !== null &&
          imaging.speTlMm !== undefined &&
          (imaging.speTlMm < SPE_DISTANCE_BOUNDS.tlMinMm ||
            imaging.speTlMm > SPE_DISTANCE_BOUNDS.tlMaxMm)) ||
        (imaging.spePlMm !== null &&
          imaging.spePlMm !== undefined &&
          (imaging.spePlMm < SPE_DISTANCE_BOUNDS.plMinMm ||
            imaging.spePlMm > SPE_DISTANCE_BOUNDS.plMaxMm))
      ) {
        speState = 'out_of_range';
        outOfRangeMessagesCs.push(
          `Zadaná vzdálenost TL (${SPE_DISTANCE_BOUNDS.tlMinMm}–${SPE_DISTANCE_BOUNDS.tlMaxMm} mm) nebo PL (${SPE_DISTANCE_BOUNDS.plMinMm}–${SPE_DISTANCE_BOUNDS.plMaxMm} mm) pro SPE je mimo validní rozsah.`
        );
      } else {
        speState = 'missing';
      }
    } else {
      speState = 'valid';
    }
  } else {
    const check = getParameterInputState(imaging.speRatio, false, 'spe');
    speState = check.state;
    if (check.reasonCs) outOfRangeMessagesCs.push(check.reasonCs);
  }

  return {
    cdiState,
    ttTgState: ttTgCheck.state,
    saState: saCheck.state,
    ltiState: ltiCheck.state,
    bumpState: bumpCheck.state,
    speState,
    outOfRangeMessagesCs,
    hasAnyOutOfRange: outOfRangeMessagesCs.length > 0,
  };
}
