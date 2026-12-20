import { CosmicButton } from "@/components/ui/cosmic-button";
import { GLASS_CARD, HomeSection, LABEL, RevealItem } from "./home-section";

export function FinalCta() {
  return (
    <HomeSection id="final-cta">
      <RevealItem
        className={`${GLASS_CARD} flex flex-col items-center px-8 py-16 text-center max-md:px-5 max-md:py-12`}
      >
        <p className={LABEL}>Ready when you are</p>
        <h2
          id="final-cta-heading"
          className="mt-4 text-[clamp(34px,5.5vw,72px)] font-normal leading-[1.02] tracking-[-0.02em] text-[var(--starlight)] normal-case"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          Ask the universe anything.
        </h2>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 max-sm:w-full max-sm:flex-col">
          <CosmicButton href="/ask" className="max-sm:w-full">
            Ask KŌTAI
          </CosmicButton>
          <CosmicButton href="/explore" variant="ghost" className="max-sm:w-full">
            Start exploring
          </CosmicButton>
        </div>
      </RevealItem>
    </HomeSection>
  );
}
