import type { Metadata } from "next";
import { Orrery } from "@/components/orrery/orrery";

export const metadata: Metadata = {
  title: "Orrery · KŌTAI",
  description:
    "A 3D orrery of the solar system: switch between nine planets and compare their atmosphere, temperature, gravity, moons, radius and orbit.",
};

export default function OrreryPage() {
  return (
    <main className="relative z-10 flex-1">
      <Orrery />
    </main>
  );
}
