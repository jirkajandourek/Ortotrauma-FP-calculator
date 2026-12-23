import { validateImagingMeasurements } from '../data/measurementMethodologies';
import { BonyCorrectionEvidenceBasis, PatientCase } from '../models/clinical';

export interface BonyCorrectionEvidenceMeta {
  isBonyCorrection: true;
  bonyCorrectionEvidenceBasis: BonyCorrectionEvidenceBasis;
  bonyCorrectionEvidenceLabelCs: string;
  bonyCorrectionJustificationCs: string;
}

const BONY_CORRECTION_IDS = new Set([
  'tto_elmslie_trillat',
  'tto_distalization',
  'tto_combined_medial_distal',
  'tto_fulkerson',
  'trochleoplasty_bereiter_dejour',
  'derotation_dfo',
  'derotation_tibial',
  'varus_dfo',
  'guided_growth_valgus',
]);

export function isBonyCorrectionProcedure(procedureId: string): boolean {
  return BONY_CORRECTION_IDS.has(procedureId);
}

export function getBonyCorrectionEvidenceMeta(
  procedureId: string,
  patientCase?: PatientCase
): BonyCorrectionEvidenceMeta | null {
  if (!BONY_CORRECTION_IDS.has(procedureId)) {
    return null;
  }

  const imaging = patientCase?.imaging;
  const clinical = patientCase?.clinical;
  const validation = imaging ? validateImagingMeasurements(imaging) : null;
  const ttTg = validation?.ttTgState === 'valid' ? imaging?.ttTgMm ?? null : null;
  const ttTgMod = imaging?.ttTgModality?.toUpperCase() ?? 'CT/MRI';
  const cdi = validation?.cdiState === 'valid' ? imaging?.catonDeschampsIndex ?? null : null;
  const spe = validation?.speState === 'valid' ? imaging?.speRatio ?? null : null;
  const bump = validation?.bumpState === 'valid' ? imaging?.trochlearBumpMm ?? null : null;
  const jSignLabel =
    clinical?.jSign === 'marked'
      ? 'výrazný J-sign'
      : clinical?.jSign === 'mild'
      ? 'mírný J-sign'
      : clinical?.jSign === 'not_examined'
      ? 'J-sign nevyšetřen'
      : 'bez J-signu';

  switch (procedureId) {
    case 'tto_elmslie_trillat':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'comparative_studies',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Komparativní studie (ne-RCT srovnání MPFLR vs. MPFLR+TTO bez průkazu nižší reluxace, PMC10722933) a expertní konsenzus',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění medializační TTO: ${
          ttTg !== null ? `${ttTgMod} TT–TG ${ttTg} mm` : 'TT–TG'
        } (${jSignLabel}) je rizikovým faktorem po 1. luxaci (Huntington 2020), avšak systematický přehled PMC10722933 (Guevel 2023) neprokázal významný rozdíl v reluxacích mezi izolovanou MPFLR a MPFLR + TTO ani při TT–TG > 20 mm (omezení: retrospektivní výběrové bias, malé podskupiny > 20 mm, míchání CT/MRI a nejednotná kontrola dysplazie/alta). Přínos tedy vyžaduje klinický maltracking (J-sign) či selhání MPFL a potvrzení tibiální příčiny (TT–PCL), nikoli jen číslo TT–TG.`,
      };

    case 'tto_distalization':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'observational_studies',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Observační studie (retrospektivní kohorty bez RCT; Pintore 2026 pro kvantifikaci engagementu po distalizaci)',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění distalizační TTO: ${
          cdi !== null ? `CDI ${cdi.toFixed(2)}` : 'CDI'
        }${spe !== null ? ` / SPE ${spe.toFixed(2)}` : ''} (${jSignLabel}). Rozlišujeme diagnostický práh CDI > 1,2 a prognostický práh CDI > 1,3 (Dandu 2025: OR 2,72 pro selhání izolované MPFL) – ani jeden automaticky neindikuje operaci. Pintore et al. (2026, DOI 10.1016/j.jisako.2026.101177) podporuje SPE pro hodnocení výsledku/efektu distalizace, neprokazuje však samostatnou indikaci výkonu. Nutno vyvážit proti riziku iatrogenní patella baja a pakloubu.`,
      };

    case 'tto_combined_medial_distal':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'comparative_studies',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Komparativní studie (ne-RCT pro TTO bez superiority v reluxacích, PMC10722933) + observační studie a expertní konsenzus',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění kombinované TTO (M+D): současná korekce ${
          cdi !== null ? `CDI ${cdi.toFixed(2)}` : 'patella alta'
        } a ${
          ttTg !== null ? `${ttTgMod} TT–TG ${ttTg} mm` : 'lateralizace TT'
        } (${jSignLabel}) se nesmí mechanicky sčítat ze samotných prahů (PMC10722933 neprokázala snížení reluxací samotným přidáním medializace; CDI > 1,3 ani SPE nejsou automatickou indikací). Kombinovaná osteotomie snižuje oba distální vektory pouze při klinickém maltrackingu či revizním selhání při vědomí vyššího rizika pakloubu a přetížení.`,
      };

    case 'tto_fulkerson':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'observational_studies',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Observační studie (retrospektivní série Fulkerson 1990 bez kontrolní RCT skupiny)',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění Fulkersonovy AMZ: šikmá anteromedializace cílí současně na laterální/distální chondropatii a lateralizaci extenzorového aparátu (${
          ttTg !== null ? `${ttTgMod} TT–TG ${ttTg} mm` : 'TT–TG'
        }, ${jSignLabel}). Opora pochází z observačních sérií bez RCT; vyžaduje vyloučení mediální či difuzní chondropatie a zohlednění rizika proximální tibiální fraktury.`,
      };

    case 'trochleoplasty_bereiter_dejour':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'comparative_studies',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Komparativní studie (ne-RCT kohorty v metaanalýze Aljadaan 2025: trochleoplastika+MPFLR vs. izolované výkony) a expertní konsenzus',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění trochleoplastiky: kvantitativní klasifikace Dejour 3.0 byla validována především diagnosticky (OPI vs. kontroly), nikoliv jako prediktor benefitu trochleoplastiky. U pacientů se zachovalou chrupavkou, výrazným J-signem (OR 3,04, PMID 33954219) a těžkým bumpem${
          bump !== null ? ` (${bump} mm)` : ''
        } (OR 3,28, Dandu 2025) ukazují ne-RCT komparativní kohorty (Aljadaan 2025) nižší reziduální instabilitu při kombinaci s MPFL oproti izolované stabilizaci, při nutnosti zvážit riziko artrofibrózy a poškození chrupavky.`,
      };

    case 'derotation_dfo':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'observational_studies',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Observační studie (retrospektivní série Level IV v přehledu Klasan 2024; bez RCT či komparativních studií)',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění derotační DFO: femorální anteverze${
          imaging?.femoralAnteversionDeg !== null && imaging?.femoralAnteversionDeg !== undefined
            ? ` (${imaging.femoralAnteversionDeg}°)`
            : ''
        } se v systematickém přehledu Level IV sérií (Klasan 2024) koriguje u pacientů s korelujícím klinickým maltrackingem (${jSignLabel}) při velké variabilitě CT metodik (Waidelich vs. Murphy až 10°). Opora je čistě observační bez RCT.`,
      };

    case 'derotation_tibial':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'observational_studies',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Observační studie (retrospektivní kohorta Level IV Dickschas 2017; bez komparativních studií a RCT)',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění derotační osteotomie tibie: výrazná zevní torze tibie${
          imaging?.externalTibialTorsionDeg !== null && imaging?.externalTibialTorsionDeg !== undefined
            ? ` (${imaging.externalTibialTorsionDeg}°)`
            : ''
        } v korelaci s klinickým maltrackingem (${jSignLabel}) má oporu pouze v retrospektivních observačních sériích (Dickschas 2017), s nutností vyvážit riziko léze n. peroneus a pakloubu.`,
      };

    case 'varus_dfo':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'expert_consensus',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Pouze expertní konsenzus (lyonská škola / ESSKA bez prospektivních komparativních studií a RCT)',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění varizační DFO: při femorálním genu valgum${
          imaging?.mechanicalValgusDeg !== null && imaging?.mechanicalValgusDeg !== undefined
            ? ` (HKA ${imaging.mechanicalValgusDeg}°)`
            : ''
        } vychází indikace z biomechanické logiky snížení Q-úhlu a expertního konsenzu (Dejour 2021/2025) pro prevenci přetížení laterálního kompartmentu a MPFL štěpu, bez RCT či silných komparativních kohort.`,
      };

    case 'guided_growth_valgus':
      return {
        isBonyCorrection: true,
        bonyCorrectionEvidenceBasis: 'expert_consensus',
        bonyCorrectionEvidenceLabelCs:
          'Podpora přínosu: Pouze expertní konsenzus (pediatrická shoda ESSKA 2024 bez komparativních studií a RCT)',
        bonyCorrectionJustificationCs: `Nezávislé zdůvodnění řízeného růstu: u rostoucího skeletu s otevřenými fýzami a významným valgem${
          imaging?.mechanicalValgusDeg !== null && imaging?.mechanicalValgusDeg !== undefined
            ? ` (HKA ${imaging.mechanicalValgusDeg}°)`
            : ''
        } představuje dočasná mediální hemiepifyzeodéza šetrnou konsenzuální alternativu ke kontraindikované dospělé osteotomii bez srovnávacích RCT studií.`,
      };

    default:
      return null;
  }
}
