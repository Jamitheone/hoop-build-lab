// Every user-facing string that is not a data label lives here, so one selfcheck can audit all of it.
export const APP_NAME = 'Hoop Build Lab';
export const SUBTITLE = 'Plan builds, rank next buys';

export const TITLES = {
  planner: 'Build Planner',
  nextBuy: 'Next Buy',
  saved: 'Saved Builds',
  about: 'About',
} as const;

export const DISCLAIMER = 'Unofficial fan tool, not affiliated with or endorsed by any game publisher or league.';

export const PRIVACY_STATEMENT =
  'This app collects nothing. There are no accounts, no analytics, no ads and no tracking, and it makes no network requests. Everything you type stays on this device, and deleting the app deletes it.';

export const ACCURACY_NOTE =
  'This app ships with no game data. The gates are whatever you enter, so check each one in your game before you spend anything, and update it if your game changes.';

export const COST_UNKNOWN = 'unknown';
export const COST_NOTE =
  'Cost per attribute point is unknown. No source we trust shows a price, so this app never guesses one. Read the price in your game before you buy.';

export const HOW_IT_WORKS = [
  'Gates: this app ships with no gates. Add your own in Build Planner: a name you choose, which attributes, and the value each one needs.',
  'Build Planner: type your current attribute values, your caps and an optional target. See which of your gates you meet now, which you would meet at the target, and the closest one still locked.',
  'Next Buy: put attributes in priority order. The app picks the first one that still has room under its cap.',
  'Saved Builds: keep several builds on this device and load one back into the planner.',
];
