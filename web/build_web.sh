#!/bin/bash
# Build the web version of Hoop Build Lab into a scratch folder. The real project is never changed:
# react-native-web and @expo/metro-runtime are installed only in the scratch copy (the app's dependency
# allowlist stays exact). Usage:
#   web/build_web.sh <scratch-dir>      builds <scratch-dir>/dist, ready to deploy
#   web/build_web.sh --check            asserts only, no build
# Deploy: dist is a plain static site, any static host serves it. On Vercel, copy dist to a clean folder, then
#   npx vercel link --yes --project hoop-build-lab-web && npx vercel --prod --yes
# ponytail: one app, one script. If a second Expo app needs a web build, lift this to tools/ with the app dir as an argument.
set -euo pipefail
P="$(cd "$(dirname "$0")/.." && pwd)"

if [ "${1:-}" = "--check" ]; then
  test -f "$P/web/overlay/src/app/_layout.tsx" && test -f "$P/web/overlay/src/webShim.ts"
  test -f "$P/web/overlay/public/index.html" && grep -q 'name="robots" content="noindex' "$P/web/overlay/public/index.html"
  test -f "$P/web/vercel.json" && grep -q 'X-Robots-Tag' "$P/web/vercel.json"
  ! grep -q '"react-native-web"' "$P/package.json"   # must stay out of the real project
  echo "build_web --check: PASS"; exit 0
fi

W="${1:?scratch dir}"
mkdir -p "$W"; cd "$W"
if [ ! -d node_modules/react-native-web ]; then
  rm -rf node_modules
  cp -c -R "$P/node_modules" . 2>/dev/null || cp -R "$P/node_modules" .   # APFS clone on a Mac (instant), plain copy elsewhere
  cp "$P/package.json" "$P/package-lock.json" .
  npx expo install react-native-web @expo/metro-runtime >/dev/null 2>&1
fi
rm -rf src public dist assets plugins
cp "$P/tsconfig.json" "$P/app.json" .
cp -R "$P/assets" "$P/plugins" "$P/src" .
cp -R "$P/web/overlay/src/." src/                    # web-only root layout (phone column, footer) and Alert shim
cp -R "$P/web/overlay/public" .
python3 - <<'EOF'
import json
a = json.load(open("app.json"))
a["expo"]["web"] = {"bundler": "metro", "output": "single", "favicon": "./public/favicon.png"}
json.dump(a, open("app.json", "w"), indent=2)
EOF
npx expo export -p web --output-dir dist 2>&1 | tail -1
cd dist
# Vercel drops any folder named node_modules on deploy, which 404s the icon font: rename it and repoint the bundle.
mv assets/node_modules assets/vendor
J="$(ls _expo/static/js/web/entry-*.js)"
sed -i.bak 's#assets/node_modules#assets/vendor#g' "$J" && rm "$J.bak"   # -i.bak works on both macOS and Linux sed
cp "$P/web/vercel.json" .
# oracle: the bundle must carry no preloaded gate name and no stale asset path
for w in "Quick Release" "Clean Look" "Smooth Arc" "Quick Burst" "Handle Surge" "Crossover Master" "vc_cost_per_point" "assets/node_modules"; do
  if grep -q -- "$w" "$J"; then echo "FAIL: bundle contains '$w'"; exit 1; fi
done
find assets -name "Ionicons*.ttf" | grep -q . || { echo "FAIL: icon font missing"; exit 1; }
echo "build_web: PASS  $W/dist  ($J)"
