# Klinická a technická dokumentace aplikace Patellofemoral Treatment Planner (PFTP)

> **UPOZORNĚNÍ KE STATUSU NÁSTROJE:**  
> **Patellofemoral Treatment Planner (PFTP)** je **odborně nevalidovaný podpůrný rozhodovací nástroj**.  
> **Automatické unit a integrační testy neprokazují klinickou validitu ani bezpečnost v praxi.**  
> Konečná diagnostická rozvaha, operační indikace, volba konkrétní techniky a zohlednění preferencí pacienta náleží vždy výhradně ošetřujícímu ortopedickému chirurgovi. Systém nevypočítává žádnou vlastní procentuální jistotu doporučení ani vlastní GRADE skóre.

---

## 1. Architektura, datové toky a ochrana osobních údajů

- **Deterministický rozhodovací engine (`src/engine/*`, `src/procedures/*`, `src/rules/decisionRulesDb.ts`)**:  
  Veškeré vyhodnocování probíhá lokálně deterministickými funkcemi bez náhodnosti a bez mutace vstupního objektu `PatientCase`. Identický vstup poskytuje při opakovaném spuštění bitově shodný výstup.
- **Základní zobrazovací formulář (pouze 5 numerických vstupů)**:  
  1. Caton–Deschampsův index (`CDI`, bezrozměrný poměr `AT / AP`, norma `0,80–1,20`)  
  2. `TT–TG` vzdálenost (`mm`) s povinným výběrem modality (`CT` práh `≥ 20 mm` vs. `MRI` práh `≥ 15 mm`)  
  3. Sulcus angle (`SA`, `°`, norma `< 157°`)  
  4. Lateral trochlear inclination (`LTI`, `°`, norma `≥ 14°`)  
  5. Central trochlear bump (`mm`, norma `< 5 mm`)  
  Doplňkové panely (`SPE`, `TT–PCL`/medializace žlábku/TF rotace, torzní profil, `HKA`/`mLDFA`/`MPTA`, revizní diagnostika) vznikají podmíněně až při klinické či zobrazovací indikaci (`evaluateConditionalDiagnostics`).
- **Ochrana osobních údajů (Privacy & Security)**:  
  - Zdrojový kód neukládá osobní údaje pacienta do `localStorage`, `sessionStorage`, `indexedDB` ani do databáze (`audit18Scenarios.test.ts` toto kontroluje automaticky napříč `src/`).  
  - Pacientský případ žije výhradně v prchavé paměti aktuální relace prohlížeče.  
  - Volitelné AI vysvětlení (`/api/explain` v `server.ts`) volá server-side Gemini API s `store: false` a **neodesílá** volnou klinickou poznámku (`clinicalNote`).  
  - Export reportu podporuje jedním kliknutím anonymizaci náhledu, tisku i binárního PDF (`%PDF-1.4`) s odstraněním data, poznámky a identifikátorů.

---

## 2. Dokumentace aktivních rozhodovacích pravidel (databáze v2.2.0-ebm, revize 2026-12-22)

Engine striktně odděluje **tři druhy medicínské evidence**:
1. **Diagnostická evidence** – parametr identifikuje anatomickou abnormalitu.
2. **Prognostická evidence** – parametr předpovídá recidivu nebo selhání léčby v konkrétní studované kohortě.
3. **Terapeutická evidence** – evidence dokládá, zda konkrétní výkon zlepší klinický výsledek (snížení recidiv, funkce `Kujala`/`Lysholm`/`BPII`, bilance komplikací) oproti konzervativní léčbě či izolovanému MPFL.

Diagnostická validita ani prognostická asociace samy o sobě nikdy neprokazují indikaci konkrétní operace (`therapeutic.statusMet === false` a `indicationCriteriaMet === false` pro všechna diagnostická, prognostická i bezpečnostní pravidla). Rozhodování upřednostňuje klinické výsledky před pouhou normalizací radiologických čísel a transparentně uvádí observační (`Level III–IV`) a konsenzuální (`Level V`) povahu důkazů bez `RCT` průkazu pro většinu kostních výkonů.

Engine zároveň striktně odděluje výsledky a rizikové faktory pro tři populace bez automatického přenosu mezi nimi:
- **Po první luxaci pately** (`first_time_dislocation`, validované `PISS`),
- **Po izolované rekonstrukci MPFL** (`isolated_mpfl`),
- **Po kombinovaných výkonech (MPFL + kostní korekce)** (`combined_procedures`).

### 2.1 Diagnostické hranice (`diagnostic_threshold`)
| ID | Verze | Název pravidla | Hlavní vstupy & prahy | Hlavní citace |
| --- | --- | --- | --- | --- |
| `PFTP-DIAG-001` | `1.1.0` | Trochleární dysplazie – kvalitativní (Dejour A–D) & kvantitativní MRI v3.0 | `SA ≥ 157°`, `LTI < 14°`, `bump ≥ 5 mm`, anatomicky neměřitelný `SA`/`LTI`; Dejour `A–D` bez cross-konverze | `dejour_2025_mri_v3` (`10.1002/ksa.12539`), `dejour_1994`, `barbosa_2023_imaging` |
| `PFTP-DIAG-002` | `1.1.0` | Lateralizace tuberositas tibiae (`TT–TG` CT vs. MRI a `TT–PCL`) | CT `≥ 20 mm`, MRI `≥ 15 mm`, `TT–PCL ≥ 21 / > 24 mm`; při chabém `TT–PCL` kontrola rotace/torze | `dejour_1994`, `dejour_2021_guidelines`, `seitlinger_2012_ttpcl`, `white_2021_radiologic` |
| `PFTP-DIAG-003` | `1.0.0` | Patella alta – Caton-Deschampsův index (`CDI > 1,20`) | `CDI > 1,20` (výrazná `≥ 1,30`, baja `< 0,80`), doplňkově `SPE < 0,45` | `dejour_1994`, `dejour_2021_guidelines`, `dandu_2025_mpfl_failure` |
| `PFTP-DIAG-004` | `1.0.0` | Rotační a frontální osová odchylka | Fem. anteverze `> 25°` (metodika Waidelich/Murphy/Hernandez), zevní torze tibie `> 35°`, HKA valgus `> 5°` | `klasan_2024_dfo`, `dickschas_2017_torsion`, `esska_2024_part1`, `dejour_2025_current` |

### 2.2 Rizikové faktory (`risk_factor`)
| ID | Verze | Název pravidla | Klinický význam | Hlavní citace |
| --- | --- | --- | --- | --- |
| `PFTP-RISK-001` | `2.1.0` | Prognostická stratifikace po 1. luxaci (`Huntington 2020` & `Balcarek PISS`) | Aplikuje se pouze u 1. luxace bez OCF; `Huntington 2020` (`DOI: 10.1177/0363546519888467`): trochleární dysplazie `OR 4,15`, TT–TG `OR 2,87`, otevřené fýzy `OR 2,72`, mladší věk `OR 2,61`, patella alta `OR 2,38` (bez sčítání/násobení OR a bez převodu na `%` pravděpodobnost) | `huntington_2020_recurrence`, `balcarek_2014_piss`, `esska_2024_part2` |
| `PFTP-RISK-002` | `2.1.0` | Prediktory selhání izolované rekonstrukce MPFL | `Dandu 2025` (`DOI: 10.1177/03635465241266594`): Dejour B/D s bumpem `OR 3,28`, `CDI > 1,3` `OR 2,72`, `TT–TG` statisticky nevýznamné; `PMID 33954219`: pozitivní preoperační J-sign `OR 3,04`. Vede k důkladnějšímu posouzení potřeby kombinované korekce, nikoliv automatické indikaci | `dandu_2025_mpfl_failure`, `pmid_33954219_jsign`, `dejour_2025_mri_v3`, `aljadaan_2025_trochleoplasty` |

### 2.3 Operační indikace (`surgical_indication`)
| ID | Verze | Název pravidla | Podmínky aktivace | Hlavní citace |
| --- | --- | --- | --- | --- |
| `PFTP-IND-001` | `1.1.0` | Dislokovaný osteochondrální / chondrální fragment | Dislokovaný OCF nebo defekt `≥ 1 cm²` v kontaktní zóně → časná refixace/obnova + MPFL | `esska_2024_part1`, `esska_2024_part2` |
| `PFTP-IND-002` | `1.2.0` | Recidivující nebo habituální instabilita – „menu à la carte“ | `≥ 2` luxace či habituální/fixovaná luxace → stabilizace MPFL + cílená korekce driverů | `dejour_2021_guidelines`, `dejour_2025_current`, `esska_2024_part2` |
| `PFTP-IND-003` | `1.1.0` | Subjektivní instabilita vs. bolestivý patelární syndrom | Vylučuje MPFL u bolesti bez pozitivity apprehension testu; u refrakterní subluxace vyžaduje selhání `≥ 3–6` měs. RHB | `dejour_2025_current`, `fulkerson_1990_amz` |
| `PFTP-IND-004` | `2.0.0` | Přídatné kostní korekce a bezpečnostní brány u zralého skeletu | Ověřuje příčinu `TT–TG`, CDI+SPE+J-sign pro distalizaci, multi-faktorovou bránu trochleoplastiky, torzní metodiky a brání mechanickému sčítání výkonů | `dejour_2021_guidelines`, `aljadaan_2025_trochleoplasty`, `klasan_2024_dfo`, `esska_2024_part2` |

### 2.4 Bezpečnostní kontraindikace (`safety_contraindication`)
| ID | Verze | Název pravidla | Blokované postupy | Hlavní citace |
| --- | --- | --- | --- | --- |
| `PFTP-SAFE-001` | `1.1.0` | Ochrana otevřených růstových plotének | Kontraindikuje TTO, trochleoplastiku a dospělé osteotomie u otevřených či neznámých mladistvých (`≤ 16` let) fýz; umožňuje fyze šetřící MPFL a řízený růst | `nelitz_2013_pediatric`, `doyle_2025_pediatric_mpfl`, `esska_2024_part2` |
| `PFTP-SAFE-002` | `1.0.0` | Ochrana při pokročilé PF artróze a fokální chondropatii | `Iwano III–IV` kontraindikuje trochleoplastiku, distalizaci i TTO; mediální patelární chondropatie kontraindikuje AMZ dle Fulkersona; trochleární defekt `ICRS III–IV` kontraindikuje trochleoplastiku | `fulkerson_1990_amz`, `esska_2024_part2`, `dejour_2025_current` |
| `PFTP-SAFE-003` | `1.0.0` | Patelární tilt vs. kontraktura a zákaz izolovaného lateral release | Izolovaný lateral release je trvale kontraindikován; povoleno pouze selektivní Z-prodloužení při nekorigovatelném tiltu v kombinaci s MPFL | `migliorini_2021_lateral_release`, `dejour_2025_current`, `esska_2024_part2` |

---

## 3. Seznam neověřených / neaktivních pravidel (`unverified_inactive`)

Následující pravidla jsou v databázi explicitně evidována pro transparentnost, ale funkce `evaluateDecisionRules()` je **trvale blokuje** (`activeInEngine: false`, `triggered: false`, `indicationCriteriaMet: false`), takže nikdy neovlivňují výstup ani doporučení enginu:

1. **`PFTP-UNVER-001` (`v0.1.0-draft`) – Statický klinický Q-úhel jako indikační hranice pro osteotomii tuberositas tibiae**  
   *Důvod vyřazení:* Nízká inter-rater reprodukovatelnost a falešné snížení při laterální subluxaci pately; nahrazeno CT/MRI `TT–TG` a `TT–PCL` (`white_2021_radiologic`, `esska_2024_part1`).
2. **`PFTP-UNVER-002` (`v0.1.0-draft`) – Univerzální povinný numerický práh pro rutinní kostní osteotomii u mírné patella alta (`CDI 1,21–1,25`)**  
   *Důvod vyřazení:* Konsenzus `ESSKA 2024 Part 2` výslovně odmítá stanovit univerzální povinný numerický cut-off; hrozí iatrogenní patella baja a PF přetížení.
3. **`PFTP-UNVER-003` (`v0.1.0-draft`) – Dynamická 4D-CT / dynamická MRI jako samostatný operační práh**  
   *Důvod vyřazení:* Chybějící standardizace akvizičních protokolů a nevalidované univerzální operační hranice (`white_2021_radiologic`, `barbosa_2023_imaging`).

---

## 4. Kontrola výpočtů, jednotek, odkazů a chování při chybějících údajích

- **Výpočty poměrů a validace rozsahů (`src/data/measurementMethodologies.ts`)**:
  - `CDI = AT / AP` zaokrouhleno na 2 desetinná místa; validní rozsah `0,40–2,50` (vstupní meze `AT 5–120 mm`, `AP 10–80 mm`).
  - `SPE = TL / PL` zaokrouhleno na 2 desetinná místa; validní rozsah `0,00–1,50` (vstupní meze `TL 0–60 mm`, `PL 10–70 mm`).
  - `Dejour 3.0` (`src/engine/dejourV3.ts`): přesně dle DOI `10.1002/ksa.12539` (`SA < 157° AND LTI ≥ 14°` pro typ 0; `SA ≥ 157° OR LTI < 14°` při `bump < 5 mm` pro typ 1; neměřitelný `SA`/`LTI` při `bump < 5 mm` pro typ 2; abnormální nebo neměřitelný `SA`/`LTI` při `bump ≥ 5 mm` pro typ 3). Rozlišuje stavy `missing`, `anatomically_unmeasurable`, `out_of_range` a `unclassifiable`.
- **Odkazy na studie (`src/evidence/evidenceDb.ts`)**: Všech 16 studií v databázi má validní identifikátor (`DOI` / `PMID` / `PMCID`), odkaz začínající `https://`, jasně oddělená zjištění studie od interpretace enginu a metodologická omezení.
- **Chybějící / nevyšetřené údaje**: `not_examined` a `missing` nejsou nikdy interpretovány jako negativní nebo normální nález; report je explicitně vypisuje šedě v sekci `9. Chybějící údaje` a indikační matice příslušné výkony označuje stavem `Nelze posoudit bez doplnění údajů`.

---

## 5. Výsledky automatických unit a integračních testů

- **Testovací soubory**: `src/tests/clinicalEngine.test.ts` + `src/tests/audit18Scenarios.test.ts` + `src/tests/evidenceRevision.test.ts`.
- **Spuštěný příkaz**: `npm test && npx tsc --noEmit`
- **Naměřený výsledek běhu**: ověřeno průběžným spuštěním bez chyb (`tsc --noEmit` i plná testovací sada `pass`).
- **Pokrytých 18 klinických scénářů**:
  1. První nekomplikovaná luxace (`PASS`)
  2. První luxace s osteochondrálním fragmentem (`PASS`)
  3. Recidivující instabilita bez závažné kostní abnormality (`PASS`)
  4. Patella alta (`PASS`)
  5. Normální CDI a patologický SPE (`PASS`)
  6. Izolovaně vysoké TT–TG (`PASS`)
  7. Dejour 3.0 typ 3 (`PASS`)
  8. Kombinovaná dysplazie, patella alta a lateralizace (`PASS`)
  9. Nadměrná antetorze femuru (`PASS`)
  10. Genu valgum (`PASS`)
  11. Otevřené růstové ploténky (`PASS`)
  12. Bolest bez objektivní instability (`PASS`)
  13. Pokročilá PF artróza (`PASS`)
  14. Selhání předchozí MPFL rekonstrukce (`PASS`)
  15. Anatomicky neměřitelný SA (`PASS`)
  16. Nezadaný SA (`PASS`)
  17. Rozdílné TT–TG na CT a MRI (`PASS`)
  18. Hraniční numerické hodnoty (`PASS`)
- **Doplňkové audity v sadě testů**: deterministická reprodukovatelnost napříč opakovanými běhy, výpočty `CDI`/`SPE` a rozsahové limity, platné `https://` odkazy, neaktivita všech 3 neověřených pravidel, přítomnost explicitního označení **„odborně nevalidovaný podpůrný nástroj“**, a kontrola absence perzistentního ukládání osobních údajů v prohlížeči (`PASS`).

*Opakování upozornění: Výsledek `73/73` potvrzuje výhradně softwarovou a deterministickou konzistenci kódu; automatické testy nejsou důkazem klinické validity ani bezpečnosti aplikace v klinické praxi.*
