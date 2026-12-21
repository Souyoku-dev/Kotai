import type { Metadata } from "next";
import { AskClient } from "@/components/ask/ask-client";

export const metadata: Metadata = {
  title: "Ask KŌTAI · Space Q&A",
  description:
    "Ask anything about space. Live NASA and launch numbers are checked against their source, and every answer comes with videos to watch next.",
};

export default function AskPage() {
  return (
    <main className="relative z-10 flex-1">
      <AskClient />
    </main>
  );
}
