# Arcadekast

Een verzameling klassieke spelletjes in één web-app (PWA), gemaakt voor de telefoon.
Elk spel speel je tegen de computer of met twee spelers op hetzelfde scherm.

## Structuur

- `index.html` – startmenu "Arcade Cabinet" met een kaart per spel (lijst `games` in het script) en een korte intro-animatie bij openen (één keer per bezoek, tik om over te slaan).
- `pong.html` (Pong), `airhockey.html` (Air Hockey), `slangen.html` (Viper Clash), `doolhof.html` (Shadow Maze), `sterren.html` (Star Sentry) – elk spel is één zelfstandig HTML-bestand (HTML, CSS en JS samen), zonder build-stap.
- `manifest.webmanifest`, `sw.js`, `icons/` – installeerbaar op het beginscherm en offline speelbaar.
- Hosting: statische site (Netlify), geen build-commando, publish directory = root.

## Afspraken voor elk spel

- **Taal:** alles in het Engels (teksten op het scherm en code).
- **Mobiel eerst:** staand scherm, besturing met aanraken; muis en toetsenbord werken ook.
- **1 of 2 spelers:** 2 spelers spelen op één scherm, ieder op een eigen helft (speler 1 onder, speler 2 boven). Tekst voor speler 2 staat op zijn kop.
- **Startkaart:** bij de start van elk spel kies je in de kaart `Players` (1/2), `Level` (bij 1 speler) en `Look` (Retro of Modern; bij Pong Retro of Comic). **Retro is standaard** in alle spellen; de keuze wordt per spel onthouden (`look-<spel>` in localStorage). Knop `Start ▶` (functie `choices()`).
- **Vaste knoppenbalk onderaan:** `1 player/2 players`, `Easy/Normal/Hard` (verborgen bij 2 spelers), `Sound/Mute`, `Pause/Resume`. Alles op één regel, ook op een scherm van 360px breed.
- **Mini-controller** (Viper Clash ◀ ▶, Shadow Maze ◀ ▲ ▼ ▶, Star Sentry schuifregelaar): vast in het midden, net onder het speelveld; bij 2 spelers krijgt speler 2 er een boven het veld (gedraaid). Star Sentry: de schuif zet het schip direct op die plek (geen vertraging); 2 spelers spelen om de beurt met dezelfde controller.
- **Spelverloop:** tik om te starten, eerst tot N punten of rondes wint, tik voor een revanche. Pauzeert automatisch als de app naar de achtergrond gaat.
- Linkje `‹ Menu` linksboven terug naar `index.html`.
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

## Ideeën voor volgende spellen

Breakout, Vier op een rij, Tanks (doolhof met kaatsende kogels), Reactiespel, een ruimteshooter die vooruit scrollt (Star Sentry is een vaste shooter).

Star Sentry speel je met 2 spelers om de beurt (één schip past niet op twee helften).

## Open punten

- Besturing met twee vingers tegelijk is nog niet op een echte telefoon getest.
- Pong: knoppen passen met Bangers op één regel (gecontroleerd op 360px).
