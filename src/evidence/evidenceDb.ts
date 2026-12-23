import { EvidenceEntry } from '../models/clinical';

export const EVIDENCE_DATABASE: Record<string, EvidenceEntry> = {
  // === 1. PRIMÁRNÍ ZDROJE ZADANÉ PRO ZNALOSTNÍ ZÁKLADNU ===
  esska_2024_part1: {
    id: 'esska_2024_part1',
    title: 'Management of first-time patellar dislocation: The ESSKA 2024 formal consensus—Part 1',
    authors: 'Blønd L, Dirisamer F, et al. (ESSKA Formal Consensus)',
    journal: 'Knee Surgery, Sports Traumatology, Arthroscopy',
    year: 2025,
    sourceType: 'expert_consensus',
    evidenceLevel: 'V',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'classification',
    doi: '10.1002/ksa.12620',
    url: 'https://doi.org/10.1002/ksa.12620',
    pmidOrDoi: 'DOI: 10.1002/ksa.12620',
    verifiedFindingsCs:
      'Formální evropský konsenzus ESSKA zaměřený na iniciální klinické vyšetření, standardizovanou RTG/MRI diagnostiku a hodnocení anatomických rizikových faktorů u první luxace pately (FTPD). Doporučuje standardní RTG a MRI k posouzení ruptury MPFL, chrupavky a predisponujících faktorů; při podezření na osovou či torzní odchylku doplnit rozšířené zobrazení.',
    engineInterpretationCs:
      'V PFTP řídí sekci doporučeného doplnění diagnostiky: při akutním hemartru vyžaduje MRI k vyloučení osteochondrální léze a při klinickém podezření na torzi či valgozitu indikuje CT torzní profil nebo dlouhý snímek DK.',
    methodologicalNoteCs:
      'Jde o formální expertní konsenzus (nikoli primární observační studii ani metaanalýzu). Stanovuje standard diagnostického postupu, nikoli nové primární statistické prahy.',
    keyThresholdOrFinding:
      'Standardizované diagnostické schéma u FTPD: RTG + MRI (MPFL, chrupavka, dysplazie, výška pately, TT-TG) a cílené CT/dlouhá osa při suspektní malalignitě.',
    clinicalImplicationCs:
      'Zamezuje podhodnocení skrytých osteochondrálních poranění a anatomických driverů při první epizodě luxace.',
  },

  esska_2024_part2: {
    id: 'esska_2024_part2',
    title: 'Management of first-time patellar dislocation: The ESSKA 2024 formal consensus—Part 2',
    authors: 'Balcarek P, Blønd L, Beaufils P, et al. (ESSKA Formal Consensus)',
    journal: 'Knee Surgery, Sports Traumatology, Arthroscopy',
    year: 2025,
    sourceType: 'expert_consensus',
    evidenceLevel: 'V',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'conservative',
    doi: '10.1002/ksa.12637',
    url: 'https://doi.org/10.1002/ksa.12637',
    pmidOrDoi: 'DOI: 10.1002/ksa.12637',
    verifiedFindingsCs:
      'Část 2 formálního konsenzu ESSKA uvádí: (1) Ortézování (bracing) nepřináší jasný dlouhodobý benefit v prevenci recidivy po první luxaci; zásadní a povinná je strukturovaná fyzioterapie. (2) Při indikaci stabilizace mediálních struktur je rekonstrukce MPFL preferována před prostou suturou/reparací. (3) Současné chondrální nebo osteochondrální defekty ≥ 1 cm² v kontaktní zóně PF kloubu mají být refixovány či rekonstruovány místo prosté exstirpace (pokud není nutný akutní výkon, lze i odloženě). (4) Přidání kostní korekce snižuje riziko selhání u výrazných odchylek, ale přesné univerzální numerické prahy zůstávají předmětem debaty.',
    engineInterpretationCs:
      'PFTP přebírá zásadu neindikovat rutinně dlouhodobou imobilizaci ortézou po první luxaci, preferuje rekonstrukci MPFL před prostou suturou a u dislokovaného/většího OCF defektu (≥ 1 cm² nebo zátěžová zóna) indikuje refixaci/rekonstrukci. Prahové hodnoty pro kostní výkony PFTP transparentně odlišuje jako operační pravidla opřená o primární studie.',
    methodologicalNoteCs:
      'Expertní konsenzus výslovně konstatuje, že přesné prahy pro přidání kostních výkonů nejsou dosud jednotně uzavřeny; konsenzus tedy nenahrazuje primární predikční studie (např. Balcarek 2014).',
    keyThresholdOrFinding:
      'Ortéza bez jasného dlouhodobého benefitu · strukturovaná RHB nutná · MPFL rekonstrukce > sutura · OCF/defekt ≥ 1 cm² v kontaktní zóně k refixaci či obnově.',
    clinicalImplicationCs:
      'Zabraňuje zbytečné dlouhé fixaci kolene u první luxace a vymezuje jasnou hranici pro záchranu chrupavky.',
  },

  dejour_2025_current: {
    id: 'dejour_2025_current',
    title: 'Patellar instability: current approach',
    authors: 'Dejour DH, Mazy D, Pineda T, Cance N, Dan MJ, Giovannetti de Sanctis E',
    journal: 'EFORT Open Reviews (10, 378–387)',
    year: 2025,
    sourceType: 'narrative_review',
    evidenceLevel: 'V',
    verificationScope: 'open_access_summary',
    domain: 'classification',
    doi: '10.1530/EOR-2025-0051',
    pmcid: 'PMC12139600',
    url: 'https://doi.org/10.1530/EOR-2025-0051',
    pmidOrDoi: 'DOI: 10.1530/EOR-2025-0051 · PMCID: PMC12139600',
    verifiedFindingsCs:
      'Aktuální souhrn lyonské školy rozděluje patelofemorální poruchy na objektivní patelární instabilitu (OPI), potenciální instabilitu (PPI) a bolestivý patelární syndrom (PPS); při hypo-/aplazii pately doporučuje genetické vyšetření (nail-patella, small patella syndrom). Uvádí tři hlavní faktory (dysplazie trochley, patella alta, TT-TG), přičemž patelární tilt řadí mezi sekundární důsledky (o prodloužení LR rozhoduje negativní medial tilt test). V MRI protokolu zmiňuje prahy PHI > 1,16, SPE < 0,38, CTO (pozitivní) a TGA (> 11°), MRI TT-TG > 14 mm a u valgu preferuje laterální open-wedge DFO před mediální dlahou k ochraně tunelu MPFL. Popisuje též automatickou medializaci o ~4 mm při čisté distalizaci TTO a změnu TT-TG o ~0,6 mm na 1° supratuberkulární derotace tibie.',
    engineInterpretationCs:
      'V PFTP strukturuje dělení pacientů na objektivní instabilitu vs. izolovaný bolestivý syndrom (kde MPFL neindikujeme) a řadí patelární tilt mezi pomocné ukazatele (k posouzení kontraktury LR, nikoli jako samostatnou indikaci operace). Doplňkové chirurgicko-biomechanické detaily (4 mm medializace při distalizaci, preference LOWDFO u MPFL, −0,6 mm/° u derotace tibie) jsou zahrnuty v technických poznámkách výkonů, aniž by expertní prahy Level V (SPE < 0,38 či engagement distalizace u Dejour v3.0 typu 2) automaticky nahrazovaly přísnější data z metaanalýz.',
    methodologicalNoteCs:
      'Instructional Lecture / expertní přehled jedné školy (Level V); uvádí jednotný MRI protokol jednoho centra (v textu str. 5 drobná nekonzistence SA 150° vs. 157° v definici typů), nikoli srovnávací RCT či metaanalýzu.',
    keyThresholdOrFinding:
      'OPI vs. PPI vs. PPS · MRI PHI > 1,16, SPE < 0,38, TT-TG > 14 mm, CTO/TGA · LOWDFO u MPFL · čistá distalizace TTO medializuje o ~4 mm.',
    clinicalImplicationCs:
      'Chrání před stabilizační operací u izolované bolesti bez instability a zpřesňuje technickou koordinaci osteotomií s rekonstrukcí MPFL.',
  },

  dejour_2025_mri_v3: {
    id: 'dejour_2025_mri_v3',
    title:
      'Adapting the Dejour classification of trochlear dysplasia from qualitative radiograph- and CT-based assessments to quantitative MRI-based measurements',
    authors:
      'Dejour DH, Giovannetti de Sanctis E, Müller JH, Deroche E, Pineda T, Guarino A, Toanen C',
    journal: 'Knee Surgery, Sports Traumatology, Arthroscopy',
    year: 2025,
    sourceType: 'primary_study',
    evidenceLevel: 'III',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'classification',
    doi: '10.1002/ksa.12539',
    url: 'https://doi.org/10.1002/ksa.12539',
    pmidOrDoi: 'DOI: 10.1002/ksa.12539',
    verifiedFindingsCs:
      'Primární diagnostická studie převádějící kvalitativní Dejourovu klasifikaci A–D na kvantitativní MRI měření (Dejour 3.0). Pomocí MPR MRI a regresních stromů na kohortách OPI vs. kontroly stanovila prahy: úhel sulku ≥ 157°, laterální trochleární inklinace (LTI) < 14° a centrální prominence (trochleární bump / supratrochleární ostruha) ≥ 5 mm (kombinace SA ≥ 157° NEBO LTI < 14° dosáhla 87% senzitivity pro rozlišení OPI oproti kontrolám). Klasifikace byla validována především diagnosticky, nikoliv prospektivně či komparativně jako prediktor klinického přínosu trochleoplastiky.',
    engineInterpretationCs:
      'PFTP striktně rozlišuje klasickou kvalitativní klasifikaci Dejour A–D a kvantitativní MRI klasifikaci Dejour 3.0 bez automatického převodu mezi nimi. Dejour 3.0 typ 3 či bump ≥ 5 mm zvyšují podezření na selhání izolovaného MPFL, avšak samy o sobě nepředpovídají benefit trochleoplastiky bez korelace s J-signem a stavem chrupavky.',
    methodologicalNoteCs:
      'Diagnostická studie případ–kontrola (OPI vs. kontroly); prahy vyžadují standardizované MPR řezy MRI. Nebyla validována jako prediktor chirurgického benefitu trochleoplastiky.',
    keyThresholdOrFinding:
      'MRI Dejour 3.0 (diagnostická validace): úhel sulku ≥ 157° nebo LTI < 14° (87% senzitivita pro OPI); centrální bump ≥ 5 mm.',
    clinicalImplicationCs:
      'Zvyšuje objektivitu MRI popisu dysplazie oproti typům A–D, ale nesmí být používána jako samostatný prediktor indikace trochleoplastiky.',
  },

  dejour_2021_guidelines: {
    id: 'dejour_2021_guidelines',
    title: 'Updated treatment guidelines for patellar instability: "un menu à la carte"',
    authors: 'Dejour DH, Mesnard G, Giovannetti de Sanctis E',
    journal: 'Journal of Experimental Orthopaedics',
    year: 2021,
    sourceType: 'expert_consensus',
    evidenceLevel: 'V',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'tto',
    doi: '10.1186/s40634-021-00430-2',
    url: 'https://doi.org/10.1186/s40634-021-00430-2',
    pmidOrDoi: 'DOI: 10.1186/s40634-021-00430-2',
    verifiedFindingsCs:
      'Aktualizovaná doporučení lyonské školy zdůrazňují rozdíl prahů podle modality: patologické TT-TG na CT je > 20 mm (cíl korekce 10–15 mm), zatímco na MRI (chrupavčité a šlachové orientační body) je patologické již > 13–14 mm (cíl 8–13 mm). Patella alta je definována CDI > 1,2 (a/nebo SPE < 0,45) s indikací distalizace TT k cílovému CDI ~1,0.',
    engineInterpretationCs:
      'PFTP rozlišuje modalitu měření TT-TG (CT vs. MRI): při volbě CT uplatňuje pro indikaci TTO práh ≥ 20 mm, při volbě MRI upozorňuje na patologickou lateralizaci již od ≥ 15 mm (v souladu s prahem > 13–14 mm), přičemž finální indikaci TTO vždy konfrontuje s TT-PCL a torzí.',
    methodologicalNoteCs:
      'Jde o expertní léčebný algoritmus jednoho vedoucího centra (nikoli randomizovanou studii). Prahová hodnota MRI > 13–14 mm se mezi různými MRI protokoly mírně liší.',
    keyThresholdOrFinding:
      'CT TT-TG > 20 mm vs. MRI TT-TG > 13–14 mm; CDI > 1,2 pro patella alta; cílená korekce každého přítomného faktoru.',
    clinicalImplicationCs:
      'Zabraňuje podcenění lateralizace TT při měření pouze na MRI, kde jsou naměřené milimetry systematicky nižší než na CT.',
  },

  white_2021_radiologic: {
    id: 'white_2021_radiologic',
    title:
      'Radiologic Measurements in the Assessment of Patellar Instability: A Systematic Review and Meta-analysis',
    authors:
      'White AE, Otlans PT, Horan DP, Calem DB, Emper WD, Freedman KB, Tjoumakaris FP',
    journal: 'Orthopaedic Journal of Sports Medicine',
    year: 2021,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'II',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'classification',
    doi: '10.1177/2325967121993179',
    url: 'https://doi.org/10.1177/2325967121993179',
    pmidOrDoi: 'DOI: 10.1177/2325967121993179',
    verifiedFindingsCs:
      'Systematický přehled a metaanalýza 96 studií (7 912 pacientů, 106 unikátních radiologických metrik). Nejpoužívanější metrikou bylo TT-TG (59 studií), následované indexy výšky pately (Insall-Salvati a Caton-Deschamps). TT-TG, TT-PCL a Insall-Salvati vykazovaly vysokou reprodukovatelnost a reliabilitu, zatímco řada méně standardizovaných metrik měla vysokou variabilitu mezi modalitami a měřeními.',
    engineInterpretationCs:
      'Odůvodňuje, proč PFTP staví jádro vstupních polí na vysoce spolehlivých a standardizovaných parametrech (TT-TG, TT-PCL, Caton-Deschampsův index, patelární tilt) místo desítek experimentálních indexů.',
    methodologicalNoteCs:
      'Silný systematický přehled reliability a prevalence metrik; nehodnotí však přímo účinnost konkrétních operačních výkonů z hlediska RCT.',
    keyThresholdOrFinding:
      '96 studií (7 912 pacientů): TT-TG, TT-PCL a indexy výšky pately mají nejvyšší reprodukovatelnost napříč literaturou.',
    clinicalImplicationCs:
      'Podporuje použití omezeného souboru spolehlivých měření v každodenní ortopedické ambulanci.',
  },

  barbosa_2023_imaging: {
    id: 'barbosa_2023_imaging',
    title: 'Imaging evaluation of patellofemoral joint instability: a review',
    authors: 'Barbosa RM, Vieira da Silva M, Macedo CS, Santos CP',
    journal: 'Knee Surgery & Related Research',
    year: 2023,
    sourceType: 'narrative_review',
    evidenceLevel: 'V',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'classification',
    doi: '10.1186/s43019-023-00180-8',
    url: 'https://doi.org/10.1186/s43019-023-00180-8',
    pmidOrDoi: 'DOI: 10.1186/s43019-023-00180-8',
    verifiedFindingsCs:
      'Přehledový článek strukturující zobrazovací parametry u patelofemorální instability napříč RTG, CT a MRI: Caton-Deschampsův index (> ~1,2 pro patella alta), TT-TG (hranice 15–20 mm ukazující na malalignitu) a laterální trochleární inklinace LTI (hodnoty < 11° svědčí pro oploštělou dysplastickou laterální facetu). Upozorňuje na historickou nejednotnost metodik měření.',
    engineInterpretationCs:
      'Slouží v PFTP jako orientační referenční rámec pro sjednocení RTG/CT/MRI indexů (včetně LTI < 11° jako výrazného znaku oploštění laterální facety vedle prahu < 14° dle Dejoura v3.0).',
    methodologicalNoteCs:
      'Přehledový článek (review); sumarizuje publikované hranice, nikoli původní komparativní data.',
    keyThresholdOrFinding:
      'Strukturovaný přehled CDI (> 1,2), TT-TG (15–20 mm) a LTI (< 11°) napříč zobrazovacími modalitami.',
    clinicalImplicationCs:
      'Usnadňuje rychlou orientaci lékařům v předatestační přípravě při interpretaci radiologických popisů.',
  },

  dandu_2025_mpfl_failure: {
    id: 'dandu_2025_mpfl_failure',
    title:
      'The Presence of a Trochlear Bump and Patella Alta May Predict the Risk of Recurrent Instability After Isolated Medial Patellofemoral Ligament Reconstruction',
    authors: 'Dandu N, Elias TJ, Hevesi M, Trasolini NA, Zavras AG, Haneberg E, Yanke AB',
    journal: 'The American Journal of Sports Medicine',
    year: 2025,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'III',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'mpfl',
    doi: '10.1177/03635465241266594',
    url: 'https://doi.org/10.1177/03635465241266594',
    pmidOrDoi: 'DOI: 10.1177/03635465241266594',
    verifiedFindingsCs:
      'Systematický přehled a metaanalýza hodnotící rizikové faktory recidivy po IZOLOVANÉ rekonstrukci MPFL. Statisticky významnými prediktory selhání izolovaného MPFL byly: Dejour B nebo D s trochleárním bumpem (OR 3,28) a patella alta s CDI > 1,3 (OR 2,72). Naproti tomu vzdálenost TT–TG nebyla v této metaanalýze statisticky významným prediktorem recidivy po izolované rekonstrukci MPFL.',
    engineInterpretationCs:
      'V kohortě izolované rekonstrukce MPFL vedou nálezy Dejour B nebo D s bumpem (OR 3,28) a CDI > 1,3 (OR 2,72) k důkladnějšímu posouzení potřeby kombinované korekce, nikoliv však k její automatické indikaci. Zvýšené TT–TG samo o sobě v metaanalýze nepredikovalo selhání izolovaného MPFL. Jednotlivé hodnoty OR nelze sčítat, násobit ani interpretovat jako absolutní pravděpodobnost selhání.',
    methodologicalNoteCs:
      'Metaanalýza převážně retrospektivních a kohortových studií (Level III–IV); heterogenita definic „trochlear bump“ a prahů mezi zahrnutými studiemi. OR udává relativní poměr šancí v publikovaném souboru, nikoli individuální procentuální riziko.',
    keyThresholdOrFinding:
      'Selhání izolovaného MPFL: Dejour B nebo D s trochleárním bumpem OR 3,28; CDI > 1,3 OR 2,72; TT–TG bez statisticky významné predikce recidivy.',
    clinicalImplicationCs:
      'Podporuje důkladné zvážení potřeby kombinované korekce u bumpu či CDI > 1,3 bez automatického vynucení kostní operace a bez nadhodnocování izolovaného TT–TG u MPFL.',
  },

  huntington_2020_recurrence: {
    id: 'huntington_2020_recurrence',
    title:
      'Factors Associated With an Increased Risk of Recurrence After a First-Time Patellar Dislocation: A Systematic Review and Meta-analysis',
    authors: 'Huntington LS, Webster KE, Devitt BM, Scanlon JP, Feller JA',
    journal: 'The American Journal of Sports Medicine',
    year: 2020,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'III',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'risk_stratification',
    doi: '10.1177/0363546519888467',
    url: 'https://doi.org/10.1177/0363546519888467',
    pmidOrDoi: 'DOI: 10.1177/0363546519888467',
    verifiedFindingsCs:
      'Metaanalýza 17 studií hodnotící faktory asociované s recidivou po PRVNÍ luxaci pately: trochleární dysplazie (OR 4,15), zvýšené TT–TG (OR 2,87), otevřené růstové ploténky (OR 2,72), mladší věk (OR 2,61) a patella alta (OR 2,38).',
    engineInterpretationCs:
      'PFTP uvádí tato odds ratios výhradně pro prognostickou informaci v kohortě PRVNÍ luxace pately. Hodnoty OR nelze interpretovat jako absolutní pravděpodobnost reluxace, nesmí se sčítat ani násobit pro individuální předpověď a nesmí se automaticky přenášet do indikace časné ani kombinované operace.',
    methodologicalNoteCs:
      'Metaanalýza 17 studií v populaci po 1. luxaci; odds ratio vyjadřuje relativní asociaci na úrovni jednotlivých faktorů, nikoli absolutní riziko ani kauzální indikaci chirurgie.',
    keyThresholdOrFinding:
      'Po 1. luxaci (17 studií): trochleární dysplazie OR 4,15; zvýšené TT–TG OR 2,87; otevřené fýzy OR 2,72; mladší věk OR 2,61; patella alta OR 2,38.',
    clinicalImplicationCs:
      'Zpřesňuje stratifikaci prognostických faktorů recidivy po 1. luxaci při zachování sdíleného klinického rozhodování.',
  },

  pmid_33954219_jsign: {
    id: 'pmid_33954219_jsign',
    title:
      'Clinical Outcomes and Prognostic Factors in Patients With Recurrent Patellar Lateral Dislocation Treated With Isolated Medial Patellofemoral Ligament Reconstruction: A Retrospective Single-Center Analysis',
    authors: 'Zhao Z, Wang Y, Li J, Wang H, Bai X, Wang Q, Li Z',
    journal: 'Orthopaedic Journal of Sports Medicine',
    year: 2021,
    sourceType: 'primary_study',
    evidenceLevel: 'IV',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'mpfl',
    doi: '10.1177/2325967121995803',
    pmid: '33954219',
    pmcid: 'PMC8044575',
    url: 'https://pubmed.ncbi.nlm.nih.gov/33954219/',
    pmidOrDoi: 'PMID: 33954219 · PMCID: PMC8044575 · DOI: 10.1177/2325967121995803',
    verifiedFindingsCs:
      'Retrospektivní klinická studie u pacientů s recidivující laterální luxací pately po izolované rekonstrukci MPFL. Pozitivní preoperační J-sign byl nezávislým prognostickým prediktorem selhání izolované rekonstrukce MPFL (OR 3,04).',
    engineInterpretationCs:
      'V hodnocení vhodnosti izolované rekonstrukce MPFL vede pozitivní preoperační J-sign (OR 3,04) – stejně jako CDI > 1,3 či dysplazie s bumpem – k důkladnějšímu posouzení potřeby kombinované korekce, nikoliv však k její automatické indikaci. OR se nesčítá, nenásobí ani nepřevádí na absolutní pravděpodobnost.',
    methodologicalNoteCs:
      'Retrospektivní jednocentrická studie (Level IV) v kohortě izolovaných rekonstrukcí MPFL; neprokazuje univerzální nutnost kostního výkonu u každého pozitivního J-signu.',
    keyThresholdOrFinding:
      'Pozitivní preoperační J-sign = nezávislý prediktor selhání izolované rekonstrukce MPFL (OR 3,04).',
    clinicalImplicationCs:
      'Zdůrazňuje klinický význam preoperačního J-signu při posuzování dostatečnosti izolované rekonstrukce MPFL.',
  },

  // === 2. KVALITNÍ STARŠÍ KLASICKÉ PRIMÁRNÍ STUDIE (ZACHOVANÁ KVALITA DŮKAZŮ) ===
  dejour_1994: {
    id: 'dejour_1994',
    title: 'Factors of patellar instability: an anatomic radiographic study',
    authors: 'Dejour H, Walch G, Nove-Josserand L, Guier C',
    journal: 'Knee Surgery, Sports Traumatology, Arthroscopy',
    year: 1994,
    sourceType: 'primary_study',
    evidenceLevel: 'III',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'classification',
    doi: '10.1007/BF01552649',
    pmid: '7584171',
    url: 'https://doi.org/10.1007/BF01552649',
    pmidOrDoi: 'PMID: 7584171 · DOI: 10.1007/BF01552649',
    verifiedFindingsCs:
      'Základní primární radiograficko-CT studie porovnávající 143 kolen s objektivní patelární instabilitou proti kontrolám. Identifikovala 4 klíčové faktory: trochleární dysplazii (85 % případů), patelární tilt > 20° v extenzi na CT (83 %), zvýšené TT-TG ≥ 20 mm (56 %) a patella alta CDI ≥ 1,2 (24 %).',
    engineInterpretationCs:
      'Zůstává páteřním primárním zdrojem prahu CT TT-TG ≥ 20 mm a součtu 4 Dejourových faktorů v PFTP; novější narativní přehledy tento primární soubor nenahrazují.',
    methodologicalNoteCs:
      'Historicky zásadní komparativní kohortová studie; měření TT-TG bylo prováděno na CT (proto se práh ≥ 20 mm liší od MRI prahů).',
    keyThresholdOrFinding:
      'Trochleární dysplazie (85 %), CT patelární tilt > 20° (83 %), CT TT-TG ≥ 20 mm (56 %), CDI ≥ 1,2 (24 %).',
    clinicalImplicationCs:
      'Základ konceptu cílené korekce kostních odchylek („menu à la carte“).',
  },

  balcarek_2014_piss: {
    id: 'balcarek_2014_piss',
    title: 'Which patellae are likely to redislocate?',
    authors:
      'Balcarek P, Oberthür S, Hopfensitz S, Frosch S, Walde TA, Wachowski MM, Schüttrumpf JP, Stürmer KM',
    journal: 'Knee Surgery, Sports Traumatology, Arthroscopy',
    year: 2014,
    sourceType: 'primary_study',
    evidenceLevel: 'II',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'risk_stratification',
    doi: '10.1007/s00167-013-2650-5',
    pmid: '24005331',
    url: 'https://doi.org/10.1007/s00167-013-2650-5',
    pmidOrDoi: 'PMID: 24005331 · DOI: 10.1007/s00167-013-2650-5',
    verifiedFindingsCs:
      'Primární studie validující Patellar Instability Severity Score (PISS, 0–7 bodů): věk ≤ 16 let (1 b.), bilaterální instabilita (1 b.), lehká dysplazie trochley (1 b.) / těžká dysplazie (2 b.), patella alta CDI > 1,2 (1 b.), TT-TG > 16 mm (1 b.), patelární tilt > 20° (1 b.). Pacienti se skóre ≥ 4 měli téměř 5násobně vyšší riziko reluxace při konzervativní léčbě než pacienti s PISS ≤ 3.',
    engineInterpretationCs:
      'PFTP počítá PISS přesně dle originálních vah Balcareka et al. (2014) a při první luxaci bez OCF s PISS ≥ 4 doporučuje zvážit časnou operační stabilizaci.',
    methodologicalNoteCs:
      'Vysoce kvalitní primární prognostická studie; pro bodování PISS zachováváme originální práh TT-TG > 16 mm bez ohledu na novější přehledy.',
    keyThresholdOrFinding:
      'PISS skóre 0–7 bodů; PISS ≥ 4 znamená ~5× vyšší pravděpodobnost recidivy po konzervativní léčbě.',
    clinicalImplicationCs:
      'Nejpraktičtější validovaný skórovací nástroj pro rozhodování po první luxaci pately.',
  },

  seitlinger_2012_ttpcl: {
    id: 'seitlinger_2012_ttpcl',
    title:
      'Tibial Tubercle–Posterior Cruciate Ligament Distance: A New Measurement to Define the Position of the Tibial Tubercle in Patients With Patellar Dislocation',
    authors: 'Seitlinger G, Scheurecker G, Högler R, Labey L, Innocenti B, Hofmann S',
    journal: 'The American Journal of Sports Medicine',
    year: 2012,
    sourceType: 'primary_study',
    evidenceLevel: 'III',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'classification',
    doi: '10.1177/0363546512438762',
    pmid: '22415209',
    url: 'https://doi.org/10.1177/0363546512438762',
    pmidOrDoi: 'PMID: 22415209 · DOI: 10.1177/0363546512438762',
    verifiedFindingsCs:
      'Primární měřicí studie zavádějící vzdálenost TT-PCL (od středu úponu lig. patellae k mediálnímu okraji PCL na tibii), nezávislou na tvaru trochley i femorotibiální rotaci. Navržený patologický práh > 24 mm pro izolovanou lateralizaci tuberositas tibiae.',
    engineInterpretationCs:
      'Pokud je TT-TG zvýšené (≥ 20 mm), ale TT-PCL je v normě (< 21 mm), engine označí medializaci TTO jako podmíněnou a doporučí předoperační vyloučení torzní vady či vlivu rotace kolene.',
    methodologicalNoteCs:
      'Původní primární validační studie; literatura následně používá hraniční zónu 21–24 mm pro odlišení pravé lateralizace TT.',
    keyThresholdOrFinding:
      'TT-PCL > 24 mm potvrzuje izolovanou lateralizaci TT nezávisle na dysplazii trochley a rotaci kolene.',
    clinicalImplicationCs:
      'Chrání před neindikovanou medializací TT tam, kde je TT-TG falešně zvýšené rotací kloubu.',
  },

  fulkerson_1990_amz: {
    id: 'fulkerson_1990_amz',
    title: 'Anteromedial tibial tubercle transfer without bone graft',
    authors: 'Fulkerson JP, Becker GJ, Meaney JA, Miranda M, Folcik MA',
    journal: 'The American Journal of Sports Medicine',
    year: 1990,
    sourceType: 'primary_study',
    evidenceLevel: 'IV',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'tto',
    doi: '10.1177/036354659001800508',
    pmid: '2252090',
    url: 'https://doi.org/10.1177/036354659001800508',
    pmidOrDoi: 'PMID: 2252090 · DOI: 10.1177/036354659001800508',
    verifiedFindingsCs:
      'Klasická primární série popisující šikmou anteromedializační osteotomii tuberositas tibiae bez kostního štěpu, umožňující současnou medializaci i ventrální posun a odlehčení laterální/distální patelofemorální plochy.',
    engineInterpretationCs:
      'Při indikované medializaci TT (vysoké TT-TG) a současné fokální chondropatii (ICRS II–IV) engine preferuje Fulkersonovu AMZ před čistou medializací dle Elmslie-Trillat.',
    methodologicalNoteCs:
      'Klasická původní kazuistická série (Level IV) bez kontrolní skupiny, avšak biomechanicky a chirurgicky dosud nepřekonaný standard techniky AMZ.',
    keyThresholdOrFinding:
      'Šikmá osteotomie TT s anteromedializací odlehčuje laterální a distální facetu pately při současném maltrackingu.',
    clinicalImplicationCs:
      'Rozhoduje o volbě techniky TTO při koexistující chondropatii.',
  },

  nelitz_2013_pediatric: {
    id: 'nelitz_2013_pediatric',
    title:
      'Anatomic reconstruction of the medial patellofemoral ligament in children and adolescents with open growth plates: surgical technique and clinical outcome',
    authors: 'Nelitz M, Dreyer M, Lippacher S',
    journal: 'The American Journal of Sports Medicine',
    year: 2013,
    sourceType: 'primary_study',
    evidenceLevel: 'IV',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'pediatric',
    doi: '10.1177/0363546512463683',
    pmid: '23111806',
    url: 'https://doi.org/10.1177/0363546512463683',
    pmidOrDoi: 'PMID: 23111806 · DOI: 10.1177/0363546512463683',
    verifiedFindingsCs:
      'Primární prospektivní klinická série 21 skeletálně nezralých pacientů s fyze šetřící anatomickou rekonstrukcí MPFL (femorální fixace distálně od distální femorální fýzy pod skiaskopií). Prokázala výbornou stabilitu bez poruchy růstu.',
    engineInterpretationCs:
      'Při otevřených růstových ploténkách PFTP blokuje kostní TTO i trochleoplastiku a jako základní stabilizační výkon vybírá fyze šetřící MPFL rekonstrukci.',
    methodologicalNoteCs:
      'Malá monocentrická série (n = 21), ale zásadní technický důkaz bezpečnosti epifyzárního femorálního tunelu u otevřených fýz.',
    keyThresholdOrFinding:
      'Femorální úpon striktně distálně od distální femorální fýzy chrání před epifyzeodézou u rostoucího skeletu.',
    clinicalImplicationCs:
      'Bezpečnostní pojistka pro dětské a adolescentní pacienty.',
  },

  dejour_2007_dysplasia: {
    id: 'dejour_2007_dysplasia',
    title: 'Osteotomies in patello-femoral instabilities',
    authors: 'Dejour D, Le Coultre B',
    journal: 'Sports Medicine and Arthroscopy Review',
    year: 2007,
    sourceType: 'narrative_review',
    evidenceLevel: 'V',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'trochleoplasty',
    doi: '10.1097/JSA.0b013e31803035ae',
    pmid: '17353841',
    url: 'https://doi.org/10.1097/JSA.0b013e31803035ae',
    pmidOrDoi: 'PMID: 17353841 · DOI: 10.1097/JSA.0b013e31803035ae',
    verifiedFindingsCs:
      'Klasický přehled vymezující 4 typy trochleární dysplazie (A–D) a racionální indikaci prohlubující trochleoplastiky u typů B a D s prominující supratrochleární ostruhou, nikoli u prostého mělkého sulku typu A.',
    engineInterpretationCs:
      'PFTP kontraindikuje trochleoplastiku u Dejour typu A a indikuje její zvážení primárně u typů B a D (či refrakterního typu C) při uzavřených fýzách.',
    methodologicalNoteCs:
      'Expertní přehledový článek; technická indikace je doplněna novějšími metaanalýzami (Aljadaan 2025) a MRI prahy (Dejour 2025 v3.0).',
    keyThresholdOrFinding:
      'Dejour typy B a D (prominence/cliff) k prohlubující trochleoplastice; typ A bez indikace trochleoplastiky.',
    clinicalImplicationCs:
      'Zabraňuje nadbytečné trochleoplastice u lehké dysplazie typu A.',
  },

  dickschas_2017_torsion: {
    id: 'dickschas_2017_torsion',
    title: 'Torsional osteotomies of the tibia in patellofemoral dysbalance',
    authors: 'Dickschas J, Tassika A, Lutter C, Harrer J, Strecker W',
    journal: 'Archives of Orthopaedic and Trauma Surgery',
    year: 2017,
    sourceType: 'primary_study',
    evidenceLevel: 'IV',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'osteotomy',
    doi: '10.1007/s00402-016-2599-1',
    pmid: '28004177',
    url: 'https://doi.org/10.1007/s00402-016-2599-1',
    pmidOrDoi: 'PMID: 28004177 · DOI: 10.1007/s00402-016-2599-1',
    verifiedFindingsCs:
      'Primární klinická kohorta prokazující výrazné zlepšení stability a bolesti po vnitřně-derotační osteotomii tibie u pacientů s patologicky zvýšenou zevní tibiální torzí.',
    engineInterpretationCs:
      'Při zevní torzi tibie > 35° (zejména ≥ 40°) engine zařazuje vnitřně-derotační osteotomii tibie do zvažovaného operačního plánu.',
    methodologicalNoteCs:
      'Retrospektivní série (Level IV); přesné mezní hodnoty tibiální torze se napříč pracovišti mírně liší (35–40°).',
    keyThresholdOrFinding:
      'Korekce patologické zevní tibiální torze derotační osteotomií snižuje dynamický laterální vektor na patelu.',
    clinicalImplicationCs:
      'Řeší tibiální příčinu rotační malalignity, kterou izolované MPFL ani TTO neodstraní.',
  },

  // === 3. NOVĚJŠÍ SYSTEMATICKÉ PŘEHLEDY A METAANALÝZY (DOPLNĚNÍ K AKTUÁLNÍMU DATU) ===
  aljadaan_2025_trochleoplasty: {
    id: 'aljadaan_2025_trochleoplasty',
    title:
      'Outcomes of Surgical Interventions for Patellofemoral Instability in the Presence of Trochlear Dysplasia: A Systematic Review and Meta-analysis',
    authors: 'Aljadaan BM, et al.',
    journal: 'The American Journal of Sports Medicine',
    year: 2025,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'III',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'trochleoplasty',
    doi: '10.1177/03635465241252805',
    url: 'https://doi.org/10.1177/03635465241252805',
    pmidOrDoi: 'DOI: 10.1177/03635465241252805',
    verifiedFindingsCs:
      'Systematický přehled a metaanalýza hodnotící tři strategie u instability s trochleární dysplazií: izolované MPFLR, izolovanou trochleoplastiku a kombinaci MPFLR + trochleoplastika. U těžké dysplazie kombinovaný přístup snižuje reziduální instabilitu oproti izolovaným výkonům, přičemž trochleoplastika bez současné stabilizace MPFL má vyšší riziko přetrvávající instability.',
    engineInterpretationCs:
      'V PFTP je prohlubující trochleoplastika vždy kombinována se současnou rekonstrukcí MPFL (nikdy jako izolovaný výkon) a není indikována při pokročilé PF artróze.',
    methodologicalNoteCs:
      'Metaanalýza převážně ne-randomizovaných studií; vysoká heterogenita v klasifikaci tíže dysplazie a indikačních kritériích mezi centry.',
    keyThresholdOrFinding:
      'U těžké trochleární dysplazie preferovat kombinaci trochleoplastika + MPFLR; izolovaná trochleoplastika bez MPFLR je nevhodná.',
    clinicalImplicationCs:
      'Potvrzuje pravidlo kombinace kostní a měkkotkáňové stabilizace u high-grade dysplazie.',
  },

  klasan_2024_dfo: {
    id: 'klasan_2024_dfo',
    title:
      'Promising results following derotational femoral osteotomy in patellofemoral instability with increased femoral anteversion: A systematic review on current indications, outcomes and complication rate',
    authors: 'Klasan A, Compagnoni R, Grassi A, Menetrey J',
    journal: 'Journal of Experimental Orthopaedics',
    year: 2024,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'IV',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'osteotomy',
    doi: '10.1002/jeo2.12032',
    url: 'https://doi.org/10.1002/jeo2.12032',
    pmidOrDoi: 'DOI: 10.1002/jeo2.12032',
    verifiedFindingsCs:
      'Systematický přehled hodnotící derotační osteotomii distálního femuru (DFO) u patelofemorální instability se zvýšenou femorální anteverzí. Zaznamenal nízké riziko reluxace (0,3–4,7 %) a výrazné zlepšení PROMs (Kujala, Lysholm, IKDC). Většina studií užívá práh femorální anteverze v rozmezí 20–30° a téměř vždy kombinuje DFO s dalšími výkony (zejména MPFLR).',
    engineInterpretationCs:
      'PFTP používá konzervativní dvoustupňový práh: při femorální anteverzi > 25° navrhuje zvážit derotační DFO (podmíněně), při ≥ 30° ji uvádí jako důležitou přídatnou korekci v kombinaci s MPFL.',
    methodologicalNoteCs:
      'Systematický přehled studií úrovně IV s nejednotnými metodami měření femorální anteverze na CT/MRI (např. metoda Waidelich vs. Murphy).',
    keyThresholdOrFinding:
      'Práh femorální anteverze v literatuře 20–30°; po kombinované DFO + MPFLR velmi nízká recidiva (0,3–4,7 %).',
    clinicalImplicationCs:
      'Zabraňuje přehlédnutí těžké femorální anteverze jako příčiny selhání izolované MPFL rekonstrukce.',
  },

  doyle_2025_pediatric_mpfl: {
    id: 'doyle_2025_pediatric_mpfl',
    title:
      'Graft choice for child and adolescent medial patellofemoral ligament reconstruction: a systematic review',
    authors: 'Doyle J, Rombach I, Court H, et al.',
    journal: 'Journal of Arthroscopy and Joint Surgery',
    year: 2025,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'IV',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'pediatric',
    doi: '10.4103/jajs.jajs_34_24',
    url: 'https://doi.org/10.4103/jajs.jajs_34_24',
    pmidOrDoi: 'DOI: 10.4103/jajs.jajs_34_24',
    verifiedFindingsCs:
      'Systematický přehled hodnotící volbu štěpu u pediatrické a adolescentní rekonstrukce MPFL. Hamstringové autografty (m. gracilis, semitendinosus) jsou nejběžnější, používají se i šlacha m. quadriceps a allografty; žádný konkrétní typ štěpu neprokázal jednoznačnou superioritu, rozhodující je správná anatomická fyze šetřící technika.',
    engineInterpretationCs:
      'U dětí a adolescentů PFTP neomezuje výběr na jediný štěp, ale klade důraz na striktně epifyzární umístění femorálního úponu distálně od fýzy pod skiaskopií.',
    methodologicalNoteCs:
      'Vysoká heterogenita mezi zahrnutými pediatrickými studiemi (Level III–IV).',
    keyThresholdOrFinding:
      'U otevřených fýz je klíčová fyze šetřící technika; hamstringy, kvadriceps i allografty dosahují srovnatelné stability.',
    clinicalImplicationCs:
      'Podporuje flexibilitu volby štěpu při zachování ochrany růstové ploténky.',
  },

  migliorini_2021_lateral_release: {
    id: 'migliorini_2021_lateral_release',
    title:
      'Lateral retinacular release combined with MPFL reconstruction for patellofemoral instability: a systematic review',
    authors: 'Migliorini F, Maffulli N, Eschweiler J, Quack V, Tingart M, Driessen A',
    journal: 'Archives of Orthopaedic and Trauma Surgery',
    year: 2021,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'III',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'mpfl',
    doi: '10.1007/s00402-020-03689-9',
    url: 'https://doi.org/10.1007/s00402-020-03689-9',
    pmidOrDoi: 'DOI: 10.1007/s00402-020-03689-9',
    verifiedFindingsCs:
      'Systematický přehled hodnotící kombinaci laterálního retinakulárního uvolnění s rekonstrukcí MPFL. Zásah na laterálním retinakulu není indikován rutinně, ale selektivně při prokázaném zkrácení/laterálním přetížení; moderní praxe preferuje řízené laterální retinakulární prodloužení (Z-plastiku) před prostým protětím pro prevenci iatrogenní mediální instability.',
    engineInterpretationCs:
      'PFTP důsledně zakazuje izolovaný lateral release u patelární instability a přídatný výkon (formou prodloužení Z-plastikou) doporučuje jen při objektivizovaném zkrácení laterálního retinakula nebo fixované lateralizaci.',
    methodologicalNoteCs:
      'Systematický přehled s nejednotným hlášením stupně laterálního zkrácení v původních studiích.',
    keyThresholdOrFinding:
      'Laterální retinakulární výkon pouze selektivně k MPFL při prokázaném zkrácení; preferovat prodloužení (lengthening) před prostým uvolněním.',
    clinicalImplicationCs:
      'Brání nadužívání lateral release a riziku mediální subluxace pately.',
  },

  guevel_2023_tto_mpfl: {
    id: 'guevel_2023_tto_mpfl',
    title:
      'Does Tibial Tuberosity Osteotomy Improve Outcomes When Combined With Medial Patellofemoral Ligament Reconstruction in the Presence of Increased Tibial Tuberosity-Trochlear Groove Distance? A Systematic Review and Meta-analysis',
    authors: 'Guevel B, Njai A, Raboff A, Hillman A, Barton M, Kocher MS',
    journal: 'Orthopaedic Journal of Sports Medicine',
    year: 2023,
    sourceType: 'systematic_review_meta',
    evidenceLevel: 'III',
    verificationScope: 'open_access_summary',
    domain: 'tto',
    doi: '10.1177/23259671231195905',
    pmid: '38107841',
    pmcid: 'PMC10722933',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10722933/',
    pmidOrDoi: 'PMCID: PMC10722933 · DOI: 10.1177/23259671231195905',
    verifiedFindingsCs:
      'Systematický přehled a metaanalýza srovnávající izolovanou rekonstrukci MPFL s kombinací MPFLR + osteotomie tuberositas tibiae (TTO) při zvýšeném TT–TG. Souhrnná analýza neprokázala statisticky významný rozdíl v četnosti reluxací mezi izolovanou MPFLR a MPFLR + TTO, a to ani v podskupině pacientů s TT–TG > 20 mm (při srovnatelných pooperačních funkčních skóre).',
    engineInterpretationCs:
      'V PFTP zůstává TT–TG základním měřením, avšak zvýšené TT–TG (ani > 20 mm na CT) samo o sobě bez korelujícího klinického maltrackingu (J-sign) či selhání předchozí stabilizace neprokazuje potřebu medializační TTO a řadí ji pouze do podmíněného zvážení.',
    methodologicalNoteCs:
      'Zásadní omezení zahrnutých studií: převážně retrospektivní a nerandomizované srovnávací kohorty s indikačním bias (těžší anatomické případy byly častěji indikovány k TTO), malý počet pacientů v podskupinách TT–TG > 20 mm, míchání CT a MRI metodiky měření, nejednotná kontrola koexistující trochleární dysplazie či patella alta, variabilní délka sledování a vyšší morbidita TTO (iritace šroubů, riziko pakloubu).',
    keyThresholdOrFinding:
      'PMC10722933: bez průkazu významného rozdílu v reluxacích mezi izolovanou MPFLR a MPFLR + TTO ani při TT–TG > 20 mm.',
    clinicalImplicationCs:
      'Brání mechanické indikaci medializační osteotomie čistě podle milimetrové hodnoty TT–TG > 20 mm bez klinického korelátu a upozorňuje na limity retrospektivních dat.',
  },

  pintore_2026_spe_distalization: {
    id: 'pintore_2026_spe_distalization',
    title:
      'Magnetic resonance imaging enables precise quantification of patellar height and engagement in patients undergoing tibial tubercle distalization osteotomy for objective patellar instability',
    authors: 'Pintore A, Fauré F, Pizzigallo C, Mazy D, Cance N, Dejour DH',
    journal: 'Journal of ISAKOS',
    year: 2026,
    sourceType: 'primary_study',
    evidenceLevel: 'IV',
    verificationScope: 'abstract_and_indexed_metadata',
    domain: 'tto',
    doi: '10.1016/j.jisako.2026.101177',
    url: 'https://doi.org/10.1016/j.jisako.2026.101177',
    pmidOrDoi: 'DOI: 10.1016/j.jisako.2026.101177',
    verifiedFindingsCs:
      'Klinicko-zobrazovací studie u pacientů podstupujících distalizační osteotomii tuberositas tibiae pro objektivní patelární instabilitu ukazuje, že MRI kvantifikace výšky pately a sagitálního patelofemorálního engagementu (SPE) spolehlivě zachycuje anatomicko-funkční změnu před a po distalizaci a podporuje využití SPE k hodnocení výsledku distalizačního výkonu.',
    engineInterpretationCs:
      'PFTP ponechává SPE jako cílené doplňkové funkční měření: studie Pintore et al. (2026) podporuje SPE pro přesné zhodnocení efektu/výsledku distalizace, avšak sama o sobě neprokazuje samostatnou operační indikaci distalizace TT.',
    methodologicalNoteCs:
      'Observační studie pacientů již indikovaných k distalizaci TT (Level IV); hodnotí kvantifikaci změny po výkonu bez randomizovaného srovnání oproti izolované MPFL rekonstrukci.',
    keyThresholdOrFinding:
      'SPE na MRI přesně kvantifikuje efekt distalizace TT na výšku pately a engagement (Pintore 2026), neprokazuje však samostatnou indikaci operace.',
    clinicalImplicationCs:
      'Podporuje cílené využití SPE pro posouzení a pooperační kontrolu engagementu bez paušální indikace distalizace jen podle čísla SPE.',
  },
};

export function getEvidenceList(): EvidenceEntry[] {
  return Object.values(EVIDENCE_DATABASE);
}
