import type { Metadata } from "next";
import { OrbitLive } from "@/components/orbit-live/orbit-live";

export const metadata: Metadata = {
  title: "Orbit Live · KŌTAI",
  description:
    "A real-time 3D solar system: planets, asteroids, comets, meteor showers and satellites, moved by real orbital mechanics for any date.",
};

export default function OrbitLivePage() {
  return (
    <main className="relative z-10 flex-1">
      <OrbitLive />
    </main>
  );
}
