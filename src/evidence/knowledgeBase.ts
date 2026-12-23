import { KnowledgeBaseThreshold } from '../models/clinical';

export const KNOWLEDGE_BASE_THRESHOLDS: KnowledgeBaseThreshold[] = [
  {
    id: 'kb_ftdp_management',
    parameterCs: 'První luxace pately (FTPD) – základní postup a ortézování',
    verifiedThresholdCs:
      'Bez OCF a nízké riziko -> konzervativně; ortéza nemá jasný dlouhodobý benefit v prevenci recidivy; strukturovaná RHB nutná.',
    sourceTypeSummaryCs: 'Expertní konsenzus (ESSKA 2024 Part 1 & 2)',
    consensusStatusCs: 'Silná shoda (formální konsenzus)',
    engineRuleApplicationCs:
      'U první luxace bez dislokovaného OCF a s PISS < 4 volí primárně konzervativní léčbu s krátkodobou ortézou jen na akutní bolest/otok a časnou RHB.',
    evidenceIds: ['esska_2024_part1', 'esska_2024_part2'],
  },
  {
    id: 'kb_ocf_repair',
    parameterCs: 'Osteochondrální / chondrální léze',
    verifiedThresholdCs:
      'Defekt ≥ 1 cm² v kontaktní zóně PF kloubu (nebo dislokovaný OCF fragment) -> refixace či obnova chrupavky.',
    sourceTypeSummaryCs: 'Expertní konsenzus (ESSKA 2024 Part 2)',
    consensusStatusCs: 'Silná shoda (formální konsenzus)',
    engineRuleApplicationCs:
      'Dislokovaný OCF fragment aktivuje urgentní operační indikaci (refixace fragmentu + stabilizace MPFL).',
    evidenceIds: ['esska_2024_part2'],
  },
  {
    id: 'kb_piss_score',
    parameterCs: 'Riziko recidivy po 1. luxaci (Huntington 2020 OR & Balcarek PISS)',
    verifiedThresholdCs:
      'Huntington 2020 (17 studií, 1. luxace): trochleární dysplazie OR 4,15; TT–TG OR 2,87; otevřené fýzy OR 2,72; mladší věk OR 2,61; patella alta OR 2,38. PISS ≥ 4 (Balcarek 2014) = vyšší riziko reluxace. OR nesčítat/nenásobit a nepřevádět na % pravděpodobnost.',
    sourceTypeSummaryCs: 'Metaanalýza (Huntington 2020, Level III) + Primární prognostická studie (Balcarek 2014, Level II)',
    consensusStatusCs: 'Validované prognostické asociace, bez automatické indikace operace',
    engineRuleApplicationCs:
      'Při první luxaci bez OCF slouží PISS a faktory Huntington 2020 výhradně k informovanému sdílenému rozhodování mezi RHB a podmíněnou časnou MPFL.',
    evidenceIds: ['huntington_2020_recurrence', 'balcarek_2014_piss', 'esska_2024_part2'],
  },
  {
    id: 'kb_tt_tg_modality',
    parameterCs: 'TT-TG vzdálenost (CT vs. MRI práh), TT-PCL & PMC10722933',
    verifiedThresholdCs:
      'CT: ≥ 20 mm (Dejour 1994/2021) · MRI: > 13–14 mm (Dejour 2021) · TT-PCL > 21–24 mm (Seitlinger 2012). Prognostika: po 1. luxaci OR 2,87 (Huntington 2020), u izolované MPFL nevýznamné (Dandu 2025). Terapie: systematický přehled PMC10722933 (Guevel 2023) neprokázal významný rozdíl v reluxacích mezi izolovanou MPFLR a MPFLR+TTO ani při TT–TG > 20 mm (omezení: retrospektivní ne-RCT design, indikační bias, malé podskupiny > 20 mm, míchání CT/MRI).',
    sourceTypeSummaryCs:
      'Komparativní metaanalýza ne-RCT studií (Guevel 2023 PMC10722933) + metaanalýzy (Huntington 2020, White 2021, Dandu 2025) + observační studie + konsenzus',
    consensusStatusCs: 'Zvýšené TT–TG samo o sobě neprokazuje potřebu medializace TT',
    engineRuleApplicationCs:
      'TT–TG je zachováno jako základní měření; při izolovaně zvýšeném TT–TG bez klinického maltrackingu (J-sign) či selhání MPFL je medializace TT pouze podmíněná s odkazem na PMC10722933.',
    evidenceIds: [
      'guevel_2023_tto_mpfl',
      'dejour_1994',
      'dejour_2021_guidelines',
      'seitlinger_2012_ttpcl',
      'white_2021_radiologic',
      'huntington_2020_recurrence',
      'dandu_2025_mpfl_failure',
      'barbosa_2023_imaging',
    ],
  },
  {
    id: 'kb_patella_alta',
    parameterCs: 'Patella alta (CDI > 1,2 vs. > 1,3) & cílené SPE (Pintore 2026)',
    verifiedThresholdCs:
      'Diagnostická hranice CDI > 1,2 (Dejour 1994/2021) vs. prognostická hranice CDI > 1,3 pro selhání izolovaného MPFL (OR 2,72, Dandu 2025); po 1. luxaci OR 2,38 (Huntington 2020). Ani jedna hranice automaticky neindikuje distalizaci. SPE < 0,45 je cílené funkční měření: Pintore et al. (2026, DOI 10.1016/j.jisako.2026.101177) podporuje SPE pro hodnocení výsledku distalizace, nikoliv jako samostatnou operační indikaci.',
    sourceTypeSummaryCs:
      'Metaanalýzy (Dandu 2025, Huntington 2020, White 2021) + observační studie (Dejour 1994, Pintore 2026) + expertní konsenzus',
    consensusStatusCs: 'Observační opora distalizace při klinické korelaci; bez RCT prahu',
    engineRuleApplicationCs:
      'CDI je hlavní index výšky pately s oddělením diagnostiky (> 1,2) a prognostiky (> 1,3); SPE slouží cíleně pro engagement a hodnocení výsledku distalizace (Pintore 2026).',
    evidenceIds: [
      'dejour_1994',
      'dejour_2021_guidelines',
      'pintore_2026_spe_distalization',
      'huntington_2020_recurrence',
      'dandu_2025_mpfl_failure',
    ],
  },
  {
    id: 'kb_trochlea_v3_bump',
    parameterCs: 'Trochleární dysplazie (Dejour A–D vs. MRI 3.0) & preoperační J-sign (PMID 33954219)',
    verifiedThresholdCs:
      'Klasické typy Dejour A–D vs. kvantitativní MRI Dejour 3.0 (SA ≥ 157°, LTI < 14°, bump ≥ 5 mm; Dejour 2025). Dejour 3.0 byla validována především diagnosticky (OPI vs. kontroly), nikoliv jako prediktor přínosu trochleoplastiky. Prognóza izolované MPFL: Dejour B/D s bumpem OR 3,28 (Dandu 2025), pozitivní J-sign OR 3,04 (PMID 33954219).',
    sourceTypeSummaryCs:
      'Diagnostická validace (Dejour 2025 v3.0) + komparativní/observační metaanalýzy (Aljadaan 2025, Dandu 2025, Huntington 2020) + PMID 33954219',
    consensusStatusCs: 'Významná role J-signu při posouzení maltrackingu a selhání MPFLR; bez automatické trochleoplastiky',
    engineRuleApplicationCs:
      'Dejour A–D a 3.0 se nepřevádějí; klasifikace 3.0 nepredikuje přínos trochleoplastiky bez korelace s výrazným J-signem a stavem chrupavky.',
    evidenceIds: [
      'dejour_2025_mri_v3',
      'huntington_2020_recurrence',
      'dandu_2025_mpfl_failure',
      'pmid_33954219_jsign',
      'aljadaan_2025_trochleoplasty',
      'dejour_2007_dysplasia',
    ],
  },
  {
    id: 'kb_torsion_dfo',
    parameterCs: 'Rotační malalignita (anteverze femuru / zevní torze tibie)',
    verifiedThresholdCs:
      'Observační hranice pro derotační DFO 20–30° anteverze femuru dle metodiky (Klasan 2024); zevní torze tibie > 35–40° (Dickschas 2017). Chybí RCT validace prahů.',
    sourceTypeSummaryCs:
      'Observační systematický přehled (Klasan 2024) + kazuistické série (Dickschas 2017) + konsenzus (Dejour 2025)',
    consensusStatusCs: 'Observační shoda na významu torze, vysoká heterogenita úhlového cut-offu',
    engineRuleApplicationCs:
      'PFTP odděluje prognostiku selhání MPFL od indikace derotace: vyžaduje korelaci s klinickým maltrackingem/chůzí, metodikou CT a poměrem rizika pakloubu vs. očekávaného funkčního přínosu.',
    evidenceIds: ['klasan_2024_dfo', 'dickschas_2017_torsion', 'dejour_2025_current'],
  },
  {
    id: 'kb_open_physis',
    parameterCs: 'Otevřené růstové ploténky (pediatrický / adolescentní pacient)',
    verifiedThresholdCs:
      'Fyze šetřící epifyzární MPFL rekonstrukce je bezpečná bez ohledu na typ štěpu; kostní TTO a trochleoplastika kontraindikovány.',
    sourceTypeSummaryCs:
      'Primární studie (Nelitz 2013) + Systematický přehled (Doyle 2025) + Konsenzus (ESSKA 2024 Part 2)',
    consensusStatusCs: 'Silná shoda',
    engineRuleApplicationCs:
      'Při otevřených fýzách engine automaticky nahrazuje standardní MPFL fyze šetřící modifikací a blokuje TTO i trochleoplastiku.',
    evidenceIds: ['nelitz_2013_pediatric', 'doyle_2025_pediatric_mpfl', 'esska_2024_part2'],
  },
];
