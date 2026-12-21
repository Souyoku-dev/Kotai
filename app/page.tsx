import type { Metadata } from "next";
import { VideoHero } from "@/components/site/video-hero";
import { WhatKotaiDoes } from "@/components/home/what-kotai-does";
import { TryAQuestion } from "@/components/home/try-a-question";
import { HowItWorks } from "@/components/home/how-it-works";
import { WhyTrustIt } from "@/components/home/why-trust-it";
import { LiveFromStrip } from "@/components/home/live-from-strip";
import { WhereWereGoing } from "@/components/home/where-were-going";
import { FinalCta } from "@/components/home/final-cta";

export const metadata: Metadata = {
  title: "KŌTAI · From your city to the cosmos",
  description:
    "Ask anything about space. An AI agent team answers in plain words, checks every live number against NASA and launch data, and finds videos to watch next.",
};

export default function HomePage() {
  return (
    <main className="flex-1">
      <VideoHero />
      <div className="relative z-10">
        <WhatKotaiDoes />
        <TryAQuestion />
        <HowItWorks />
        <WhyTrustIt />
        <LiveFromStrip />
        <WhereWereGoing />
        <FinalCta />
      </div>
    </main>
  );
}
