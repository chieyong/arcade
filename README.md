# Arcade Cabinet

Classic games for the phone, for 1 player against the computer or 2 players on one screen.

- **Pong** – comic heroes with optional effects, or a black-and-white retro look
- **Air Hockey** – mallet and puck
- **Viper Clash** – two snakes in one field, with trail and solo modes, modern or retro look
- **Shadow Maze** – eat the lights in a neon maze, dodge the Shades, use the side tunnels
- **Star Sentry** – space shooter: hold back the waves, solo or taking turns
- **Flash Tap** – reaction game: tap as soon as the field turns green, time in ms

## Lokaal draaien

```
npx serve .
```

Open daarna de getoonde link. Op een telefoon kun je de app via "Zet op beginscherm" installeren.

## Online zetten

Firebase Hosting (statische site, geen build-stap). Config in `firebase.json` en `.firebaserc` (project-id `arcade-cabinet-5f38b`).

- Push naar `main` zet de site live via GitHub Actions (`.github/workflows/firebase-deploy.yml`).
- Elke pull request krijgt een preview-link als reactie.
- Nodig: repository secret `FIREBASE_SERVICE_ACCOUNT` (JSON-sleutel uit Firebase > Projectinstellingen > Serviceaccounts).

Handmatig: `npx firebase-tools deploy --only hosting`.
