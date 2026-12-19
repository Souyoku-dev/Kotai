import type { Metadata } from "next";
import { MissionControl } from "@/components/agents/mission-control";

export const metadata: Metadata = {
  title: "Mission Control — KŌTAI",
  description: "Constellation view of KŌTAI's AI agents verifying an answer.",
};

export default function AgentsPage() {
  return <MissionControl />;
}
