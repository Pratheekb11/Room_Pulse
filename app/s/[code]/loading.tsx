import { LoadingScreen } from "@/components/StatusScreens";

// Shown the moment someone taps Join (or opens a code link) until the presentation arrives; after a moment it
// explains that a first load after a quiet spell takes a few seconds, so a cold start never looks like a dead page.
export default function Loading() {
  return <LoadingScreen label="Opening the presentation" />;
}
