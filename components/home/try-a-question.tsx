import Link from "next/link";
import { GLASS_CARD, HomeSection, RevealLi, RevealList } from "./home-section";

const QUESTIONS = [
  "Where is the ISS right now?",
  "Which asteroid passes closest this week?",
  "When is the next ISRO launch?",
  "What is NASA's picture of the day?",
  "What happens if an astronaut gets lost in space?",
  "How do black holes form?",
] as const;

export function TryAQuestion() {
  return (
    <HomeSection
      id="try-a-question"
      eyebrow="Try it"
      title="Try a question"
      subtext="Pick one and KŌTAI answers it, checks any live numbers and finds a video or two to go with it."
    >
      <RevealList className="mt-10 flex flex-wrap gap-3 max-md:mt-8">
        {QUESTIONS.map((question) => (
          <RevealLi key={question} className="max-md:w-full">
            <Link
              href={`/ask?q=${encodeURIComponent(question)}`}
              className={`${GLASS_CARD} inline-flex items-center gap-3 px-5 py-3 font-sans text-[17px] text-[var(--starlight)] transition-colors duration-200 hover:border-[color-mix(in_srgb,var(--twilight-lilac)_60%,transparent)] hover:bg-[color-mix(in_srgb,var(--starlight)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--twilight-lilac)] motion-reduce:transition-none max-md:w-full max-md:justify-between`}
            >
              {question}
              <span aria-hidden="true" className="text-[var(--twilight-lilac)]">
                →
              </span>
            </Link>
          </RevealLi>
        ))}
      </RevealList>
    </HomeSection>
  );
}
