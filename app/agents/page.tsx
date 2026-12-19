import type { Metadata } from "next";
import { MissionControl } from "@/components/agents/mission-control";

export const metadata: Metadata = {
  title: "Mission Control — KŌTAI",
  description: "Live multi-agent orchestration view for KŌTAI.",
};

export default function AgentsPage() {
  return <MissionControl />;
}
