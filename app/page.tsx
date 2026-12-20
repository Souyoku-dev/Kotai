import type { Metadata } from "next";
import { VideoHero } from "@/components/site/video-hero";

export const metadata: Metadata = {
  title: "KŌTAI · From your city to the cosmos",
  description:
    "Ask space questions. An AI agent team answers with live NASA and launch data, and every number is verified.",
};

export default function HomePage() {
  return (
    <main className="flex-1">
      <VideoHero />
    </main>
  );
}
