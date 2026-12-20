import { BODY, GLASS_CARD, HomeSection, LABEL, RevealItem, RevealLi, RevealList } from "./home-section";

const POINTS = [
  "The AI never types a number.",
  "Code fills every figure from the source.",
  "Tap any number to see where it came from.",
] as const;

const NUMBER =
  "font-mono border-b border-dotted border-[var(--twilight-lilac)] px-0.5 text-[0.95em] text-[var(--starlight)]";

export function WhyTrustIt() {
  return (
    <HomeSection
      id="why-trust-it"
      eyebrow="Verified"
      title="Why you can trust it"
      subtext="Numbers come from code and their source, never from the AI."
    >
      <RevealItem className="mt-12 grid grid-cols-2 items-start gap-12 max-lg:grid-cols-1 max-md:mt-8 max-md:gap-8">
        {/* Static mock of an answer with one source popover open */}
        <figure className={`${GLASS_CARD} p-8 max-md:p-6`}>
          <figcaption className={LABEL}>Example answer</figcaption>
          <p className="mt-5 font-sans text-[20px] leading-[1.7] text-[var(--starlight)] max-md:text-[18px]">
            The ISS is moving at about <span className={NUMBER}>27,600 km/h</span>, roughly{" "}
            <span
              className={`${NUMBER} rounded-sm bg-[color-mix(in_srgb,var(--twilight-lilac)_18%,transparent)]`}
            >
              420 km
            </span>{" "}
            above the Earth.
          </p>
          <div
            role="note"
            aria-label="Source for 420 km"
            className="relative mt-5 w-full max-w-[300px] rounded-xl border border-[color-mix(in_srgb,var(--twilight-lilac)_35%,transparent)] bg-[color-mix(in_srgb,var(--ink)_92%,var(--dusk-blue))] p-4 shadow-lg"
          >
            <span
              aria-hidden="true"
              className="absolute -top-[6px] left-8 size-[10px] rotate-45 border-t border-l border-[color-mix(in_srgb,var(--twilight-lilac)_35%,transparent)] bg-[color-mix(in_srgb,var(--ink)_92%,var(--dusk-blue))]"
            />
            <span className="block font-mono text-[10px] tracking-[0.16em] text-[var(--twilight-lilac)] uppercase">
              Source · ISS altitude
            </span>
            <span className="mt-1 block font-mono text-[16px] text-[var(--starlight)]">
              420 <span className="text-[12px] text-[color-mix(in_srgb,var(--starlight)_75%,transparent)]">km</span>
            </span>
            <span className="mt-2 block text-[13px] text-[color-mix(in_srgb,var(--starlight)_82%,transparent)]">
              From: <span className="text-[var(--twilight-lilac)] underline decoration-dotted underline-offset-2">Where the ISS at? ↗</span>
            </span>
            <span className="mt-1.5 block font-mono text-[10px] text-[color-mix(in_srgb,var(--starlight)_60%,transparent)]">
              Fetched live when you ask
            </span>
          </div>
        </figure>

        <RevealList ordered className={`${GLASS_CARD} flex flex-col gap-6 p-8 max-md:p-6`}>
          {POINTS.map((point, index) => (
            <RevealLi key={point} className="flex items-start gap-5">
              <span className="mt-1 font-mono text-[13px] text-[var(--verified)]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className={`${BODY} text-[var(--starlight)]`}>{point}</p>
            </RevealLi>
          ))}
        </RevealList>
      </RevealItem>
    </HomeSection>
  );
}
