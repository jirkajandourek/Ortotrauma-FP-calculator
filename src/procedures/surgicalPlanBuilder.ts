import { ExpandableSurgicalPlan, PatientCase } from '../models/clinical';
import { PROCEDURE_CATALOG } from './procedureCatalog';
import { SURGEON_DECISION_DISCLAIMER_CS } from './combinedDeformityAssessor';

const NO_EXACT_CALCULATION_NOTE_CS =
  'Přesná velikost kostní korekce (mm/°), přesná trojrozměrná poloha implantátů ani přesná hodnota předpětí štěpu se bez kompletních kalibrovaných 3D/CT/MRI podkladů a peroperační verifikace nevypočítávají.';

interface SurgicalPlanTemplate {
  technicalVariantsCs: string[];
  anatomicalTargetCs: string;
  executionPrincipleCs: string;
  fixationOptionsCs: string[];
  anatomicalRisksCs: string[];
  mainComplicationsCs: string[];
  mpflBiomechanicsCs?: string;
  ttoDirectionAndGoalCs?: string;
  techniqueSuperiorityNoteCs: string;
  planningLimitsNoteCs?: string;
}

const PLAN_TEMPLATES: Record<string, SurgicalPlanTemplate> = {
  mpfl_reconstruction: {
    technicalVariantsCs: [
      'Jednosvazková nebo dvojsvazková (anatomická V-tvarovaná) rekonstrukce autologním štěpem m. gracilis či m. semitendinosus',
      'Štěp z povrchové lamely šlachy m. quadriceps (šetřící hamstringy)',
      'Allograft šlachy (zejména u revizních výkonů či generalizované hyperlaxity)',
    ],
    anatomicalTargetCs:
      'Mediální hrana pately (proximální 2/3, přechod proximální a střední třetiny) a anatomická femorální inzerce MPFL v oblasti Schöttleho bodu.',
    executionPrincipleCs:
      'Nahrazení insuficientního MPFL extrakapsulárně mezi 2. a 3. vrstvou mediálního retinakula s kontrolou izometrie v celém rozsahu pohybu a dotažením bez přepětí v časné flexi.',
    fixationOptionsCs: [
      'Patela: kostní kotvičky (suture anchors), měkkotkáňové interference šrouby nebo nízkoprofilové krátké tunely bez průniku do chrupavky',
      'Femur: vstřebatelný nebo PEEK interferenční šroub, případně kortikální endobutton při anatomické délce tunelu',
    ],
    anatomicalRisksCs: [
      'Kloubní chrupavka mediální facety pately (riziko perforace při vrtání pately)',
      'R. infrapatellaris n. sapheni a mediální kolaterální vaz (MCL)',
      'Špatně umístěný femorální tunel vzhledem ke Schöttleho bodu a posterokondylární kontuře',
    ],
    mainComplicationsCs: [
      'Malpozice femorálního tunelu (přední/proximální poloha) vedoucí k přetížení mediální facety a omezení flexe',
      'Recidiva instability při ponechání závažných nekorigovaných kostních deformit (bump, patella alta, TT–TG, torze)',
      'Zlomenina pately přes příčné kostní tunely nebo bolestivá prominence implantátu',
    ],
    mpflBiomechanicsCs:
      'Schöttleho bod & izometrie: Femorální tunel se zaměřuje na přísně bočním skiaskopu v oblasti Schöttleho bodu; po protažení štěpu je nutno ověřit jeho chování v rozsahu pohybu 0–120° (štěp se nesmí ve flexi výrazně napínat). Napětí štěpu se nastavuje šetrně v 20–30° flexe bez mediálního přetažení pately. Malpozice tunelu příliš vpředu či proximálně dramaticky zvyšuje tlak na mediální facetu a omezuje flexi, příliš distální/zadní poloha snižuje napětí v extenzi.',
    techniqueSuperiorityNoteCs:
      'Mezi jedno- a dvojsvazkovou technikou, volbou autograftu (gracilis vs. quadriceps vs. semitendinosus) ani typem patelární fixace (kotvičky vs. tunely) není prokázána jednoznačná klinická nadřazenost jediné varianty.',
  },

  mpfl_physeal_sparing: {
    technicalVariantsCs: [
      'Fyze šetřící rekonstrukce dle Nelitze s epifyzárním femorálním tunelem distálně od růstové ploténky',
      'Měkkotkáňové femorální ukotvení (smyčka kolem úponu MCL / adduktorové šlachy – adductor sling)',
      'Štěp z hamstringů, pruh šlachy m. quadriceps nebo allograft dle skeletální a svalové zralosti',
    ],
    anatomicalTargetCs:
      'Proximální 2/3 mediální hrany pately a distální femorální epifýza striktně distálně (a předně-distálně) od otevřené růstové ploténky femuru.',
    executionPrincipleCs:
      'Extrakapsulární rekonstrukce mediální zábrany bez narušení distální femorální fýzy – vedení vrtacího drátu pod kontrolou AP i bočního skiaskopu směrem distálně a mírně ventrálně mimo fýzu.',
    fixationOptionsCs: [
      'Femur: krátká epifyzární kotvička nebo tenký epifyzární interferenční šroub striktně pod fýzou, případně měkkotkáňová sutura k periostu/úponu adduktorů',
      'Patela: kotvičky na mediální hranu nebo měkkotkáňová sutura u velmi malé či nezralé pately',
    ],
    anatomicalRisksCs: [
      'Otevřená distální femorální růstová ploténka (riziko parciální epifyzeodézy a sekundárního valgu/varu)',
      'Zadní kortikalis a popliteální cévně-nervový svazek při míření mimo epifýzu',
      'Kloubní dutina kolene a chrupavka interkondylického zářezu při příliš distálním sklonu vrtáku',
    ],
    mainComplicationsCs: [
      'Poranění fýzy a následná růstová asymetrie při chybném směřování drátu',
      'Změna napětí či přetažení štěpu v průběhu dalšího podélného růstu končetiny',
      'Reziduální instabilita při koexistenci závažných kostních driverů odsunutých po uzávěru fýz',
    ],
    mpflBiomechanicsCs:
      'Schöttleho bod & fýzy: U dětí leží klasický Schöttleho bod v těsné blízkosti nebo nad úrovní fýzy, proto je standardní trans-fyzární tunel kontraindikován a femorální fixace se umísťuje anatomicky epifyzárně distálně od fýzy (Nelitz 2013). Izometrie a napětí v ~20–30° flexe se testují před definitivním zajištěním bez přepětí; malpozice do fýzy nebo proximálně hrozí růstovou zástavou a mediálním přetížením.',
    techniqueSuperiorityNoteCs:
      'Dle systematického přehledu Doyle et al. (2025) nebyla v pediatrické populaci prokázána jednoznačná superiorita konkrétního typu štěpu (hamstring vs. quadriceps vs. allograft) ani epifyzární fixace oproti měkkotkáňovému závěsu.',
  },

  mqtfl_reconstruction: {
    technicalVariantsCs: [
      'Anatomická rekonstrukce MQTFL (ukotvení v hluboké vrstvě distální šlachy m. quadriceps bez patelárního vrtání)',
      'Kombinovaná varianta MPFL + MQTFL (široký mediální komplex u malé nebo dysplastické pately)',
    ],
    anatomicalTargetCs:
      'Distální mediální okraj šlachy m. quadriceps bezprostředně nad horním pólem pately a anatomická femorální oblast (Schöttleho bod, u otevřených fýz epifyzárně).',
    executionPrincipleCs:
      'Stabilizace horního pólu pately a extenzorového aparátu bez vytváření kostních tunelů či zavádění kotev do pately, s anatomickým vedením štěpu mezi 2. a 3. vrstvou.',
    fixationOptionsCs: [
      'Patelární/kvadricepsová strana: protažení štěpu šlachou m. quadriceps a zajištění pevnými nevstřebatelnými stehy',
      'Femur: interferenční šroub, kotvička nebo epifyzární fixace u otevřených fýz',
    ],
    anatomicalRisksCs: [
      'Poranění hluboké synoviální výstelky suprapatelárního recesu při preparaci šlachy',
      'Femorální cévní/kloubní struktury při vrtání v Schöttleho oblasti',
    ],
    mainComplicationsCs: [
      'Suboptimální kontrola rotace/tiltu pately při příliš proximálním umístění stehu nad horním pólem',
      'Elongace měkkotkáňového spoje v šlaše kvadricepsu nebo femorální malpozice omezující flexi',
    ],
    mpflBiomechanicsCs:
      'Schöttleho bod & izometrie: Na femorální straně platí totožná pravidla Schöttleho bodu (resp. epifyzární oblasti u dětí), kontrola izometrie v 0–120° flexi a šetrné napnutí štěpu v 20–30° flexe bez nadměrné korekce; femorální malpozice předně/proximálně vede k přetížení a ztrátě flexe stejně jako u MPFL.',
    techniqueSuperiorityNoteCs:
      'Klinická nadřazenost MQTFL oproti klasické rekonstrukci MPFL nebyla prokázána – jde o rovnocennou alternativu volenou zejména pro eliminaci rizika patelární zlomeniny či konfliktu předchozích tunelů.',
  },

  tto_elmslie_trillat: {
    technicalVariantsCs: [
      'Klasická plochá medializační osteotomie dle Elmslie–Trillat se zachováním distálního periostálního pantu',
      'Úplná rovná medializační TTO se stupňovitým či šroubovaným zajištěním při potřebě většího posunu',
    ],
    anatomicalTargetCs:
      'Tuberositas tibiae (délka kostního bloku obvykle ~5–6 cm pro zachování bezpečné plochy hojení) při intaktní poloze kloubní linie.',
    executionPrincipleCs:
      'Koronární/čelně vedená osteotomie tuberositas tibiae se zachováním distální kontinuity (nebo kontrolovaným oddělením) a posunem úponu lig. patellae mediálně.',
    fixationOptionsCs: [
      '2–3 bikortikální tahové kortikální či kanylované šrouby (typicky 3,5 nebo 4,5 mm) se zanořenými hlavičkami',
      'Nízkoprofilová dlaha při oslabené přední kortikalis či revizní osteotomii',
    ],
    anatomicalRisksCs: [
      'Zadní kortikalis tibie a popliteální cévy / n. tibialis při předvrtávání bikortikálních šroubů',
      'Laterální svazek – větve n. peroneus a přední tibiální rekurentní cévy',
    ],
    mainComplicationsCs: [
      'Překorekce s mediálním femoropatelárním přetížením a iatrogenní mediální subluxací',
      'Zlomenina kostního bloku či proximální tibie, pakloub, lokální prominence hlaviček šroubů',
    ],
    ttoDirectionAndGoalCs:
      'Směr korekce: čistě mediální posun tuberositas tibiae. Klinický a biomechanický cíl: redukce nadměrného laterálního tahu na patelu pro prevenci reluxací a zlepšení funkce bez mediálního přetížení či iatrogenního posunu (pouze při potvrzeném pravém distálním posunu TT).',
    techniqueSuperiorityNoteCs:
      'Mezi jednotlivými způsoby osteosyntézy (2 vs. 3 šrouby, 3,5 mm vs. 4,5 mm) ani mezi zachováním vs. uvolněním distálního pantu při spolehlivé fixaci není prokázána jednoznačná klinická nadřazenost.',
  },

  tto_distalization: {
    technicalVariantsCs: [
      'Kompletní distalizační osteotomie tuberositas tibiae s resekcí distální kostní lamely a zanořením do lůžka',
      'Modifikace se stupňovitým („step-cut“) zámkem proti vytažení bloku silou kvadricepsu',
    ],
    anatomicalTargetCs:
      'Úpon patelární šlachy na tuberositas tibiae s ohledem na výšku pately (CDI) a sagitální vstup do trochley (SPE).',
    executionPrincipleCs:
      'Úplné uvolnění kostního bloku tuberositas tibiae, odstranění odměřeného distálního kostního segmentu a bezpečná kompresní fixace v distálnější poloze.',
    fixationOptionsCs: [
      '2–3 bikortikální tahové šrouby s podložkami proti vytržení (často s antiglide/krok-zámkem)',
      'Kortikální dlahová podpora u větší distalizace či horší kvality kosti',
    ],
    anatomicalRisksCs: [
      'Zadní popliteální cévně-nervový svazek a větvení a. poplitea při zadním vrtání šroubů',
      'Cévní zásobení Hoffova tělesa a šlachy pately při distální preparaci',
    ],
    mainComplicationsCs: [
      'Iatrogenní patella baja (CDI < 0,80) s nárůstem PF kontaktních tlaků, bolestí a ztrátou flexe',
      'Avulze bloku tahem m. quadriceps, opožděné hojení či pakloub po ztrátě distálního pantu',
    ],
    ttoDirectionAndGoalCs:
      'Směr korekce: distální (podélný) posun tuberositas tibiae. Biomechanický cíl: obnova časného vstupu pately do trochleárního žlábku v nižším úhlu flexe a zlepšení engagementu (Pintore 2026 podporuje SPE pro hodnocení výsledku distalizace, nikoli jako samostatnou operační indikaci) bez vyvolání iatrogenní patella baja. Pozn.: čistá distalizace TT díky tibiální torzi automaticky způsobí medializaci cca o 4 mm (Dejour 2025).',
    techniqueSuperiorityNoteCs:
      'Opírá se o observační studie (bez RCT srovnání s izolovanou MPFL); Pintore et al. (2026) podporuje SPE pro kvantifikaci pooperační změny po distalizaci, avšak optimální chirurgický cut-off CDI (1,20 vs. 1,30) zůstává nejednotný.',
  },

  tto_combined_medial_distal: {
    technicalVariantsCs: [
      'Dvouplošná kombinovaná osteotomie TT (současný mediální i distální posun)',
      'Trojrozměrná modifikace s lehkou šikmou ventralizací při současné laterální chondropatii',
    ],
    anatomicalTargetCs:
      'Tuberositas tibiae a vektor úponu lig. patellae řešící současně zvýšený laterální tah (TT–TG) i patella alta (CDI / SPE).',
    executionPrincipleCs:
      'Kompletní oddělení tuberositas tibiae s resekcí distální kostní ploténky a kontrolovanou transpozicí mediálně a distálně tak, aby se zabránilo jak nadbytečné medializaci, tak patella baja.',
    fixationOptionsCs: [
      '2–3 bikortikální tahové šrouby s širokým rozložením v bloku',
      'Nízkoprofilová dlahová fixace při potřebě většího posunu či oslabené kosti',
    ],
    anatomicalRisksCs: [
      'Zadní kortikalis tibie a popliteální cévy (při vrtání v oblasti metafýzy)',
      'Zvýšené riziko oslabení přední kůry proximální tibie po úplném uvolnění bloku',
    ],
    mainComplicationsCs: [
      'Kumulativní překorekce (patella baja + mediální hyperkomprese a přetížení mediální facety)',
      'Zlomenina proximální tibie nebo pakloub při předčasném zatěžování či tenkém fragmentu',
    ],
    ttoDirectionAndGoalCs:
      'Směr korekce: kombinovaný mediální a distální posun tuberositas tibiae. Biomechanický cíl: současné snížení laterálního vektoru extenzorového aparátu a zajištění časného vstupu pately do trochley (engagement/SPE), přičemž celkový vektor nesmí přetížit mediální či centrální chrupavku; při plánování nutno započítat i automatickou ~4mm medializaci danou čistou distalizací (Dejour 2025).',
    techniqueSuperiorityNoteCs:
      'Komparativní nerandomizované přehledy (Guevel 2023 / PMC10722933) neprokázaly významný rozdíl v reluxacích při přidání medializační TTO ani nad 20 mm (s vědomím retrospektivního výběrového zkreslení); kombinace M+D se zvažuje individuálně u potvrzeného maltrackingu s vysokým CDI a TT–TG.',
  },

  tto_fulkerson: {
    technicalVariantsCs: [
      'Šikmá anteromedializační osteotomie dle Fulkersona (řez v úhlu ~30–45° vůči koronární rovině)',
      'Variabilní strmost řezu upravující poměr ventralizace a medializace dle lokalizace chondropatie a TT–TG',
    ],
    anatomicalTargetCs:
      'Tuberositas tibiae (laterální/distální vektor tahu + kontaktní zatížení laterální a distální facety pately).',
    executionPrincipleCs:
      'Šikmo vedený kostní řez umožňuje klouzavý posun bloku současně mediálně i ventrálně (elevace tuberosity), čímž snižuje jak Q-úhel, tak přímý přítlak na laterální a distální facetu.',
    fixationOptionsCs: [
      '2–3 bikortikální šrouby kolmo k rovině šikmého řezu se zanořenými hlavičkami',
    ],
    anatomicalRisksCs: [
      'N. peroneus communis a přední kompartment při průchodu pily posterolaterálně',
      'Zadní kortikalis proximální tibie (riziko iatrogenní zlomeniny diafýzy/metafýzy při strmém řezu)',
    ],
    mainComplicationsCs: [
      'Zlomenina proximální tibie v místě šikmé osteotomie při časné plné zátěži',
      'Přenesení kontaktního tlaku na mediální či proximální facetu (akcelerace bolesti u chybně vybraných mediálních lézí)',
    ],
    ttoDirectionAndGoalCs:
      'Směr korekce: šikmý anteromediální posun (současně mediálně a ventrálně). Biomechanický cíl: zmenšení laterálního tahu extenzorů a přesun kontaktního zatížení mimo poškozenou laterální/distální zónu bez přetížení mediální a centrální chrupavky.',
    techniqueSuperiorityNoteCs:
      'U pacientů s fokální laterální chondropatií nebyla v dlouhodobých studiích prokázána absolutní nadřazenost jednoho konkrétního sklonu řezu (30° vs. 45°) bez zohlednění individuální anatomie defektu.',
  },

  trochleoplasty_bereiter_dejour: {
    technicalVariantsCs: [
      'Thin-flap sulcus-deepening trochleoplastika dle Bereitera (tenký elastický osteochondrální lalok)',
      'Thick-flap V-osteotomie trochleoplastika dle Dejoura (dva silnější osteochondrální klíny)',
      'Artroskopicky asistované modifikace (vždy se souběžnou stabilizací MPFL)',
    ],
    anatomicalTargetCs:
      'Proximální supratrochleární prominence (central bump), tvar a hloubka trochleárního žlábku a jeho mediolaterální osa.',
    executionPrincipleCs:
      'Odklopení osteochondrálního laloku trochley, snesení prominující subchondrální kosti (bumpu) a prohloubení/re-centrace nového žlábku pro kostěné vedení pately v časné flexi – v observační a konsenzuální praxi se kombinuje s rekonstrukcí MPFL.',
    fixationOptionsCs: [
      'Bereiter: transoseální vstřebatelné pásky/stehy (Vicryl tape) ukotvené kotvičkami při okraji sulku',
      'Dejour: 2–3 drobné šrouby či skoby mimo kloubní zátěžovou zónu v nové hloubce či okraji žlábku',
    ],
    anatomicalRisksCs: [
      'Kloubní chrupavka trochley a subchondrální cévní zásobení laloku (riziko delaminace či nekrózy)',
      'Distální femorální růstová ploténka (u nezralého skeletu absolutní riziko)',
    ],
    mainComplicationsCs: [
      'Pooperační ztuhlost kolene / artrofibróza při opožděné mobilizaci',
      'Chondrolýza, fraktura laloku, progrese patelofemorální artrózy',
      'Změna polohy žlábku a přepětí pately při kombinaci s neuváženou další medializační osteotomií',
    ],
    techniqueSuperiorityNoteCs:
      'Dle komparativního nerandomizovaného přehledu (Aljadaan et al., 2025) nebyla prokázána superiorita Bereiterovy tenkolalokové techniky oproti Dejourově V-osteotomii, doplnění MPFL však snižuje riziko recidivy. Kvantitativní klasifikace Dejour 3.0 byla validována diagnosticky, nikoli jako prediktor přínosu trochleoplastiky. U vzácné přetrvávající tvarové diskrepance pately po úpravě žlábku literatura zmiňuje doplňkovou mediální closing-wedge patelární osteotomii (Dejour 2025).',
  },

  derotation_dfo: {
    technicalVariantsCs: [
      'Suprakondylická příčná nebo šikmá zevně-derotační osteotomie distálního femuru (DDFO)',
      'Dvourovinná korekce kombinující derotaci a případnou frontální varizaci při současném femorálním valgu',
    ],
    anatomicalTargetCs:
      'Suprakondylická metafýza/diafýza distálního femuru s vlivem na orientaci trochleárního žlábku vůči ose kyčle.',
    executionPrincipleCs:
      'Příčný suprakondylický řez s kontrolovanou ZEVNÍ rotací distálního femorálního segmentu a úhlově stabilní dlahovou fixací, čímž se snižuje dynamická vnitřní rotace kolene i efektivní TT–TG.',
    fixationOptionsCs: [
      'Anatomická zamykací úhlově stabilní dlaha na mediální nebo laterální stranu distálního femuru',
      'Retrográdní či antegrádní nitrodřeňový hřeb (u vybraných proximálnějších/diafyzárních korekcí)',
    ],
    anatomicalRisksCs: [
      'Popliteální cévně-nervový svazek dorzálně od suprakondylického řezu',
      'Nechtěná změna frontální či sagitální osy (varus/valgus/rekurvace) při šikmém směru osteotomie',
    ],
    mainComplicationsCs: [
      'Opožděné hojení nebo pakloub, ztráta rotační korekce, bolestivá prominence dlahy (často vyžaduje extrakci)',
      'Nadbytečná korekce TT–TG při souběžném neuváženém přidání TTO medializace',
    ],
    techniqueSuperiorityNoteCs:
      'Mezi mediální a laterální dlahovou osteosyntézou ani mezi jednotlivými CT metodikami měření (Waidelich vs. Murphy vs. Hernandez) nebyla v konsenzu (Klasan 2024) stanovena jediná nadřazená chirurgická technika či univerzální stupeň korekce.',
  },

  derotation_tibial: {
    technicalVariantsCs: [
      'Supratuberkulární vnitřně-derotační osteotomie proximální tibie (mění i postavení TT)',
      'Infratuberkulární vnitřně-derotační osteotomie diafýzy tibie (+ osteotomie fibuly u větších rotací)',
    ],
    anatomicalTargetCs:
      'Proximální či diafyzární tibie (s vědomím, zda je řez nad úponem lig. patellae či pod ním).',
    executionPrincipleCs:
      'Vnitřní rotace distálního tibiálního segmentu ke korekci výrazné zevní torze tibie, čímž se redukuje zevní stáčení hlezna a dynamický laterální vektor; při supratuberkulární derotaci klesá TT–TG přibližně o 0,6 mm na každý 1° vnitřní rotace (Jud 2020, Dejour 2025).',
    fixationOptionsCs: [
      'Úhlově stabilní uzamykatelná dlaha proximální tibie',
      'Nitrodřeňový tibiální hřeb u distálnějších infratuberkulárních korekcí',
    ],
    anatomicalRisksCs: [
      'N. peroneus communis a jeho motorické větve při přístupu a při případné osteotomii fibuly',
      'Kompartmentové prostory bérce a a. tibialis anterior / posterior',
    ],
    mainComplicationsCs: [
      'Paréza n. peroneus communis, kompartment syndrom bérce',
      'Pakloub tibie či fibuly, nechtěná změna zadního sklonu tibiálního plató (tibial slope)',
    ],
    techniqueSuperiorityNoteCs:
      'Mezi supratuberkulární a infratuberkulární etáží či typem fixace neexistuje prokázaná univerzální nadřazenost; volba závisí na tom, zda má derotace současně korigovat postavení tuberositas tibiae.',
  },

  varus_dfo: {
    technicalVariantsCs: [
      'Mediální zavírací suprakondylická varizační osteotomie distálního femuru (MCWDFO)',
      'Laterální otevírací suprakondylická varizační osteotomie distálního femuru (LOWDFO)',
      'Pozn.: při tibiální dominanci (MPTA > 90° a normální mLDFA) mediální zavírací varizační HTO tibie',
    ],
    anatomicalTargetCs:
      'Koronární osa distálního femuru (mLDFA) nebo proximální tibie (MPTA) s cílem korekce dynamického valgózního vektoru a zlepšení stability bez mediálního přetížení.',
    executionPrincipleCs:
      'Biplanární suprakondylická varizační osteotomie korigující valgózní mechanickou osu do neutrálního postavení, čímž snižuje Q-úhel a laterálně směrovaný tah extenzorového aparátu.',
    fixationOptionsCs: [
      'Mediální či laterální anatomická zamykací dlaha (TomoFix / obdobný úhlově stabilní systém)',
    ],
    anatomicalRisksCs: [
      'Popliteální cévy a nervový svazek dorzálně od femuru',
      'Chybné provedení femorální osteotomie při primárně tibiální deformitě (vznik šikmé kloubní linie)',
    ],
    mainComplicationsCs: [
      'Překorekce do varozity s přetížením mediálního kompartmentu kolene',
      'Opožděné hojení / zlomenina protilehlého kostního pantu, ztuhlost kolene, iritace dlahou',
    ],
    techniqueSuperiorityNoteCs:
      'Mezi mediální zavírací a laterální otevírací varizační DFO není prokázána jednoznačná dlouhodobá klinická nadřazenost; lyonská škola (Dejour 2025) však v kombinaci s MPFL preferuje laterální otevírací DFO (LOWDFO), protože mediální dlaha může kolidovat s femorálním tunelem MPFL.',
  },

  guided_growth_valgus: {
    technicalVariantsCs: [
      'Dočasná mediální hemiepifyzeodéza distálního femuru (při mLDFA < 85°) pomocí tension-band dlahy',
      'Dočasná mediální hemiepifyzeodéza proximální tibie (při tibiálním valgu MPTA > 90°)',
    ],
    anatomicalTargetCs:
      'Mediální okraj distální femorální nebo proximální tibiální růstové ploténky dle převažující etáže deformity.',
    executionPrincipleCs:
      'Extraperiostální přemostění mediální části fýzy flexibilní dlahou se 2 šrouby bez porušení periostálního prstence, čímž další růst postupně narovná valgozitu a sníží Q-úhel.',
    fixationOptionsCs: [
      'Extraperiostální 2šroubová tension-band dlaha (8-plate či obdobný implantát) nebo trans-fyzární skoba/šroub',
    ],
    anatomicalRisksCs: [
      'Poranění Ranvierova perichondrálního prstence (riziko trvalé epifyzeodézy při nešetrné preparaci pod periostem)',
      'Intraartikulární průnik distálního šroubu přes epifýzu',
    ],
    mainComplicationsCs: [
      'Překorekce do varozity při zanedbání pravidelných RTG kontrol',
      'Rebound fenomén (návrat valgozity) po extrakci dlahy u velmi mladých pacientů nebo nedostatečná korekce před uzávěrem fýz',
    ],
    techniqueSuperiorityNoteCs:
      'Mezi jednotlivými extraperiostálními tension-band dlahami a perkutánními trans-fyzárními šrouby nebyla při správné indikaci a sledování prokázána jednoznačná superiorita jediné značky či typu implantátu.',
  },

  lateral_lengthening: {
    technicalVariantsCs: [
      'Selektivní Z-plastika (step-cut prodloužení) mezi povrchovou a hlubokou vrstvou laterálního retinakula',
      'Postupné frakcionované uvolnění zkrácených laterálních vláken se suturou v neutrálním napětí',
    ],
    anatomicalTargetCs:
      'Zkrácené povrchové a hluboké vrstvy laterálního patelárního retinakula (výhradně při nekorigovatelném pasivním tiltu nebo fixované lateralizaci).',
    executionPrincipleCs:
      'Subsynoviální preparace obou vrstev retinakula, řízené prodloužení a následná rekonstrukční sutura bez ztráty boční kontinuity (vždy pouze jako doplněk MPFL).',
    fixationOptionsCs: [
      'Vstřebatelné nebo nevstřebatelné jednotlivé stehy spojující prodloužené listy retinakula při 30–45° flexi',
    ],
    anatomicalRisksCs: [
      'A. genus superior lateralis a kloubní kapsula pod retinakulem',
      'Šlacha m. vastus lateralis (vyhnout se jejímu odpojení)',
    ],
    mainComplicationsCs: [
      'Iatrogenní mediální subluxace či bolestivá mediální nestabilita při příliš agresivním uvolnění bez sešití',
      'Pooperační hemartros nebo přetrvání tiltu při neřešení trochleární dysplazie',
    ],
    techniqueSuperiorityNoteCs:
      'Je spolehlivě prokázána superiorita rekonstrukčního prodloužení oproti prostému izolovanému lateral release (Migliorini 2021); mezi jednotlivými modifikacemi Z-sutury rozdíly nejsou jednoznačné.',
  },

  ocf_fixation: {
    technicalVariantsCs: [
      'Artroskopicky asistovaná či mini-artrotomická anatomická repozice a refixace osteochondrálního fragmentu',
      'Čistě chondrální transoseální/kotvičková fixace u mladých pacientů s čistě chrupavčitým fragmentem',
    ],
    anatomicalTargetCs:
      'Defekt kloubního povrchu mediální facety pately nebo laterálního kondylu femuru a dislokovaný fragment.',
    executionPrincipleCs:
      'Oživení lůžka kráteru, přesné vyrovnání fragmentu do úrovně okolní hyalinní chrupavky a stabilní komprese proti střižným silám, v kombinaci s MPFL při vzniku luxací.',
    fixationOptionsCs: [
      'Vstřebatelné piny / biodegradační hřebíčky (PLLA/PGA)',
      'Bezhlavičkové zanořené kompresní mini-šrouby (Herbertův typ) nebo vstřebatelné šipky/stehy',
    ],
    anatomicalRisksCs: [
      'Protilehlá kloubní plocha trochley/pately (riziko poškrábání promiminujícím implantátem)',
      'Fragmentace či nekróza tenké subchondrální kosti',
    ],
    mainComplicationsCs: [
      'Nehojení či resorpce fragmentu s následným uvolněním kloubní myšky',
      'Iritace protilehlé chrupavky kovovým či vstřebatelným implantátem, pooperační ztuhlost',
    ],
    techniqueSuperiorityNoteCs:
      'Prioritou dle ESSKA 2024 je zachování a refixace vlastního fragmentu před pouhou exstirpací; mezi vstřebatelnými piny a zanořenými mini-šrouby není při dobré stabilitě jednoznačná nadřazenost.',
  },

  cartilage_restoration: {
    technicalVariantsCs: [
      'AMIC (autologní matrix-indukovaná chondrogeneze – kostní stimulace + kolagenní membrána)',
      'MACI (dvoudobá matrix-asistovaná autologní implantace chondrocytů) u větších defektů',
      'OATS / mozaiková plastika (osteochondrální autografty) u hlubších subchondrálních defektů',
    ],
    anatomicalTargetCs:
      'Fokální plně tloušťkový defekt chrupavky (ICRS III–IV) na patele či trochlee se zdravými kolmými okraji.',
    executionPrincipleCs:
      'Stabilní vyčištění okrajů defektu a aplikace biologické výplně výhradně v souběhu s korekcí maltrackingu či instability, aby nebyla nová tkáň přetěžována.',
    fixationOptionsCs: [
      'Fibrinové lepidlo, mikrokotvičky či jemné vstřebatelné stehy (u membrán/MACI)',
      'Press-fit osteochondrální válce (u OATS)',
    ],
    anatomicalRisksCs: [
      'Poškození zdravé okolní chrupavky při nešetrné preparaci a odběrová zóna (u OATS)',
      'Subchondrální sklerotizace či cysty zhoršující integraci',
    ],
    mainComplicationsCs: [
      'Selhání vhojení, hypertrofie regenerátu nebo delaminace v kontaktní zóně',
      'Pooperační ztuhlost a přetrvávání bolesti při nekorigovaném přetížení PF kloubu',
    ],
    techniqueSuperiorityNoteCs:
      'V patelofemorálním kloubu není mezi metodami AMIC, MACI a OATS prokázána jednoznačná univerzální nadřazenost jediné techniky pro všechny velikosti defektů bez zohlednění korekce alignmentu.',
  },

  revision_stabilization: {
    technicalVariantsCs: [
      'Jednodobá revizní rekonstrukce MPFL/MQTFL + cílená korekce opomenutého kostního driveru',
      'Dvoudobá revize: 1. extrakce materiálu a spongioplastika osteolytických tunelů, 2. definitivní stabilizace',
      'Využití MQTFL při poškození či destrukci mediální hrany pately',
    ],
    anatomicalTargetCs:
      'Anatomický femorální bod (Schöttle), neporušená patelární plocha či šlacha kvadricepsu a příslušné opomenuté kostní deformity (trochlea, alta, TT–TG, torze, osová vada).',
    executionPrincipleCs:
      'Nejprve identifikovat a odstranit přesnou příčinu selhání primárního výkonu (malpozice tunelu, přehlédnutá kostní deformita, kolize implantátu) a nespoléhat na prosté opakování izolované plastiky MPFL.',
    fixationOptionsCs: [
      'Nové anatomické tunely či kotvičky mimo původní defekty, případně allograft a dlahová osteosyntéza u přidružených osteotomií',
    ],
    anatomicalRisksCs: [
      'Oslabená kostní tkáň pately a mediálního kondylu femuru kolem starých tunelů a šroubů',
      'Zkrácené či zjizvené okolní tkáně a blízkost neurovaskulárních struktur v jizevnatém terénu',
    ],
    mainComplicationsCs: [
      'Recidiva selhání při vynechání dosud neřešeného kostního driveru',
      'Zlomenina pately či mediálního kondylu přes splývající tunely, artrofibróza a pokročilá chondropatie',
    ],
    mpflBiomechanicsCs:
      'Revizní Schöttleho bod & izometrie: Chybné předchozí umístění femorálního tunelu (typicky příliš vpředu a proximálně) vyžaduje přemístění do anatomického Schöttleho bodu pod skiaskopií; při osteolýze nutno zvážit dvoudobou spongioplastiku. Přesné napnutí revizního štěpu bez přepětí v 20–30° flexe a ověření izometrie je klíčové pro prevenci pooperační bolesti a ztráty flexe.',
    techniqueSuperiorityNoteCs:
      'Jednoznačná superiorita jednodobé vs. dvoudobé revize či konkrétního revizního štěpu (allograft vs. kontralaterální autograft vs. MQTFL) není stanovena – rozhoduje stav kosti, velikost osteolýzy a přítomné kostní vady.',
  },

  grammont_roux_goldthwait: {
    technicalVariantsCs: [
      'Grammontova metoda: mediální posun úponu lig. patellae s tenkou periostální chlopní bez porušení fýzy',
      'Roux–Goldthwait: podélné rozštěpení šlachy a přenos laterální poloviny mediálně pod mediální polovinou',
    ],
    anatomicalTargetCs:
      'Distální část patelární šlachy a povrchový periost pod otevřenou apofýzou tuberositas tibiae.',
    executionPrincipleCs:
      'Měkkotkáňové přesměrování distálního extenzorového tahu mediálně bez jakékoli kostní osteotomie v blízkosti otevřené růstové ploténky.',
    fixationOptionsCs: [
      'Silné vstřebatelné či nevstřebatelné trans-periostální stehy mimo samotnou růstovou chrupavku',
    ],
    anatomicalRisksCs: [
      'Otevřená apofýza tuberositas tibiae (riziko poškození přední růstové zóny a vzniku genu recurvatum)',
    ],
    mainComplicationsCs: [
      'Růstová deformita proximální tibie (genu recurvatum) při hlubokém poranění apofýzy',
      'Méně predikovatelná korekce nebo insuficience měkkotkáňové fixace oproti kostní TTO po uzávěru fýz',
    ],
    ttoDirectionAndGoalCs:
      'Směr korekce: měkkotkáňový mediální přesun tahu patelární šlachy bez posunu kosti. Biomechanický cíl: snížení laterálního vektoru u otevřených fýz jako provizorní či pediatrický doplněk fyze šetřící MPFL.',
    techniqueSuperiorityNoteCs:
      'Mezi modifikacemi dle Grammonta a Roux–Goldthwaita není prokázána klinická superiorita; obě jsou u skeletálně nezralých vyhrazeny vybraným těžkým či habituálním případům.',
  },

  isolated_lateral_release: {
    technicalVariantsCs: [
      'Technika nemá u patelární instability indikaci – v indikovaných případech nahradit selektivním Z-prodloužením laterálního retinakula s mediální rekonstrukcí MPFL',
    ],
    anatomicalTargetCs: 'Laterální retinakulum (u instability neprotínat bez rekonstrukce).',
    executionPrincipleCs:
      'Samostatné protětí laterálního retinakula u patelární instability je historicky opuštěný postup bez stabilizačního účinku.',
    fixationOptionsCs: ['Není indikováno (nahradit suturou při Z-prodloužení spolu s MPFL)'],
    anatomicalRisksCs: ['Iatrogenní ztráta laterální pasivní stability pately a krvácení z a. genus sup. lat.'],
    mainComplicationsCs: ['Iatrogenní mediální subluxace/luxace pately a chronická bolestivost'],
    techniqueSuperiorityNoteCs:
      'Je spolehlivě prokázáno (Migliorini 2021, ESSKA 2024), že izolovaný lateral release je horší než selektivní prodloužení retinakula v kombinaci s MPFL.',
  },
};

export function buildExpandableSurgicalPlan(
  procedureId: string,
  patientCase: PatientCase
): ExpandableSurgicalPlan {
  const catalog = PROCEDURE_CATALOG[procedureId];
  const tpl = PLAN_TEMPLATES[procedureId];

  if (!catalog || !tpl) {
    return {
      procedureId,
      technicalVariantsCs: ['Standardní chirurgický postup dle nálezu'],
      anatomicalTargetCs: 'Cílová struktura dle indikace',
      executionPrincipleCs: 'Individuální stabilizační korekce',
      fixationOptionsCs: ['Fixační systém dle volby operatéra'],
      anatomicalRisksCs: ['Cévně-nervové a chrupavčité struktury kolene'],
      contraindicationsCs: catalog?.contraindicationsCs ?? [],
      mainComplicationsCs: ['Infekce, ztuhlost, recidiva instability'],
      alternativesCs: catalog?.alternativeSummaryCs ?? 'Konzervativní postup.',
      planningLimitsNoteCs: NO_EXACT_CALCULATION_NOTE_CS,
      techniqueSuperiorityNoteCs:
        'Univerzální klinická nadřazenost jediné operační varianty není v literatuře prokázána.',
      surgeonAuthorityDisclaimerCs: SURGEON_DECISION_DISCLAIMER_CS,
    };
  }

  // Contextual adjustments based on patient imaging/revision/age
  const contraindicationsCs = [...catalog.contraindicationsCs];
  const technicalVariantsCs = [...tpl.technicalVariantsCs];

  if (
    procedureId === 'mpfl_reconstruction' &&
    patientCase.anamnesis.previousStabilizationSurgery &&
    patientCase.anamnesis.previousStabilizationSurgery !== 'none'
  ) {
    technicalVariantsCs.unshift(
      'Revizní rekonstrukce MPFL se zohledněním původního tunelu (korekce polohy či dvoudobá spongioplastika)'
    );
  }

  if (
    (procedureId === 'tto_elmslie_trillat' ||
      procedureId === 'tto_fulkerson' ||
      procedureId === 'tto_distalization' ||
      procedureId === 'tto_combined_medial_distal') &&
    patientCase.imaging.ttTgModality === null &&
    patientCase.imaging.ttTgMm !== null
  ) {
    contraindicationsCs.unshift(
      'Chybí výběr modality CT vs. MRI u TT–TG – neplánovat velikost posunu naslepo'
    );
  }

  return {
    procedureId,
    technicalVariantsCs,
    anatomicalTargetCs: tpl.anatomicalTargetCs,
    executionPrincipleCs: tpl.executionPrincipleCs,
    fixationOptionsCs: tpl.fixationOptionsCs,
    anatomicalRisksCs: tpl.anatomicalRisksCs,
    contraindicationsCs,
    mainComplicationsCs: tpl.mainComplicationsCs,
    alternativesCs: catalog.alternativeSummaryCs ?? 'Konzervativní postup nebo alternativní korekce.',
    mpflBiomechanicsCs: tpl.mpflBiomechanicsCs,
    ttoDirectionAndGoalCs: tpl.ttoDirectionAndGoalCs,
    planningLimitsNoteCs: tpl.planningLimitsNoteCs ?? NO_EXACT_CALCULATION_NOTE_CS,
    techniqueSuperiorityNoteCs: tpl.techniqueSuperiorityNoteCs,
    surgeonAuthorityDisclaimerCs: SURGEON_DECISION_DISCLAIMER_CS,
  };
}
