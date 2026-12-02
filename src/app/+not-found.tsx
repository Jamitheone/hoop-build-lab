// Any unknown link (a typo, an old deep link) lands on Build Planner. Without this file expo-router shows its own
// "Unmatched Route" page, which carries a Sitemap link: a screen we never designed and do not want in the app.
import { Redirect } from 'expo-router';

export default function NotFound() {
  return <Redirect href="/" />;
}
