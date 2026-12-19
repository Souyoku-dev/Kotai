import { SpineSection } from "@/components/site/spine-section";
import { TelemetryStrip } from "@/components/site/telemetry-strip";

export default function HomePage() {
  return (
    <main className="flex-1">
      <SpineSection />
      <TelemetryStrip />
    </main>
  );
}
