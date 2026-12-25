# Cashfloow

**[English](README.md)** · Dansk

<a href="https://mcprush.com/to/cashfloow-mcp?ref=badge"><img width="380" height="200" src="https://mcprush.com/badge/cashfloow-mcp/card.svg" alt="Cashfloow MCP server" /></a>

[![Cashfloow MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/johanschnor/cashfloow/badges/card.svg)](https://glama.ai/mcp/servers/johanschnor/cashfloow)

En gratis MCP-server, der giver Claude færdige analyser af en virksomheds likviditet, kunder, leverandører, salg og lager ud fra e-conomic. I stedet for rå regnskabsdata får Claude svar som *"Konferencecenteret er statistisk sikkert blevet 4 dage langsommere til at betale"* eller *"Bestil 40 kontorstole nu: 98 % risiko for udsolgt før næste levering"*.

- **Gratis og åben:** MIT-licens. Ingen konto, ingen server, ingen betaling.
- **Kører hos dig:** Serveren kører lokalt på din computer med dine egne e-conomic-nøgler. Data går kun mellem e-conomic, din computer og den Claude-klient, du selv bruger.
- **Kun læsning:** Der skrives aldrig noget til e-conomic.
- **Prøv uden regnskab:** En opdigtet eksempelvirksomhed med 36 måneders data og en eksempel-webshop med fragtdata følger med.

Projektet er ikke tilknyttet, godkendt af eller udviklet af e-conomic eller Visma.

> **Hjælp med at forme Cashfloow.** Der er ingen telemetri, så jeg kan ikke se, hvem der bruger Cashfloow, eller hvad der virker for dig. [Send mig fire korte svar på mail](mailto:contact.offlist@gmail.com?subject=Cashfloow%3A%20feedback&body=Hej%20Johan%0A%0A1.%20Hvad%20laver%20du%3F%20%28ejer%20af%20virksomhed%2C%20bogholder%2C%20revisor%2C%20udvikler%2C%20andet%29%0A2.%20Hvilke%20af%20Cashfloows%20analyser%20bruger%20du%20mest%3F%0A3.%20Hvad%20mangler%2C%20eller%20hvad%20virker%20ikke%3F%0A4.%20Vil%20du%20teste%20nye%20funktioner%2C%20f%C3%B8r%20de%20udkommer%3F%20%28ja/nej%29%0A) (contact.offlist@gmail.com), og svar ja til spørgsmål 4, hvis du vil teste nye funktioner, før de udkommer.

## Kom i gang

**Claude Desktop, nemmest:** Hent [`cashfloow.mcpb`](https://github.com/johanschnor/cashfloow/releases/latest/download/cashfloow.mcpb) (den nyeste udgave) og dobbeltklik på filen. Claude Desktop viser udvidelsen og felter til dine e-conomic-nøgler. Lad felterne stå tomme for at prøve med eksempeldata. Kræver ikke, at du installerer noget andet.

**Claude Code og Cowork, som plugin:** Kræver Node.js 18 eller nyere. Kør de to kommandoer; Claude spørger efter dine e-conomic-nøgler og valget af engelsk.

```
/plugin marketplace add johanschnor/cashfloow
/plugin install cashfloow@cashfloow
```

**Claude Desktop, manuelt:** Kræver [Node.js](https://nodejs.org) 18 eller nyere. Tilføj under `mcpServers` i `claude_desktop_config.json` (Indstillinger → Udvikler → Rediger konfiguration):

```json
{
  "mcpServers": {
    "cashfloow": {
      "command": "npx",
      "args": ["-y", "cashfloow"],
      "env": {
        "ECONOMIC_APP_SECRET_TOKEN": "...",
        "ECONOMIC_AGREEMENT_GRANT_TOKEN": "..."
      }
    }
  }
}
```

**Claude Code:**

```bash
claude mcp add cashfloow -e ECONOMIC_APP_SECRET_TOKEN=... -e ECONOMIC_AGREEMENT_GRANT_TOKEN=... -- npx -y cashfloow
```

Uden tokens virker alt på eksempeldata og på e-conomics offentlige demokonto. Spørg fx *"Hvem binder vores penge?"*, *"Løber vi tør for penge før sommerferien?"* eller *"Hvad skal vi bestille hjem?"*.

**Fra kildekoden:**

```bash
git clone https://github.com/johanschnor/cashfloow.git
cd cashfloow
npm install
```

Åbn mappen i Claude Code, som finder serveren i `.mcp.json`, eller brug `node /fuld/sti/til/cashfloow/mcp-server.js` som kommando i konfigurationen ovenfor.

## Brug dit eget regnskab

1. Opret en gratis udvikleraftale og en app på https://www.e-conomic.com/developer. Så får du et *AppSecretToken*.
2. Åbn appens installationslink og godkend adgangen i din e-conomic. Så får du et *AgreementGrantToken*.
3. Indsæt begge tokens i udvidelsens felter i Claude Desktop, i `env` i konfigurationen ovenfor, eller (fra kildekoden) i en `.env`-fil kopieret fra `.env.example`.

Hvert værktøj tager `kilde`: `"eksempel"` (standard) eller `"e-conomic"`. Bed Claude om at bruge e-conomic, når du vil have dine egne tal.

## Privat-tilstand, bygget på poolicy

Når Cashfloow læser dit regnskab, går svarene til Claude og dermed til AI-leverandøren bag den Claude-klient, du bruger. Kunder og leverandører, der er privatpersoner, er personoplysninger efter GDPR. Privat-tilstand holder dem ude:

- **Privatpersoner bliver til koder.** En kunde eller leverandør uden CVR-nummer, uden firmabetegnelse i navnet (ApS, A/S, Holding ...) og med et personnavn i navnet når Claude som `[[PERSON_1]]`. Firmaer beholder deres navne, så svarene forbliver læselige.
- **Personoplysninger i al tekst bliver også til koder:** mail, telefon, CPR, kort, IBAN og kontonumre.
- **Koderne virker stadig.** Når Claude slår `[[PERSON_1]]` op med `kunde`, oversætter Cashfloow den tilbage til det rigtige navn på din computer. En kode, Claude selv finder på, afvises.
- **En lokal log** over hvert kald i `~/.cashfloow/audit.jsonl`: hvornår, hvilket værktøj, hvilken kilde og hvor mange værdier der blev skjult, aldrig værdierne. Hver post er kædet til den forrige med en SHA-256-hash, så en ændret eller slettet post kan ses. Spørg Claude *"Er privat-tilstand slået til, og hvad har du fået vist?"* (værktøjet `privatliv`).

Slå det til med **Privacy mode / Privat-tilstand** i udvidelsens indstillinger, eller `CASHFLOOW_PRIVACY=on`. `CASHFLOOW_AUDIT_LOG` vælger en anden logfil, eller `off`. Det er slået fra som standard, og så virker Cashfloow præcis som før. I eksempelvirksomheden er Mette Kragh privatkunde, så du kan prøve det uden dit eget regnskab.

Redaktionen og loggen kommer fra [poolicy](https://github.com/johanschnor/poolicy) (`npm install poolicy`), en barriere mellem AI-agenter og følsomme data, med de samme regler i Python og JavaScript. Navnegenkendelsen er en heuristik: den skjuler hellere for meget end for lidt, men tjek selv, før du læner dig op ad den for en juridisk forpligtelse.

## Sprog

Værktøjerne svarer på dansk som standard. Sæt `CASHFLOOW_LANG=en` (eller slå "English / Engelsk" til i udvidelsens indstillinger), så får værktøjerne engelske navne, parametre, feltnavne og fund, og beløb vises som `DKK 12,500`. Beløbene er i virksomhedens valuta: DKK for e-conomic og eksempelvirksomheden, ellers `currency` i data (se [Andre regnskabsprogrammer og lande](#andre-regnskabsprogrammer-og-lande)). Dashboardet følger samme indstilling. De engelske værktøjsnavne står i [README.md](README.md).

Dine tokens giver adgang til dit regnskab. Del dem ikke, og commit aldrig `.env` (den står i `.gitignore`).

## Andre regnskabsprogrammer og lande

Analyserne afhænger ikke af e-conomic. Fire udgaver bruger samme kerne med andre regnskabsprogrammer:

| Udgave | Regnskabsprogram | Pris |
|---|---|---|
| [Cashfloow til Dinero](https://github.com/johanschnor/cashfloow-dinero) | Dinero | Gratis, MIT |
| [Cashfloow for Business Central](https://github.com/johanschnor/cashfloow-business-central) | Microsoft Dynamics 365 Business Central | Gratis, MIT |
| [Cashfloow for Xero](https://github.com/johanschnor/cashfloow-xero) | Xero, læst med Xeros egen connector i Claude | Gratis, MIT |
| [Cashfloow for Billy](https://johanschnor.github.io/cashfloow-billy/) | Billy | Sælges ikke længere |

En udgave giver kernen samme dataform som `lib/sample.js` og `lib/economic.js`, med disse valgfri felter for virksomheder uden for Danmark:

| Felt | Betydning | Standard |
|---|---|---|
| `currency` | ISO-kode for virksomhedens basisvaluta. Alle beløb skal være i den. Engelske svar viser £, €, A$, NZ$, US$ og C$, andre koder som `CHF 10`. | `DKK` |
| `country` | ISO-landekode. Vælger momsreglen. | `DK` |
| `vatPeriodEndMonth` | Måned (1–12), der slutter en momsperiode, til britiske forskudte perioder eller New Zealands kategori A. | Den almindelige cyklus |
| `homeCountry` | Landenavn. Leverandører uden for det tæller som udenlandske. | `Denmark` |
| `fixedCostsNote` | Siger, hvor de faste udgifter kommer fra, og vises i prognosens antagelser. | En note om de faste udgifter |
| `supplierPaymentsLinked` | `true`, når hver leverandørbetaling har sin regning (`bill`), så betalingsdatoerne er præcise i stedet for først-ind-først-ud. | `false` |

Moms uden for Danmark (`lib/vat.js`):

| Land | Cyklus | Frist |
|---|---|---|
| Storbritannien (`GB` eller `UK`) | Kvartalsvis, forskudt med `vatPeriodEndMonth` | 1 måned og 7 dage efter perioden |
| Australien (`AU`) | Kvartalsvis BAS | Den 28. i næste måned, oktober–december 28. februar |
| New Zealand (`NZ`) | Hver anden måned, kategori B, eller A med `vatPeriodEndMonth` | Den 28., martsperioden 7. maj, novemberperioden 15. januar |
| Irland (`IE`) | Hver anden måned | Den 23. i næste måned |

Beløbet er moms af salg minus moms af køb i perioden (`tax` på fakturaer og leverandørfakturaer), og resten af perioden skønnes ud fra de seneste 12 uger. Det er periodiseret moms.

`createServer` i `lib/tools.js` tager `sources` (de datakilder, parameteren `kilde` accepterer), `getAnalysis(kilde)` og `instructions` (`{ da, en }`, som lægges til serverens instruktioner).

## Værktøjer

Alle er kun læsning.

| Værktøj | Svarer på |
|---|---|
| `virksomhedsoverblik` | Nøgletal for kunder og leverandører plus de vigtigste fund |
| `kunder_der_binder_penge` | Kunder rangeret efter forfaldent beløb, forsinkelse, udvikling eller omsætning |
| `kunde` | Én kundes betalingsadfærd og ubetalte fakturaer |
| `ubetalte_fakturaer` | Hvem skal rykkes, og udestående fordelt på alder |
| `betalingstid_pr_maaned` | Bliver kunderne langsommere til at betale? |
| `leverandoerer` | Afhængighed af leverandører og lande, og om I selv betaler for tidligt |
| `likviditetsprognose` | Løber vi tør for penge, hvornår og hvorfor? Banksaldo uge for uge med scenarier |
| `likviditetsrisiko` | Hvor stor er risikoen? Monte Carlo-simulation, 80 %-intervaller og backtest af prognosen |
| `salgsprognose` | Salget de næste måneder med intervaller; flere modeller testet mod hinanden med fejlmål |
| `afvigelser` | Mulige dobbeltfakturaer, usædvanlige beløb og usædvanligt sene betalinger |
| `lageroverblik` | Lagerværdi, ABC, efterspørgselsmønstre, død beholdning, overlager og prognosernes træfsikkerhed |
| `genbestilling` | Hvad skal bestilles nu, og hvor meget? Sikkerhedslager, genbestillingspunkt og EOQ pr. vare |
| `vare` | Én vares salg, prognose, modelfejl og lagerstatus |
| `privatliv` | Om privat-tilstand er slået til, hvor mange værdier der er skjult, og de seneste kald i den lokale log |
| `fragtoverblik` | Eksempel-webshop: pakker til tiden, returrate, anmeldelser og hvad forsinkelser koster |
| `sammenlign_fragtfirmaer` | Eksempel-webshop: fragtfirmaer sammenlignet på præcision, returneringer og reel pris pr. pakke |
| `forsinkelsens_effekt` | Eksempel-webshop: giver forsinkelser flere returneringer og dårligere anmeldelser? |
| `levering_hvor_og_hvornaar` | Eksempel-webshop: leveringspræcision fordelt på region, ugedag og leveringsform |
| `fragt_statistik` | Eksempel-webshop: statistiske tests af fragtfirmaer og forsinkelsers effekt |

Fragtværktøjerne kører kun på den opdigtede webshop. De viser, hvilke spørgsmål fragtdata kan besvare. Rigtige fragtdata kræver en integration, som ikke er bygget endnu.

## Dashboard

```bash
npm run dashboard
```

Åbner et lokalt dashboard på http://localhost:4400 med likviditetsprognose, kunder og leverandører. Det bruger de samme data og tokens.

## Sådan virker likviditetsprognosen

- **Startsaldo:** Saldoen på bank- og kassekonti i e-conomics kontoplan.
- **Kunder:** Åbne fakturaer forventes betalt på forfaldsdagen plus *den kundes* egen gennemsnitlige forsinkelse. Nyt salg følger snittet for de seneste 12 uger og betales efter den normale betalingstid.
- **Leverandører:** Åbne fakturaer betales, som virksomheden plejer at betale den leverandør. Nye indkøb følger snittet for de seneste 12 uger.
- **Løn og faste udgifter:** Et skøn ud fra de seneste 3 måneders øvrige bankudbetalinger. Eksempelvirksomheden har dem angivet direkte.
- **Moms:** Kvartalsvis afregning (1. marts, 1. juni, 1. september og 1. december). Næste frist bruger saldoen på momskontiene, senere frister skønnes ud fra salg og danske indkøb. For Storbritannien, Australien, New Zealand og Irland bruger prognosen i stedet de landes frister (se nedenfor). Andre lande får ingen moms med i prognosen, og antagelserne siger det.

Alle antagelser returneres sammen med prognosen, så det altid er tydeligt, hvad der er skøn.

## Prognoser og statistik

Alle metoder er skrevet uden eksterne biblioteker (`lib/stats.js`) og testet mod tabelværdier.

- **Salgsprognose** (`lib/salesforecast.js`): Månedligt faktureret salg. Modellerne naiv, sæsonnaiv, 3-måneders gennemsnit, Holt med dæmpet trend og Holt-Winters (additiv og multiplikativ, kræver to hele år) testes med en backtest med rullende oprindelse over de seneste op til 12 måneder, alle på de samme oprindelser. Den model med lavest WAPE vælges. Fejlmål: WAPE, MAPE, MAE, RMSE, bias og MASE (i forhold til sæsonnaiv). Intervallerne (80 % og 95 %) bygger på den valgte models egne relative fejl pr. horisont i backtesten.
- **Likviditetsrisiko** (`lib/cashrisk.js`): Monte Carlo med 2.000 forløb oven på likviditetsprognosen. Hver åben kundefaktura betales efter en forsinkelse trukket fra *den kundes* egne betalinger det seneste år. En forfalden faktura trækkes kun fra forsinkelser, der er længere end den allerede har ventet. Nyt salg og nye indkøb pr. uge trækkes fra de seneste 26 uger og skaleres til prognosens niveau. Saldoen følges dag for dag. Prognosen for kundeindbetalinger backtestes fra 8 tidligere datoer, og det måles, hvor ofte de faktiske indbetalinger lå i simulationens 80 %-interval (kalibrering).
- **Betalingsadfærd** (`lib/analyze.js`): Lineær regression af dage efter forfald på betalingsdato pr. kunde (mindst 8 betalinger) og samlet. Hældning pr. måned, 95 %-interval og p-værdi. En kunde kaldes kun "langsommere", når p < 0,05.
- **Afvigelser** (`lib/anomalies.js`): Robust z-score (median og MAD) på logaritmen af fakturabeløb pr. kunde og leverandør, mulige dobbeltfakturaer, og åbne fakturaer over kundens 95. percentil for forsinkelse.
- **Lagerstyring** (`lib/inventory.js`): Salg pr. vare fra fakturalinjerne, justeret med et fælles sæsonindeks (klassisk dekomponering af månedsomsætningen, kræver 24 hele måneder). Efterspørgselsmønster efter Syntetos–Boylan (ADI og CV²) og ABC efter omsætning (80/15/5 %). Tre modeller (13-ugers gennemsnit, eksponentiel udjævning med valgt α, Croston/SBA) backtestes fra 26 uger på det, der betyder noget for indkøb: salget i leveringstiden. Modellen med lavest MAE vælges. Sikkerhedslager = den valgte models RMSE i backtesten × t-fraktilen for servicegraden med prædiktionskorrektion, så bufferen svarer til, hvor meget prognosen faktisk har ramt ved siden af. Genbestillingspunktet rundes op til hele stk., og ordrestørrelsen er EOQ. Sikkerhedslagrene kontrolleres uden for stikprøven (hver kontrol bruger kun fejl fra tidligere, ikke-overlappende perioder), også pr. mønster. På eksempeldata dækkede de 96 % af leveringsperioderne mod et mål på 95 %, men kun 93 % for klumpede varer mod et mål på 97 %.
- **Fragtstatistik** (`lib/fragt/stats.js`): Wilson-intervaller for andel til tiden, chi²-test på tværs af fragtfirmaer, parvise tests mod det bedste med Holm-korrektion, logistisk regression af returnering på forsinkelse justeret for produktkategori (odds ratio), Welch t-test på stjerner og p-kontrolkort over ugentlig leveringspræcision.

Eksempelvirksomheden har 36 måneders data med sæsonudsving og cirka 8 % vækst om året. Den har indbygget en kunde, der bliver langsommere (Konferencecenteret), samt en for stor leverandørfaktura og en mulig dobbeltfaktura, så man kan se, at metoderne finder dem. Den har også 31 varer med lager og fakturalinjer (`lib/sample-inventory.js`): nogle skal bestilles nu, ét sofabord er udgået med lager tilbage, et par varer har overlager, og én vare er ny.

## Tests

```bash
npm test
```

Starter MCP-serveren over stdio som Claude gør, kalder alle værktøjer og tjekker, at metoderne finder det, der er lagt ind i eksempeldata. Kører også mod e-conomics offentlige demokonto (kræver netværk; spring over med `OFFLINE=1 npm test`). Ingen tokens nødvendige. Testene kører på hver push og pull request via GitHub Actions.

## Hvad data kan og ikke kan

- **Kundebetalinger** er bogført med fakturanummer. Betalingsdatoen pr. faktura er derfor præcis.
- **Leverandørbetalinger** er ikke koblet til en bestemt faktura i e-conomic. De parres efter først-ind-først-ud pr. leverandør, så de er et skøn. Udgaverne til Dinero, Business Central, Billy og Xero kobler hver betaling til sin regning, så dér er datoerne præcise.
- **Leverandørfakturaer** har ingen varelinjer i e-conomic. Prisudvikling pr. vare kræver e-fakturaer (Peppol/NemHandel).
- **Lager:** Beholdningen (`inventory` på varen) findes kun, når e-conomics lagermodul er slået til. Uden den giver lagerværktøjerne salgsmønstre og genbestillingspunkter, men kan ikke sige, hvad der skal bestilles. Leverandørers leveringstider findes ikke i e-conomic: standard er 14 dage, og Claude kan angive en anden. Fakturalinjer hentes én faktura ad gangen (de seneste 24 måneder, højst 3.000 fakturaer), og kun når et lagerværktøj bruges. Første kald kan derfor tage et minut for en stor virksomhed, derefter caches det i 30 minutter.

## Udgivelse

For vedligeholdere:

```bash
npm test
npm run build:mcpb        # dist/cashfloow.mcpb
npm publish               # kører testene først
```

`build:mcpb` samler serveren med produktionsafhængighederne, tager værktøjslisten direkte fra den kørende server, validerer manifestet og pakker. Et tag som `v1.0.1` får GitHub Actions til at bygge `.mcpb`-filen og lægge den på en release. Filen hedder altid `cashfloow.mcpb`, så https://github.com/johanschnor/cashfloow/releases/latest/download/cashfloow.mcpb giver den nyeste udgave. Hold `version` i `package.json` og `manifest.json` ens; build-scriptet bruger versionen fra `package.json`.

## Struktur

```
mcp-server.js            MCP-serveren (stdio)
server.js, public/       Lokalt dashboard
lib/economic.js          Læser fra e-conomics REST API
lib/sample*.js           Eksempelvirksomheden og dens lager
lib/analyze.js           Kunder, leverandører og betalingsadfærd
lib/forecast.js          Likviditetsprognose
lib/cashrisk.js          Monte Carlo-risiko og backtest
lib/salesforecast.js     Salgsprognose
lib/anomalies.js         Afvigelser
lib/inventory.js         Lagerstyring
lib/stats.js             Statistikfunktioner uden eksterne biblioteker
lib/vat.js               Momsfrister for Storbritannien, Australien, New Zealand og Irland
lib/tools.js             MCP-værktøjerne
lib/i18n.js, register.js Dansk og engelsk
lib/privacy.js           Privat-tilstand og den lokale log (poolicy)
lib/fragt/               Fragtanalyse på eksempel-webshoppen
test/mcp.test.mjs        End-to-end test over stdio
test/privacy.test.mjs    Privat-tilstand fra ende til anden
test/currency.test.mjs   Valutaformater og momsfrister uden for Danmark
manifest.json            Manifest til Claude Desktop-udvidelsen (.mcpb)
scripts/build-mcpb.mjs   Bygger .mcpb-filen
```

## Bidrag

Fejlrapporter og pull requests er velkomne. Se [CONTRIBUTING.md](CONTRIBUTING.md). Sikkerhedshuller meldes som beskrevet i [SECURITY.md](SECURITY.md).

## Ansvarsfraskrivelse

Analyserne er beslutningsstøtte, ikke rådgivning. Prognoser og skøn kan tage fejl, og værktøjerne siger selv, hvor usikre de er. Tjek tallene, før du træffer beslutninger om indkøb, kredit eller finansiering.

## Licens

[MIT](LICENSE)
