import Link from "next/link";
import { HomeSection } from "./home-section";

export function FinalCta() {
  return (
    <HomeSection id="final-cta">
      <div className="flex flex-col items-center text-center">
        <h2
          className="text-[clamp(34px,5.5vw,72px)] font-normal leading-[1.02] tracking-[-0.02em] text-[var(--starlight)] normal-case"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          Ask the universe anything.
        </h2>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 max-sm:w-full">
          <Link
            href="/ask"
            className="inline-flex items-center justify-center rounded-[14px] bg-[var(--starlight)] px-[34px] py-[15px] text-[17px] font-semibold text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--twilight-lilac)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none max-sm:flex-1 max-sm:px-4 max-sm:whitespace-nowrap"
          >
            Ask KŌTAI
          </Link>
          <Link
            href="/explore"
            className="inline-flex items-center justify-center rounded-[14px] border border-[color-mix(in_srgb,var(--starlight)_40%,transparent)] bg-[color-mix(in_srgb,var(--ink)_45%,transparent)] px-[34px] py-[15px] text-[17px] font-semibold text-[var(--starlight)] transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--starlight)_14%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none max-sm:flex-1 max-sm:px-4 max-sm:whitespace-nowrap"
          >
            Start exploring
          </Link>
        </div>
      </div>
    </HomeSection>
  );
}
