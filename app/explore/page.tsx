import type { Metadata } from "next";
import { ExploreClient } from "@/components/explore/explore-client";

export const metadata: Metadata = {
  title: "Explore · KŌTAI",
  description:
    "Articles, videos, papers, and imagery from across space, newest first.",
};

export default function ExplorePage() {
  return <ExploreClient />;
}
