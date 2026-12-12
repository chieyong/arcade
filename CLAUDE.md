# Arcadekast

Een verzameling klassieke spelletjes in één web-app (PWA), gemaakt voor de telefoon.
Elk spel speel je tegen de computer of met twee spelers op hetzelfde scherm.

## Structuur

- `index.html` – startmenu met een kaart per spel (lijst `games` in het script).
- `pong.html`, `airhockey.html`, `lichtspoor.html`, `slangen.html`, `doolhof.html`, `sterren.html` – elk spel is één zelfstandig HTML-bestand (HTML, CSS en JS samen), zonder build-stap.
- `manifest.webmanifest`, `sw.js`, `icons/` – installeerbaar op het beginscherm en offline speelbaar.
- Hosting: statische site (Netlify), geen build-commando, publish directory = root.

## Afspraken voor elk spel

- **Taal:** teksten op het scherm in het Nederlands; code (variabelen, functies) in het Engels.
- **Mobiel eerst:** staand scherm, besturing met aanraken; muis en toetsenbord werken ook.
- **1 of 2 spelers:** 2 spelers spelen op één scherm, ieder op een eigen helft (speler 1 onder, speler 2 boven). Tekst voor speler 2 staat op zijn kop.
- **Vaste knoppenbalk onderaan:** `1 speler/2 spelers`, moeilijkheid (`Makkelijk/Normaal/Moeilijk`, verborgen bij 2 spelers), `Geluid/Stil`, `Pauze/Verder`. Alles op één regel, ook op een scherm van 360px breed.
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

Breakout, Vier op een rij, Tanks (doolhof met kaatsende kogels), Reactiespel, een ruimteshooter die vooruit scrollt (Sterrenwacht is een vaste shooter).

Sterrenwacht speel je met 2 spelers om de beurt (één schip past niet op twee helften).

## Open punten

- Besturing met twee vingers tegelijk is nog niet op een echte telefoon getest.
- Pong: knoppen passen met Bangers op één regel (gecontroleerd op 360px).
