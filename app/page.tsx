import type { Metadata } from "next";
import { VideoHero } from "@/components/site/video-hero";
import { WhatKotaiDoes } from "@/components/home/what-kotai-does";
import { TryAQuestion } from "@/components/home/try-a-question";
import { MeetTheAgents } from "@/components/home/meet-the-agents";
import { WhyTrustIt } from "@/components/home/why-trust-it";
import { LiveFromStrip } from "@/components/home/live-from-strip";
import { WhereWereGoing } from "@/components/home/where-were-going";
import { FinalCta } from "@/components/home/final-cta";

export const metadata: Metadata = {
  title: "KŌTAI · From your city to the cosmos",
  description:
    "Ask space questions. An AI agent team answers with live NASA and launch data, and every number is verified.",
};

export default function HomePage() {
  return (
    <main className="flex-1">
      <VideoHero />
      <div className="relative z-10 py-[60px] max-md:py-[40px]">
        <WhatKotaiDoes />
        <TryAQuestion />
        <MeetTheAgents />
        <WhyTrustIt />
        <LiveFromStrip />
        <WhereWereGoing />
        <FinalCta />
      </div>
    </main>
  );
}
