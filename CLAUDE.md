# Arcadekast

Een verzameling klassieke spelletjes in één web-app (PWA), gemaakt voor de telefoon.
Elk spel speel je tegen de computer of met twee spelers op hetzelfde scherm.

## Structuur

- `index.html` – startmenu "Arcade Cabinet" met een kaart per spel (lijst `games` in het script) en een korte intro-animatie bij openen (één keer per bezoek, blijft staan tot je op PRESS START klikt).
- `pong.html` (Pong), `airhockey.html` (Air Hockey), `slangen.html` (Viper Clash), `doolhof.html` (Shadow Maze), `sterren.html` (Star Sentry), `golf.html` (Neon Putt, minigolf), `code.html` (Cipher Crack, code kraken), `flash.html` (Flash Tap, reactiespel) – elk spel is één zelfstandig HTML-bestand (HTML, CSS en JS samen), zonder build-stap.
- `manifest.webmanifest`, `sw.js`, `icons/` – installeerbaar op het beginscherm en offline speelbaar.
- Hosting: Firebase Hosting (`firebase.json`, `.firebaserc`), geen build-stap, public = root. GitHub Actions deployt `main` live en zet bij elke PR een preview-link (secret `FIREBASE_SERVICE_ACCOUNT`).

## Afspraken voor elk spel

- **Taal:** alles in het Engels (teksten op het scherm en code).
- **Mobiel eerst:** staand scherm, besturing met aanraken; muis en toetsenbord werken ook.
- **1 of 2 spelers:** 2 spelers spelen op één scherm, ieder op een eigen helft (speler 1 onder, speler 2 boven). Tekst voor speler 2 staat op zijn kop.
- **Startkaart:** bij de start van elk spel kies je in de kaart `Players` (1/2), `Level` (bij 1 speler) en `Look` (Retro of Modern; bij Pong Retro of Comic). **Retro is standaard** in alle spellen; de keuze wordt per spel onthouden (`look-<spel>` in localStorage). Knop `Start ▶` (functie `choices()`).
- **Vaste knoppenbalk onderaan:** `1 player/2 players`, `Easy/Normal/Hard` (verborgen bij 2 spelers), `Sound/Mute`, `Pause/Resume`. Alles op één regel, ook op een scherm van 360px breed.
- **Mini-controller** (Viper Clash ◀ ▶, Shadow Maze joystick `joystick()`): vast net onder het speelveld; Shadow Maze 2 spelers: joystick van speler 2 boven het veld.
- **Star Sentry:** schuifbalk onder het veld, vinger = positie van het schip (zoals Pong). 1 speler kiest op de startkaart `Control`: Wide (hele breedte), Left of Right (kleine balk); 2 spelers: twee schepen tegelijk, kleine balk links (Green) en rechts (Pink).
- **Scores:** elk afgelopen spel wordt bewaard met datum en tijd via `saveScore()` (localStorage `arcade-scores`); overzicht in het menu onder 🏆 Scores.
- **Compact:** knoppen en extra's buiten het speelveld zo klein mogelijk, zodat het speelveld groot blijft.
- **Spelverloop:** tik om te starten, eerst tot N punten of rondes wint, tik voor een revanche. Pauzeert automatisch als de app naar de achtergrond gaat.
- **Online (op afstand):** elk spel heeft bij `Players` de keuze `Online` (labels `1`/`2`/`Online`; Pong `1 player`/`2 players`/`Online`). `Create game` geeft een code van 4 tekens + deel-link (`<spel>.html#join=CODE`), de vriend opent die op zijn eigen telefoon. Code in `net.js` (Firebase Realtime Database via REST + EventSource, geen library; database `arcade-cabinet-5f38b-default-rtdb`, Belgium). De host speelt het spel als "2 spelers" en stuurt de stand (`rooms/CODE/s`, ook berichten en geluiden); de gast is speler 2, stuurt alleen invoer (`rooms/CODE/g`) en tekent. Pong heeft een eigen versie; de andere spellen gebruiken `ArcadeNet.play({...})` met per spel `snap()`/`apply()`. Gast ziet zichzelf onderaan: canvas 180° gedraaid (niet bij Star Sentry: beide schepen staan onderaan, hoogte wordt geschaald). Regels in de console: alleen `rooms/$code` (4 tekens) lezen/schrijven. Testen kan met een nep-database via localStorage `arcade-db`.
- Exit-icoon (deur met pijl) linksboven terug naar `index.html`.
- **Full screen:** elk spel opent standaard full screen (onderaan `net.js`; op de telefoon vraagt de eerste tik ook de Fullscreen API). Knop ⛶ rechtsboven (naast ◐), `arcadeFs()`: verbergt titel, knoppenbalk en icoontjes; alleen speelveld + besturing blijven. Gebruikt de Fullscreen API waar die bestaat (Android), anders alleen CSS (iPhone). Terug via het witte lipje aan de linkerrand (in light zwart; stijl in `net.js`), Esc of toets F.
- **Reset (↻):** in elk spel, `arcadeRestart(can, go)` in `net.js`: 0,8 seconde vasthouden (of toets R) begint helemaal opnieuw met dezelfde instellingen; kort tikken toont alleen `Hold to restart`, zodat het nooit per ongeluk gebeurt. Full screen: donker lipje boven het witte exit-lipje; anders naast het exit-icoon. Alleen zichtbaar tijdens een spel; online alleen bij de host. Elk nieuw spel roept `arcadeRestart` aan.
- **Scherm vast:** `net.js` (onderaan) blokkeert schuiven, stuiteren en zoomen in elk spel, ook met twee vingers op iPhone; elk nieuw spel laadt daarom `net.js`.
- Geluid via WebAudio (korte piepjes), pas na de eerste tik.
- Respecteer `prefers-reduced-motion`.
- Alleen Google Fonts als externe bron; geen libraries.
- **Geen merknamen of bekende figuren:** eigen namen en eigen uiterlijk (bijv. "Lichtspoor" in plaats van Tron, eigen helden in plaats van Marvel).

## Nieuw spel toevoegen

1. Kopieer de opzet van een bestaand spel (knoppenbalk, berichten-overlay, invoer per helft).
2. Voeg het toe aan `games` in `index.html` (met een kleine SVG-tekening).
3. Voeg het bestand toe aan `FILES` in `sw.js` en verhoog `CACHE`.

## Testen

Controleer met Playwright op 360×740: geen fouten in de console en de knoppen staan op één regel.
Twee vingers tegelijk (2 spelers) moet op een echte telefoon worden getest.

- **Neon Putt:** minigolf, 9 holes (lijst `HOLES`: omtrek, tee, cup, muren, bumpers, bewegende balken, zand, water), par 24. Trek terug vanaf waar je drukt en laat los (katapult); pijltjes + spatie werken ook. Level = cupgrootte, lengte van de richtlijn en snelheid van hindernissen. 1 speler: record per level (`golf-best-<level>`); 2 spelers/online: om de beurt een hole uitspelen: speler 2 begint pas als de bal van speler 1 in de hole ligt (2 spelers op één telefoon: veld draait 180° als speler 2 aan de beurt is, daarna terug), minste slagen wint, max 8 slagen per hole.

- **Cipher Crack:** code kraken (genre van het kleurcode-raadspel, eigen naam en uiterlijk). Geheime code van kleuren (elke kleur heeft ook een eigen tekentje), na elke poging rood = goede plek, wit = goede kleur, verkeerde plek (legenda bovenaan). Level: Easy 4 vakjes/12 pogingen, Normal 4/10, Hard 5/10. Startkaart ook `Colours` (6 of 8) en `Repeats` (Yes/No; No = geen dubbele kleuren), voor alle modi (`code-colours`, `code-repeats`; online telt de keuze van de host). 1 speler: computer maakt de code, record = minste pogingen per level + opties (`code-best-<level>-<kleuren>[-u]`). 2 spelers/online: na elkaar, eerst kraakt speler 1 een code helemaal, daarna speler 2 een andere code (de computer maakt de codes); klok per speler (⏱ bovenaan); minste pogingen wint, bij gelijk aantal de snelste tijd. Na afloop staan beide borden (codes + pogingen) naast elkaar (`drawSummary()`), uitslag onderaan. Op één telefoon draait het veld naar wie aan de beurt is.

- **Flash Tap:** reactiespel met een raster van lege vakken; één vak licht kort op en je tikt het zo snel mogelijk aan. 1 speler: 30 seconden, raak = +1, verkeerd vak = -1, het vak licht steeds korter op; record = meeste punten per level (`flash-hits-<level>`). Level: Easy 3×5, Normal 4×7, Hard 5×9 vakken, met steeds kortere tijd (lijst `LV`). 2 spelers/online: ieder 3×3 vakken op de eigen helft, hetzelfde vak (vanuit de speler gezien) licht tegelijk op, wie het eerst raakt krijgt het punt, eerst tot 10; verkeerd vak = die beurt niet meer meedoen. Online meet elke telefoon zijn eigen tijd, zodat de verbinding niet uitmaakt; tikgeluid klinkt alleen op de eigen telefoon. (Eerste versie, heel veld wordt groen met nepkleuren, wilde David niet.)

## Ideeën voor volgende spellen

Breakout, Vier op een rij, Tanks (doolhof met kaatsende kogels), een ruimteshooter die vooruit scrollt (Star Sentry is een vaste shooter).

Star Sentry speel je met 2 spelers tegelijk: twee schepen onderaan.

## Open punten

- Besturing met twee vingers tegelijk is nog niet op een echte telefoon getest.
- Pong: balk over de hele breedte onder het veld (2 spelers: ook boven), vinger = batje; in liggend scherm verborgen.
- Gedeelde instellingen voor alle spellen (localStorage): `arcade-two` (aantal spelers), `arcade-look` (retro/modern; Pong modern = comic), `arcade-theme` (light/dark, knop ◐ rechtsboven, `arcadeTheme()`). Light = pagina omgekeerd met `filter:invert(1) hue-rotate(180deg)`; Pong comic gebruikt zijn eigen lichte kleuren.
- Pong en Air Hockey: tot 5 punten; beide hebben een optie Effects (standaard uit). Viper Clash: keuze Speed (Slow standaard).
- Pong: knoppen passen met Bangers op één regel (gecontroleerd op 360px).
