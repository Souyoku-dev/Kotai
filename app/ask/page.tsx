import type { Metadata } from "next";
import { AskClient } from "@/components/ask/ask-client";

export const metadata: Metadata = {
  title: "Ask KŌTAI · Space Q&A",
  description:
    "Space questions answered with live NASA and ISRO data. Every number verified.",
};

export default function AskPage() {
  return (
    <main className="relative z-10 flex-1">
      <AskClient />
    </main>
  );
}
