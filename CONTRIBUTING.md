# Contributing to Hoop Build Lab

Thanks for wanting to help. The whole app is about 2,500 lines of TypeScript, so it is easy to read all of it before you change it.

## Run the checks

```bash
npm install
npm run selfcheck
npm run typecheck
bash web/build_web.sh /tmp/hbl-web
```

The selfcheck should end with five `passed` lines. The web build should end in `build_web: PASS`. Please run all three before you open a pull request.

## Ground rules

- **No game data.** No real thresholds, gate names, prices, player names, team names or game titles, in code, copy, tests or screenshots. Gates are something the user types. Test fixtures use invented gates.
- **Offline only.** No network calls, no analytics, no accounts, no ads.
- **Dependencies are an exact allowlist.** Adding one fails the selfcheck on purpose. If you need one, say why in the pull request and what it talks to.
- **All copy lives in `src/constants/copy.ts` and `src/constants/i18n.ts`.** English and Spanish must have the same keys and the same placeholders.
- **Logic goes in `src/lib` with an assert in its selfcheck.** Screens stay thin.
- **Saved data must keep loading.** People have builds on their devices. New fields are optional with a default.
- **No dashes in copy.** Periods and commas. The selfcheck enforces it.
- **Small pull requests.** One change, described in plain words, with what you tested.

## Things we would like help with

- Attribute names the user can rename or define, so the app fits any game.
- A real web dev loop: `expo start --web` with hot reload, without the scratch copy that `web/build_web.sh` makes.
- Export and import of builds and gates as a file.
- More languages.
- Keyboard navigation and screen reader labels on the web.
- Layout on tablets and wide screens.

## Reporting a bug

Open an issue with your device or browser, what you did, what you expected and what happened. A screenshot helps. Never include anything from a game's own files.

## Sending a change

1. Fork the repo and make a branch.
2. Make the change and add or update a selfcheck assert if you touched logic.
3. Run the checks above.
4. Open a pull request.

By contributing you agree that your work is released under the MIT license in this repo.
