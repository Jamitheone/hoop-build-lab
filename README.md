# Hoop Build Lab

A build planner for basketball video games, or any game where attributes unlock things at set values.

You type in your attributes, your caps and the gates you care about. Hoop Build Lab shows which gates you meet now, which you would meet at your target, the closest one still locked, and what to upgrade next. It ships with no game data at all. Every number in it is one you entered.

It runs in the browser, and the same code runs as an iOS and Android app through Expo. No account, no network, no ads, no tracking.

![Build Planner in the browser](docs/planner.png)

## Try it

Open [hoop-build-lab-web.vercel.app](https://hoop-build-lab-web.vercel.app). Nothing to install. Your data stays in that browser.

## Run it yourself

You need Node 20 or later.

```bash
git clone https://github.com/Jamitheone/hoop-build-lab && cd hoop-build-lab
npm install
npm run selfcheck
npm run typecheck
```

Build the web version and serve it:

```bash
bash web/build_web.sh /tmp/hbl-web
npx serve /tmp/hbl-web/dist
```

Run it on a phone or a simulator with Expo:

```bash
npm start
```

## How it works

- **Gates.** A gate is a name you choose, the attributes it needs and the value each one needs. A gate can need any one of its requirements or all of them. You can keep up to 40.
- **Build Planner.** Current, cap and optional target for 21 attributes. Each gate shows met, met at target, locked with points to go, or out of reach above your cap.
- **Next Buy.** Put attributes in priority order. It picks the first one that still has room under its cap and ranks the rest.
- **Saved Builds.** Keep several builds on the device and load one back into the planner.
- **English and Spanish**, switched on the About tab.

## What it never does

- It ships no game data. No thresholds, no gate names, no prices. The selfcheck fails if a preloaded gate shows up anywhere in the source.
- It makes no network requests. Dependencies are an exact allowlist, and the selfcheck fails if one is added or if network code appears in `src/`.
- It never guesses the cost of an attribute point. Cost shows as unknown.

Unofficial fan tool, not affiliated with or endorsed by any game publisher or league.

## Layout

- `src/lib/gates.ts` pure gate logic. Every function takes a `gates` list, because gates are user data.
- `src/lib/planner.ts` gate gaps, caps and the next gate for a given gates list.
- `src/lib/builds.ts`, `src/lib/store.tsx` draft, saved builds and the user's gates, stored on the device only.
- `src/app/(tabs)/` the four screens: Build Planner, Next Buy, Saved Builds, About.
- `src/constants/copy.ts`, `src/constants/i18n.ts` every user-facing string, in English and Spanish.
- `src/lib/*.selfcheck.ts` the tests. Plain asserts, no test framework.
- `web/` the web build: one script and a small overlay (browser dialogs, the phone column on wide screens).
- `tools/make_icons.py` draws every icon.

## Contributing

Pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, it is short.

## License

MIT. See [LICENSE](LICENSE).
