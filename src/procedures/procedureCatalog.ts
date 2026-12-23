import { ProcedureCatalogItem } from '../models/clinical';

export const PROCEDURE_CATALOG: Record<string, ProcedureCatalogItem> = {
  mpfl_reconstruction: {
    id: 'mpfl_reconstruction',
    nameCs: 'Anatomická rekonstrukce MPFL (mediální patelofemorální vaz)',
    shortNameCs: 'Rekonstrukce MPFL',
    category: 'soft_tissue_proximal',
    indicationsCs: [
      'Recidivující nebo habituální patelární instabilita (OPI) u skeletálně zralých pacientů',
      'Preferovaná technika mediální stabilizace oproti izolované sutuře (ESSKA 2024)',
      'Součást kombinovaných výkonů při korekci kostních faktorů (TTO, trochleoplastika, osteotomie)',
    ],
    contraindicationsCs: [
      'Izolovaný bolestivý patelární syndrom bez objektivity instability (samotná dysplazie na MRI nestačí)',
      'Otevřené růstové ploténky při použití standardního trans-fyzárního tunelu',
      'Izolované provedení při výrazném trochleárním bumpu nebo nekorigované patella alta bez doplnění kostní korekce (riziko selhání dle Dandu 2025)',
    ],
    keyStepsCs: [
      'Odběr štěpu (m. gracilis autologní, alternativně m. semitendinosus či šlacha m. quadriceps)',
      'Fixace na proximálních 2/3 mediální hrany pately bez perforace kloubní chrupavky',
      'Femorální tunel v Schöttleho bodě pod kontrolou skiaskopie v čistě bočné projekci',
      'Dotažení štěpu v 30° flexi kolene bez přepětí mediální facety',
    ],
    rehabMilestonesCs:
      'Chůze s berlemi 2–4 týdny dle tolerance (bez nutnosti dlouhodobé pevné imobilizace), rozsah pohybu 0–90° do 4.–6. týdne, návrat k běhu ve 3. měsíci, pivotové sporty v 6. měsíci.',
    pitfallsCs: [
      'Proximální či příliš přední poloha femorálního tunelu způsobuje přetížení mediální facety a omezení flexe',
      'Izolované MPFL při nekorigovaném bumpu trochley nebo patella alta vede k vyšší míře selhání',
    ],
    expectedBenefitMechanismCs:
      'Obnovuje hlavní pasivní mediální zábranu proti laterálnímu posunu pately v časné flexi (0–30°) před jejím zanořením do trochleárního žlábku.',
    mainRisksCs: [
      'Malpozice femorálního tunelu s přetížením mediální facety nebo ztuhlostí flexe',
      'Selhání štěpu při neřešeném kostním driveru (trochleární bump, patella alta, vysoké TT-TG, torze)',
      'Zlomenina pately či podráždění fixačním implantátem',
    ],
    alternativeSummaryCs:
      'Rekonstrukce MQTFL (šetří patelární kost), fyze šetřící MPFL u otevřených fýz nebo strukturovaná rehabilitace u 1. luxace.',
    evidenceIds: ['esska_2024_part2', 'dandu_2025_mpfl_failure', 'dejour_2021_guidelines'],
  },

  mpfl_physeal_sparing: {
    id: 'mpfl_physeal_sparing',
    nameCs: 'Fyze šetřící rekonstrukce MPFL (pediatrická / adolescentní modifikace)',
    shortNameCs: 'Fyze šetřící rekonstrukce',
    category: 'soft_tissue_proximal',
    indicationsCs: [
      'Recidivující nebo habituální patelární instabilita u pacientů s otevřenými růstovými ploténkami',
      'Vybrané vysoce rizikové první luxace nebo urgentní refixace osteochondrálního fragmentu při otevřených fýzách',
    ],
    contraindicationsCs: [
      'Izolovaná přední bolest bez objektivní instability',
      'Uzavřené růstové ploténky (zde je standardem anatomická trans-epifyzární/metafyzární MPFL rekonstrukce)',
      'Nekorigovaná těžká valgozita > 5–7° bez souběžného řízení růstu',
    ],
    keyStepsCs: [
      'Hamstringový autograft, pruh šlachy m. quadriceps nebo allograft (srovnatelná stabilita dle Doyle 2025)',
      'Femorální fixace striktně epifyzárně distálně od distální femorální fýzy pod skiaskopií (Nelitz 2013)',
      'Ochrana zadního i kraniálního okraje růstové ploténky',
    ],
    rehabMilestonesCs:
      'Postupné zatěžování 4 týdny, plná flexe do 6.–8. týdne, návrat ke sportu obvykle za 5–6 měsíců.',
    pitfallsCs: [
      'Poranění distální femorální fýzy s rizikem parciální epifyzeodézy a valgozity',
      'Příliš těsný štěp mění napětí během dalšího růstu',
    ],
    expectedBenefitMechanismCs:
      'Stabilizuje mediální retinakulární aparát v časné flexi bez poškození distální femorální růstové chrupavky.',
    mainRisksCs: [
      'Riziko poranění distální femorální fýzy při nepřesné skiaskopii',
      'Vyšší riziko reziduální instability při koexistujících těžkých kostních odchylkách čekajících na uzávěr fýz',
    ],
    alternativeSummaryCs:
      'Rekonstrukce MQTFL (šetří patelární kost i fýzu), mediální hemiepifyzeodéza při valgozitě nebo strukturovaná RHB.',
    evidenceIds: ['nelitz_2013_pediatric', 'doyle_2025_pediatric_mpfl', 'esska_2024_part2'],
  },

  mqtfl_reconstruction: {
    id: 'mqtfl_reconstruction',
    nameCs: 'Rekonstrukce MQTFL (mediální kvadriceps-femorální vaz)',
    shortNameCs: 'Rekonstrukce MQTFL',
    category: 'soft_tissue_proximal',
    indicationsCs: [
      'Alternativa k rekonstrukci MPFL u objektivní instability šetřící patelární kost bez kostních tunelů v patele',
      'Vhodné při malé/hypoplastické patele, otevřených fýzách nebo revizní stabilizaci po selhání patelárního kotvení',
    ],
    contraindicationsCs: [
      'Izolovaný bolestivý patelární syndrom bez objektivní instability',
      'Závažná insuficience či destrukce distální šlachy kvadricepsu',
      'Izolované provedení bez korekce těžkých kostních driverů při OPI',
    ],
    keyStepsCs: [
      'Odběr štěpu (semitendinosus/gracilis nebo allograft)',
      'Protažení štěpu distální hlubokou vrstvou šlachy m. quadriceps bez vrtání kostních tunelů v patele',
      'Femorální fixace anatomicky (epifyzárně při otevřených fýzách, jinak Schöttleho oblast) v 30° flexi',
    ],
    rehabMilestonesCs:
      'Postupné zatěžování 2–4 týdny, mobilizace do 90° v prvních 4 týdnech, návrat ke sportu za 5–6 měsíců.',
    pitfallsCs: [
      'Příliš proximální ukotvení v šlaše kvadricepsu zhoršuje kontrolu distálního pólu pately',
      'Přepětí štěpu na femorálním úponu omezuje flexi',
    ],
    expectedBenefitMechanismCs:
      'Vytváří proximální mediální dynamicko-statickou zábranu nad horním pólem pately bez rizika patelární fraktury či poranění kloubní chrupavky tunely.',
    mainRisksCs: [
      'Roztažení měkkotkáňového ukotvení v šlaše kvadricepsu nebo suboptimální izometrie',
      'Femorální malpozice způsobující mediální bolest či ztrátu flexe',
    ],
    alternativeSummaryCs:
      'Anatomická rekonstrukce MPFL (u zralého skeletu) nebo fyze šetřící MPFL (u otevřených fýz).',
    evidenceIds: ['esska_2024_part2', 'doyle_2025_pediatric_mpfl', 'nelitz_2013_pediatric'],
  },

  tto_elmslie_trillat: {
    id: 'tto_elmslie_trillat',
    nameCs: 'Medializační osteotomie tuberositas tibiae (dle Elmslie–Trillat)',
    shortNameCs: 'Medializační TTO',
    category: 'distal_realignment',
    indicationsCs: [
      'Pravá lateralizace tuberositas tibiae (CT TT–TG ≥ 20 mm; MRI ≥ 15 mm) při uzavřených fýzách, vyloučení klamné torze/medializace žlábku A klinicky korelujícím maltrackingu (J-sign / revize)',
      'OPI bez současné potřeby distalizace (normální CDI a SPE) a bez pokročilé mediální chondropatie; zvýšené TT–TG samotné neprokazuje potřebu medializace (PMC10722933)',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky (riziko předčasné epifyzeodézy apofýzy TT a genu recurvatum)',
      'Mediální či pokročilá difuzní patelofemorální artróza',
      'Falešně zvýšené TT–TG při normálním TT–PCL (< 21 mm), medializovaném žlábku či izolované torzní vadě',
    ],
    keyStepsCs: [
      'Plochá osteotomie TT v délce 5–6 cm se zachováním distálního periostálního pantu',
      'Medializace k dosažení cílového TT–TG 10–15 mm na CT (resp. 8–13 mm na MRI)',
      'Osteosyntéza 2 bikortikálními tahovými šrouby',
    ],
    rehabMilestonesCs:
      'Odlehčení o berlích 6 týdnů do RTG známek hojení osteotomie před plnou zátěží.',
    pitfallsCs: [
      'Nadměrná medializace (TT–TG < 8–10 mm) přetěžuje mediální facetu',
      'Tenký kostní blok zvyšuje riziko fraktury nebo pseudoartrózy TT',
    ],
    expectedBenefitMechanismCs:
      'Snižuje laterální složku tahu extenzorového aparátu (Q-úhel / vektor TT–TG) a snižuje zátěž rekonstruovaného MPFL štěpu.',
    mainRisksCs: [
      'Překorekce s mediálním přetížením a iatrogenní mediální chondropatií/subluxací',
      'Pakloub nebo fraktura tuberositas tibiae, prominence šroubů vyžadující extrakci',
    ],
    alternativeSummaryCs:
      'Izolovaná rekonstrukce MPFL (PMC10722933 neprokázal rozdíl reluxací oproti MPFLR+TTO ani při TT–TG > 20 mm, s vědomím retrospektivních limitací), Fulkersonova anteromedializace nebo derotační osteotomie.',
    evidenceIds: ['dejour_1994', 'dejour_2021_guidelines', 'seitlinger_2012_ttpcl', 'white_2021_radiologic', 'guevel_2023_tto_mpfl'],
  },

  tto_distalization: {
    id: 'tto_distalization',
    nameCs: 'Distalizační osteotomie tuberositas tibiae (korekce patella alta)',
    shortNameCs: 'Distalizační TTO',
    category: 'distal_realignment',
    indicationsCs: [
      'OPI s klinickým maltrackingem (výrazný J-sign / selhání MPFL) při diagnostickém CDI > 1,20 či prognostickém prahu CDI > 1,30 (Dandu 2025) a zohlednění SPE (Pintore 2026 hodnotí efekt distalizace, není však samostatnou indikací)',
      'Ani CDI > 1,20, ani CDI > 1,30, ani abnormální SPE samy o sobě automaticky neindikují distalizaci TT',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky',
      'Normální výška pately nebo patella baja (CDI < 0,80)',
      'Izolovaná přední bolest bez objektivní instability a bez patella alta',
    ],
    keyStepsCs: [
      'Kompletní osteotomie TT a resekce distální kostní lamely dle plánovaného posunu',
      'Klinický cíl: obnovení časného engagementu pro snížení recidiv a zlepšení funkce při zachování prevence iatrogenní patella baja (orientačně CDI ~1,00–1,10 dle Dejour 2021)',
      'Pevná bikortikální fixace 2–3 tahovými šrouby',
    ],
    rehabMilestonesCs:
      'Odlehčení o berlích 6 týdnů, limitace aktivní extenze proti odporu do zhojení osteotomie.',
    pitfallsCs: [
      'Nadměrná distalizace vede k patella baja a bolestivému impingementu či ztrátě flexe',
      'Ztráta distálního pantu vyžaduje stabilní kompresní fixaci proti vytržení m. quadriceps',
    ],
    expectedBenefitMechanismCs:
      'Posouvá patelu distálně tak, aby vstupovala do kostního vedení trochley v nižším úhlu flexe a zlepšila funkční kontakt (SPE dle Pintore 2026).',
    mainRisksCs: [
      'Iatrogenní patella baja a zvýšení kontaktních tlaků v PF kloubu (zejména při normálním SPE)',
      'Avulze osteotomovaného bloku, pakloub nebo lokální iritace šrouby',
    ],
    alternativeSummaryCs:
      'Kombinovaná medializační + distalizační TTO (při současném vysokém TT–TG) nebo izolovaná MPFL rekonstrukce u CDI > 1,20 či > 1,30 bez výrazného J-signu / funkčního deficitu.',
    evidenceIds: ['dejour_1994', 'dejour_2021_guidelines', 'dandu_2025_mpfl_failure', 'pintore_2026_spe_distalization'],
  },

  tto_combined_medial_distal: {
    id: 'tto_combined_medial_distal',
    nameCs: 'Kombinovaná osteotomie tuberositas tibiae (medializace + distalizace)',
    shortNameCs: 'Kombinovaná TTO (M + D)',
    category: 'distal_realignment',
    indicationsCs: [
      'Současná přítomnost pravé lateralizace TT (CT TT–TG ≥ 20 mm / MRI ≥ 15 mm) A významné patella alta (CDI ≥ 1,30 či > 1,20 s SPE < 0,45 / J-signem) u OPI',
      'Uzavřené růstové ploténky a selhání konzervativní léčby či předchozí izolované stabilizace',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky',
      'Patella baja (CDI < 0,80) nebo pokročilá mediální/difuzní PF artróza',
      'Falešně zvýšené TT–TG způsobené čistě torzní vadou či medializovaným žlábkem',
    ],
    keyStepsCs: [
      'Kompletní třídimenzionální osteotomie TT s resekcí distální kostní ploténky a šikmým či stupňovitým posunem',
      'Současná distalizace (cíl CDI 1,00–1,10) a medializace (cíl CT TT–TG 10–15 mm / MRI 8–13 mm)',
      'Stabilní fixace 2–3 bikortikálními tahovými šrouby (při laterální chondropatii s šikmou ventralizací)',
    ],
    rehabMilestonesCs:
      'Šetření s oporou berlí 6–8 týdnů do RTG konsolidace, postupná rehabilitace flexe, návrat ke sportu po 6–9 měsících.',
    pitfallsCs: [
      'Vyšší mechanické oslabení proximální tibie po odpojení distálního pantu',
      'Riziko přepětí PF kloubu při současné nadměrné medializaci i distalizaci',
    ],
    expectedBenefitMechanismCs:
      'Řeší oba distální biomechanické vektory v jedné době: zkracuje dráhu bez kostěného vedení (alta) a snižuje laterální valgo-extenzorový vektor (TT–TG).',
    mainRisksCs: [
      'Fraktura proximální tibie, opožděné hojení či pakloub po úplném uvolnění bloku',
      'Overkorekce (patella baja + mediální přetížení)',
    ],
    alternativeSummaryCs:
      'Izolovaná medializace TT nebo izolovaná distalizace TT (pokud je jeden z obou parametrů jen mírně hraniční) případně kombinovaná s Fulkersonovou ventralizací.',
    evidenceIds: ['dejour_2021_guidelines', 'dejour_1994', 'dandu_2025_mpfl_failure', 'fulkerson_1990_amz', 'guevel_2023_tto_mpfl', 'pintore_2026_spe_distalization'],
  },

  tto_fulkerson: {
    id: 'tto_fulkerson',
    nameCs: 'Anteromedializační osteotomie tuberositas tibiae (dle Fulkersona)',
    shortNameCs: 'Anteromedializace (Fulkerson)',
    category: 'distal_realignment',
    indicationsCs: [
      'Patologicky zvýšené TT–TG (CT ≥ 20 mm / MRI ≥ 15 mm) v kombinaci s fokální laterální nebo distální PF chondropatií (ICRS II–IV)',
      'Refrakterní bolestivý laterální maltracking s fokální chondropatií po neefektivní ≥ 6měsíční RHB (bez nutnosti MPFL při absenci instability)',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky',
      'Izolovaná mediální nebo proximální chondropatie pately',
      'Pokročilá difuzní patelofemorální artróza (Iwano III–IV)',
    ],
    keyStepsCs: [
      'Šikmá osteotomie TT pod úhlem 30–45° bez kostního štěpu',
      'Posun bloku současně mediálně i ventrálně k odlehčení laterální/distální facety',
      'Fixace 2 kortikálními šrouby se zanořenými hlavičkami',
    ],
    rehabMilestonesCs:
      'Šetření končetiny 6 týdnů do RTG konsolidace, plná zátěž od 6.–8. týdne, sport za 6 měsíců.',
    pitfallsCs: [
      'Vyšší riziko zlomeniny proximální tibie při strmém řezu a časném došlapu',
      'Ochrana n. peroneus a zadního kortikálního obalu',
    ],
    expectedBenefitMechanismCs:
      'Snižuje laterální tah a současnou ventralizací (elevací tuberosity) redukuje kontaktní tlak na poškozenou laterální a distální facetu pately.',
    mainRisksCs: [
      'Zlomenina proximální tibie v místě šikmého řezu při předčasné zátěži',
      'Přenesení tlaku na proximální/mediální facetu (kontraindikováno u mediálních defektů)',
    ],
    alternativeSummaryCs:
      'Prostá medializace dle Elmslie–Trillat (pokud není fokální chondropatie) nebo biologická obnova chrupavky.',
    evidenceIds: ['fulkerson_1990_amz', 'dejour_2021_guidelines'],
  },

  trochleoplasty_bereiter_dejour: {
    id: 'trochleoplasty_bereiter_dejour',
    nameCs: 'Sulcus-deepening trochleoplastika (dle Bereitera nebo Dejoura)',
    shortNameCs: 'Sulcus-deepening trochleoplastika',
    category: 'trochlear_contouring',
    indicationsCs: [
      'Těžká trochleární dysplazie Dejour typ B nebo D (či Dejour 3.0 typ 3 / centrální bump ≥ 5 mm) s výrazným J-signem a zachovalou chrupavkou při uzavřených fýzách a OPI',
      'Vybrané refrakterní případy typu C / Dejour 3.0 typ 2 s výrazným J-signem a oploštělou laterální facetou (Dejour 3.0 byl validován diagnosticky, nikoli jako přímý prediktor přínosu trochleoplastiky)',
      'V kombinaci s rekonstrukcí MPFL dle komparativních nerandomizovaných a observačních studií (Aljadaan 2025; bez RCT důkazu nadřazenosti)',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky',
      'Lehká trochleární dysplazie Dejour typ A nebo Dejour 3.0 typ 1',
      'Pokročilá patelofemorální artróza nebo rozsáhlá trochleární chondropatie',
      'Bolest bez objektivní instability',
    ],
    keyStepsCs: [
      'Oddělení osteochondrálního laloku (Bereiter/Dejour) a odstranění supratrochleární prominence (bumpu)',
      'Vyhloubení nového sulku s korekcí lateralizace a refixace laloku',
      'Vždy doplnit anatomickou rekonstrukci MPFL',
    ],
    rehabMilestonesCs:
      'Okamžitá časná CPM / pasivní mobilizace proti artrofibróze, částečná zátěž 4–6 týdnů, sport od 6.–9. měsíce.',
    pitfallsCs: [
      'Pooperační ztuhlost kolene (artrofibróza) bez okamžité mobilizace',
      'Provedení bez současné stabilizace MPFL zvyšuje reziduální instabilitu (Aljadaan 2025)',
    ],
    expectedBenefitMechanismCs:
      'Odstraňuje supratrochleární kostěný bump vyhazující patelu z osy a vytváří konkávní trochleární žlábek pro bezpečné kostěné vedení v časné flexi.',
    mainRisksCs: [
      'Artrofibróza a omezení flexe kolene, chondrolýza nebo akcelerace PF artrózy',
      'Zlomenina či nekróza osteochondrálního laloku při příliš tenké preparaci',
    ],
    alternativeSummaryCs:
      'Rekonstrukce MPFL s korekcí distálního či rotačního alignmentu (u střední dysplazie Dejour C bez výrazného bumpu či při otevřených fýzách).',
    evidenceIds: [
      'dejour_2007_dysplasia',
      'dejour_2025_mri_v3',
      'aljadaan_2025_trochleoplasty',
      'dandu_2025_mpfl_failure',
    ],
  },

  derotation_dfo: {
    id: 'derotation_dfo',
    nameCs: 'Zevně-derotační osteotomie distálního femuru (DDFO)',
    shortNameCs: 'Derotační osteotomie femuru',
    category: 'rotational_coronal_osteotomy',
    indicationsCs: [
      'Patologicky zvýšená femorální anteverze (literární hranice 20–30°, v PFTP > 25–30° na CT) při recidivující OPI',
      'Kombinace s rekonstrukcí MPFL (často přednostně před slepou medializací TT při normálním TT–PCL)',
    ],
    contraindicationsCs: [
      'Normální femorální anteverze (< 20°)',
      'Indikace bez CT torzního profilu dolních končetin',
      'Izolovaná bolest bez instability a bez torzní symptomatologie',
    ],
    keyStepsCs: [
      'Předoperační CT torzní profil dolních končetin',
      'Suprakondylická osteotomie se ZEVNÍ rotací distálního segmentu k cílové anteverzi ~12–15°',
      'Úhlově stabilní dlahová fixace + současná rekonstrukce MPFL',
    ],
    rehabMilestonesCs:
      'Odlehčení o berlích 6–8 týdnů do RTG zhojení, časné cvičení hybnosti bez rotačního stresu.',
    pitfallsCs: [
      'Záměna směru rotace nebo nechtěná změna frontální osy kolene',
    ],
    expectedBenefitMechanismCs:
      'Otáčí trochleární žlábek zevně vůči kyčli a odstraňuje dynamické vnitřněrotační vbočení femuru při chůzi a doskoku, které přetěžuje MPFL.',
    mainRisksCs: [
      'Pakloub nebo ztráta korekce, změna mechanické frontální osy (varus/valgus)',
      'Podráždění měkkých tkání dlahou, nutnost extrakce OS materiálu',
    ],
    alternativeSummaryCs:
      'MPFL rekonstrukce s pečlivým vyhodnocením v hraniční šedé zóně 20–29° (Klasan 2024).',
    evidenceIds: ['klasan_2024_dfo', 'dejour_2025_current'],
  },

  derotation_tibial: {
    id: 'derotation_tibial',
    nameCs: 'Vnitřně-derotační osteotomie tibie',
    shortNameCs: 'Derotační osteotomie tibie',
    category: 'rotational_coronal_osteotomy',
    indicationsCs: [
      'Výrazná zevní tibiální torze (> 35–40° na CT) u pacientů s recidivující patelární instabilitou',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky',
      'Normální tibiální torze (≤ 30°)',
    ],
    keyStepsCs: [
      'Supratuberkulární nebo infratuberkulární osteotomie tibie (při větší korekci s osteotomií fibuly)',
      'Vnitřní rotace distální tibie ke snížení dynamického laterálního vektoru',
      'Úhlově stabilní dlahová osteosyntéza + kontrola n. peroneus',
    ],
    rehabMilestonesCs:
      'Odlehčení 6–8 týdnů, monitorace neurovaskulárního stavu a prevence kompartment syndromu.',
    pitfallsCs: [
      'Riziko poranění n. peroneus communis při osteotomii fibuly a korekci torze',
    ],
    expectedBenefitMechanismCs:
      'Vnitřní rotací bérce vrací tuberositas tibiae i vektor nohy do fyziologické osy a odstraňuje dynamické stáčení tibie zevně.',
    mainRisksCs: [
      'Léze n. peroneus communis nebo kompartment syndrom bérce',
      'Opožděné hojení či pakloub osteotomie tibie/fibuly',
    ],
    alternativeSummaryCs:
      'Supratuberkulární korekce s MPFL vs. cílená TTO pouze pokud je prokázáno patologické TT–PCL.',
    evidenceIds: ['dickschas_2017_torsion', 'dejour_2025_current'],
  },

  varus_dfo: {
    id: 'varus_dfo',
    nameCs: 'Varizační osteotomie distálního femuru (DFO)',
    shortNameCs: 'Varizační osteotomie femuru',
    category: 'rotational_coronal_osteotomy',
    indicationsCs: [
      'Významná valgozita kolene (> 5° mechanický valgus HKA na dlouhé ose DK) vycházející z femuru (mLDFA < 85°) u skeletálně zralých pacientů s OPI',
    ],
    contraindicationsCs: [
      'Otevřené růstové ploténky (zde indikována mediální hemiepifyzeodéza)',
      'Pokročilá mediální gonartróza',
      'Izolovaná tibiální valgozita (MPTA > 90° při normálním mLDFA) – tam patří varizační osteotomie tibie',
    ],
    keyStepsCs: [
      'Dlouhý RTG snímek DK ve stoje s analýzou mLDFA a MPTA',
      'Mediální zavírací nebo laterální otevírací suprakondylická osteotomie femuru',
      'Korekce mechanické osy do neutrální pozice (0–1°) + MPFL dle nálezu',
    ],
    rehabMilestonesCs:
      'Částečná zátěž 6–8 týdnů dle RTG hojení, časná mobilizace kolene.',
    pitfallsCs: [
      'Překorekce do varozity vede k přetížení mediálního kompartmentu',
      'Provedení femorální DFO při primárně tibiální deformitě (MPTA > 90°) vytváří šikmou kloubní linii',
    ],
    expectedBenefitMechanismCs:
      'Neutralizací valgózní mechanické osy snižuje laterálně směřující Q-úhel a chronické přetížení laterálního kompartmentu i MPFL.',
    mainRisksCs: [
      'Překorekce do varozity s mediální gonartrózou, šikmá kloubní linie při špatné etáži',
      'Pakloub, ztuhlost kolene či iritace implantátem',
    ],
    alternativeSummaryCs:
      'Varizační osteotomie proximální tibie (při MPTA > 90° a normálním mLDFA) nebo mediální hemiepifyzeodéza u otevřených fýz.',
    evidenceIds: ['dejour_2025_current', 'dejour_2021_guidelines'],
  },

  guided_growth_valgus: {
    id: 'guided_growth_valgus',
    nameCs: 'Řízený růst – dočasná mediální hemiepifyzeodéza',
    shortNameCs: 'Řízený růst',
    category: 'rotational_coronal_osteotomy',
    indicationsCs: [
      'Významná valgozita kolene (HKA > 5°) u pacientů s otevřenými růstovými ploténkami a dostatečným růstovým potenciálem (lokalizace dle mLDFA/MPTA)',
    ],
    contraindicationsCs: [
      'Uzavřené nebo téměř uzavřené růstové ploténky (bez růstového potenciálu)',
      'Normální koronární osa (HKA ≤ 5°)',
    ],
    keyStepsCs: [
      'Extraperiostální dlaha (tension-band plate) mediálně přes distální femorální nebo proximální tibiální fýzu dle mLDFA/MPTA',
      'Pravidelné RTG kontroly každých 3–6 měsíců a včasná extrakce při dosažení neutrální osy',
    ],
    rehabMilestonesCs:
      'Okamžitá plná zátěž a časná mobilizace bez sádrové fixace.',
    pitfallsCs: [
      'Rebound fenomén po předčasné extrakci nebo překorekce do varu při zanedbání kontrol',
    ],
    expectedBenefitMechanismCs:
      'Využívá reziduální asymetrický růst mediální a laterální části fýzy k postupnému narovnání mechanické osy bez kostní osteotomie.',
    mainRisksCs: [
      'Překorekce do varozity nebo rebound deformita po odstranění dlahy',
      'Nedostatečná korekce při pozdní indikaci těsně před uzávěrem fýz',
    ],
    alternativeSummaryCs:
      'Fyze šetřící MPFL rekonstrukce samostatně (u mírné odchylky) nebo varizační DFO po ukončení růstu.',
    evidenceIds: ['nelitz_2013_pediatric', 'esska_2024_part2'],
  },

  lateral_lengthening: {
    id: 'lateral_lengthening',
    nameCs: 'Selektivní prodloužení laterálního retinakula (Z-plastika)',
    shortNameCs: 'Selektivní prodloužení LR',
    category: 'lateral_release_lengthening',
    indicationsCs: [
      'Přídatný výkon k MPFL rekonstrukci při nekorigovatelném pasivním laterálním tiltu nebo fixované lateralizaci pately (Migliorini 2021)',
    ],
    contraindicationsCs: [
      'Izolované provedení bez stabilizace mediálních struktur (u instability absolutně kontraindikováno)',
      'Pasivně korigovatelný tilt a volné laterální retinakulum',
    ],
    keyStepsCs: [
      'Subsynoviální oddělení povrchové a hluboké vrstvy laterálního retinakula',
      'Z-prodloužení a sešití okrajů v neutrálním napětí při zachování kontinuity retinakula',
    ],
    rehabMilestonesCs:
      'Shodné s primárním stabilizačním výkonem (MPFL / TTO).',
    pitfallsCs: [
      'Nadměrné uvolnění bez sešití se chová jako prostý lateral release s rizikem mediální instability',
    ],
    expectedBenefitMechanismCs:
      'Uvolňuje patologický laterální tah zkráceného retinakula při zachování jeho funkce jako pasivní zábrany proti mediální luxaci.',
    mainRisksCs: [
      'Iatrogenní mediální subluxace pately při nedostatečné sutuře či chybném výběru pacienta',
      'Pooperační hematom nebo přetrvávající zbytkový tilt bez korekce trochley',
    ],
    alternativeSummaryCs:
      'Korekce základního kostního driveru (trochleoplastika/MPFL) bez zásahu na retinakulu při korigovatelném tiltu.',
    evidenceIds: ['migliorini_2021_lateral_release', 'dejour_2025_current'],
  },

  ocf_fixation: {
    id: 'ocf_fixation',
    nameCs: 'Refixace osteochondrálního fragmentu',
    shortNameCs: 'Refixace OCF fragmentu',
    category: 'cartilage_acute',
    indicationsCs: [
      'Akutní či symptomatický dislokovaný osteochondrální / chondrální fragment (zejména ≥ 1 cm² / ≥ 10 mm v kontaktní zóně dle ESSKA 2024)',
    ],
    contraindicationsCs: [
      'Drobné izolované marginální avulze mediální hrany pately bez postižení kloubní plochy',
      'Tříštivý nebo devitalizovaný čistě chondrální fragment nevhodný k osteosyntéze (zde volit biologickou obnovu)',
    ],
    keyStepsCs: [
      'Včasná revize kloubu se zachováním a anatomickou repozicí fragmentu před prostou exstirpací (ESSKA 2024)',
      'Fixace vstřebatelnými piny, šipkami či zanořenými mini-šrouby',
      'Při vzniku v důsledku luxace pately doplnit souběžnou stabilizaci MPFL',
    ],
    rehabMilestonesCs:
      'Odlehčení či omezení hluboké flexe 6 týdnů dle lokalizace defektu, časné CPM.',
    pitfallsCs: [
      'Prostá exstirpace většího fragmentu z kontaktní zóny vede k časné PF artróze',
      'Prominence fixačního materiálu poškozuje protilehlou chrupavku',
    ],
    expectedBenefitMechanismCs:
      'Zachovává vlastní hyalinní chrupavku a subchondrální kost kloubního povrchu a brání vzniku předčasné posttraumatické PF artrózy.',
    mainRisksCs: [
      'Nehojení či resorpce fragmentu, mechanická prominence implantátu poškozující protilehlý kondyl/facetu',
      'Pooperační ztuhlost kolene při nutnosti šetření zátěže',
    ],
    alternativeSummaryCs:
      'Biologická rekonstrukce defektu (AMIC / MACI / OATS), pokud je fragment rozdrobený či bez kostní lamely.',
    evidenceIds: ['esska_2024_part1', 'esska_2024_part2'],
  },

  cartilage_restoration: {
    id: 'cartilage_restoration',
    nameCs: 'Rekonstrukční výkony na chrupavce (AMIC / MACI / mozaiková plastika)',
    shortNameCs: 'Rekonstrukce chrupavky',
    category: 'cartilage_acute',
    indicationsCs: [
      'Symptomatický fokální defekt chrupavky plné tloušťky (ICRS III–IV, zejména ≥ 1 cm² v kontaktní zóně)',
      'Defekt po nefixovatelném OCF fragmentu (v kombinaci se stabilizací u instability, nebo samostatně bez MPFL u čisté bolesti)',
    ],
    contraindicationsCs: [
      'Pokročilá difuzní patelofemorální artróza (Iwano III–IV)',
      'Izolovaná rekonstrukce chrupavky bez řešení aktivní patelární instability nebo výrazného maltrackingu',
    ],
    keyStepsCs: [
      'Debridement okrajů defektu do stabilní kolmé zdravé chrupavky',
      'Výplň defektu metodou AMIC, MACI nebo osteochondrálním transferem (OATS)',
      'U instability kombinovat se stabilizací MPFL, případně s odlehčující Fulkersonovou AMZ',
    ],
    rehabMilestonesCs:
      'CPM mobilizace, omezení zatěžování v hluboké flexi 6–8 týdnů, sport po 6–9 měsících.',
    pitfallsCs: [
      'Ošetření chrupavky bez korekce patologické biomechaniky vede k selhání výplně',
    ],
    expectedBenefitMechanismCs:
      'Vytváří náhradní chrupavčitou tkáň v místě plně tloušťkového defektu a snižuje mechanickou bolest i progresi defektu.',
    mainRisksCs: [
      'Selhání integrace nebo hypertrofie štěpu, omezení hybnosti při pomalé mobilizaci',
      'Odběrová morbidita (u OATS) a dlouhá rekonvalescence (6–9 měsíců)',
    ],
    alternativeSummaryCs:
      'Anatomická refixace původního OCF fragmentu (v akutní fázi) nebo odlehčující Fulkersonova AMZ / konzervativní léčba.',
    evidenceIds: ['esska_2024_part2', 'fulkerson_1990_amz'],
  },

  revision_stabilization: {
    id: 'revision_stabilization',
    nameCs: 'Revizní stabilizační výkony (korekce tunelu, štěpu a opomenutých driverů)',
    shortNameCs: 'Revizní výkony',
    category: 'revision_surgery',
    indicationsCs: [
      'Recidivující či přetrvávající objektivní instabilita po předchozí stabilizační operaci (MPFL, TTO nebo kombinované)',
      'Zjištěná malpozice femorálního tunelu, osteolýza/rozšíření tunelu, ruptura/elongace štěpu nebo přehlédnuté kostní drivery',
    ],
    contraindicationsCs: [
      'Čistá přední bolest po operaci s intaktním stabilním štěpem a negativním apprehension testem bez mechanické příčiny',
      'Provádění revizního MPFL bez zjištění a řešení příčiny selhání primárního výkonu',
    ],
    keyStepsCs: [
      'Detailní CT/MRI analýza polohy tunelů, stavu štěpu, kolize implantátů a opomenutých kostních odchylek (bump, alta, TT–TG, torze, valgus)',
      'Anatomická repozice tunelu do Schöttleho bodu (při osteolýze zvážit dvoudobý výkon se spongioplastikou) nebo volba MQTFL',
      'Současná cílená korekce přehlédnutého kostního driveru a případná extrakce kolidujícího materiálu',
    ],
    rehabMilestonesCs:
      'Dle rozsahu revizní kostní a měkkotkáňové rekonstrukce; obvykle 6 týdnů šetření při kostní korekci, návrat ke sportu po 6–9 měsících.',
    pitfallsCs: [
      'Opakování izolované rekonstrukce MPFL bez řešení bumpu, patella alta nebo torze vede k opakovanému selhání',
      'Spěšné kotvení do osteolytického tunelu bez kostního štěpu',
    ],
    expectedBenefitMechanismCs:
      'Odstraňuje konkrétní technickou nebo biomechanickou příčinu předchozího selhání (malpozice tunelu, neřešený kostní driver) a obnovuje izometrickou stabilitu.',
    mainRisksCs: [
      'Rozšíření tunelů vyžadující dvoudobý výkon, riziko fraktury pately či kondylu při opakovaném vrtání',
      'Vyšší riziko artrofibrózy a progrese PF chondropatie po opakovaných intervencích',
    ],
    alternativeSummaryCs:
      'Dvoudobá revize se spongioplastikou, šetřící MQTFL při poškození pately, nebo specializovaná konzervativní léčba u pokročilé artrózy.',
    evidenceIds: ['esska_2024_part2', 'dejour_2025_current', 'dandu_2025_mpfl_failure'],
  },

  grammont_roux_goldthwait: {
    id: 'grammont_roux_goldthwait',
    nameCs: 'Měkkotkáňová distální realignace (modifikace dle Grammonta / Roux–Goldthwait)',
    shortNameCs: 'Měkkotkáňová distální plastika',
    category: 'distal_realignment',
    indicationsCs: [
      'Otevřené růstové ploténky s výrazně patologickým TT–TG nebo habituální luxací, kde nelze provést kostní TTO',
    ],
    contraindicationsCs: [
      'Uzavřené růstové ploténky (zde je spolehlivější kostní TTO)',
    ],
    keyStepsCs: [
      'Grammont: mediální posun šlachy čéšky s tenkou periostální chlopní bez porušení fýzy',
      'Roux–Goldthwait: podélné rozštěpení lig. patellae a přenos laterální poloviny mediálně',
    ],
    rehabMilestonesCs:
      'Ortéza v extenzi 4–6 týdnů, postupné zatěžování pod dohledem dětského ortopeda.',
    pitfallsCs: [
      'Riziko poranění přední části proximální tibiální apofýzy při hluboké preparaci',
    ],
    expectedBenefitMechanismCs:
      'Měkkotkáňově posouvá distální vektor patelární šlachy mediálně bez narušení otevřené apofýzy tuberositas tibiae.',
    mainRisksCs: [
      'Poranění tibiální apofýzy s následným genu recurvatum',
      'Méně předvídatelná korekce oproti kostní TTO u dospělých',
    ],
    alternativeSummaryCs:
      'Fyze šetřící MPFL rekonstrukce samostatně s případnou kostní TTO až po uzávěru růstových plotének.',
    evidenceIds: ['nelitz_2013_pediatric', 'esska_2024_part2'],
  },

  isolated_lateral_release: {
    id: 'isolated_lateral_release',
    nameCs: 'Izolovaný lateral release (uvolnění laterálního retinakula)',
    shortNameCs: 'Izolovaný lateral release',
    category: 'lateral_release_lengthening',
    indicationsCs: [
      'U patelární instability NEMÁ opodstatněnou indikaci',
    ],
    contraindicationsCs: [
      'Jakákoli forma patelární instability nebo hyperlaxity',
      'Trochleární dysplazie či patella alta',
    ],
    keyStepsCs: [
      'Výkon nedoporučen – pouze selektivně laterální prodloužení jako doplněk MPFL při prokázaném zkrácení.',
    ],
    rehabMilestonesCs: 'N/A – postup je u instability kontraindikován.',
    pitfallsCs: [
      'Neřeší mediální insuficienci MPFL a nese riziko iatrogenní mediální luxace pately',
    ],
    expectedBenefitMechanismCs:
      'U instability nepřináší stabilizační benefit; protětí retinakula dále oslabuje boční vedení pately.',
    mainRisksCs: [
      'Iatrogenní mediální instabilita pately a zhoršení bolesti',
    ],
    alternativeSummaryCs:
      'Selektivní laterální retinakulární prodloužení (Z-plastika) jako doplněk k MPFL při nekorigovatelném tiltu.',
    evidenceIds: ['migliorini_2021_lateral_release', 'esska_2024_part2'],
  },
};

export function getProcedureCatalogList(): ProcedureCatalogItem[] {
  return Object.values(PROCEDURE_CATALOG);
}
