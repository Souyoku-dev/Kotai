import { BODY, FEATURE_CARD, HomeSection, RevealLi, RevealList } from "./home-section";

const NEXT = [
  { title: "Discover mode", body: "Fly from planet to planet and ask about whatever you land on." },
  { title: "Research mode", body: "Sourced figures you can cite, with exports for your own work." },
  { title: "Classroom mode", body: "Answers and questions pitched for students and their teachers." },
  { title: "Every language", body: "Ask and read answers in the language you think in." },
] as const;

export function WhereWereGoing() {
  return (
    <HomeSection
      id="where-were-going"
      eyebrow="Roadmap"
      title="Where we're going"
      subtext="What we want KŌTAI to do next."
    >
      <RevealList className="mt-12 grid grid-cols-4 gap-6 max-lg:grid-cols-2 max-md:mt-8 max-md:grid-cols-1 max-md:gap-4">
        {NEXT.map((item) => (
          <RevealLi key={item.title} className={`${FEATURE_CARD} flex flex-col gap-4 p-7 max-md:p-6`}>
            <span className="self-start rounded-full border border-[color-mix(in_srgb,var(--peach)_45%,transparent)] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.18em] text-[var(--peach)] uppercase">
              Coming next
            </span>
            <h3 className="text-[17px] leading-snug font-normal tracking-[0.06em] text-[var(--starlight)] uppercase">
              {item.title}
            </h3>
            <p className={`${BODY} text-[16px]`}>{item.body}</p>
          </RevealLi>
        ))}
      </RevealList>
    </HomeSection>
  );
}
