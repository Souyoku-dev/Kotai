import type { ReactNode } from "react";
import { BODY, FEATURE_CARD, HomeSection, RevealLi, RevealList } from "./home-section";

const ICON_PROPS = {
  width: 28,
  height: 28,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function AskIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z" />
      <path d="M9.8 8.2a2.2 2.2 0 1 1 3 2.05c-.5.2-.8.62-.8 1.15v.3" />
      <path d="M12 13.6h.01" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M3.5 20.5h17" />
      <path d="M6.5 20.5v-6" />
      <path d="M11 20.5V9" />
      <path d="M15.5 20.5v-8" />
      <path d="M20 20.5V5" />
      <path d="M5 9.5 10 5l4 3.5 5.5-5" />
    </svg>
  );
}

function VerifyIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M12 2.8 4.5 5.6v5.6c0 4.7 3.1 8.4 7.5 10 4.4-1.6 7.5-5.3 7.5-10V5.6z" />
      <path d="m8.6 12.1 2.4 2.4 4.6-4.8" />
    </svg>
  );
}

const ITEMS: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "Ask anything about space",
    body: "From black holes to tonight's launch, type a question in plain words. A team of AI agents plans it, fetches any live data and writes a clear answer with videos to watch next.",
    icon: <AskIcon />,
  },
  {
    title: "See live data as charts",
    body: "ISS position, asteroid passes and launches are drawn as charts, built only from verified facts.",
    icon: <ChartIcon />,
  },
  {
    title: "Verify every number",
    body: "Code fills in every figure straight from its source. Tap a number to see where it came from.",
    icon: <VerifyIcon />,
  },
];

export function WhatKotaiDoes() {
  return (
    <HomeSection
      id="what-kotai-does"
      eyebrow="What it does"
      title="What KŌTAI does"
      subtext="Plain questions in, clear answers out, with live data drawn as charts and every number checked."
    >
      <RevealList className="mt-12 grid grid-cols-3 gap-6 max-lg:grid-cols-2 max-md:mt-8 max-md:grid-cols-1 max-md:gap-4">
        {ITEMS.map((item) => (
          <RevealLi key={item.title} className={`${FEATURE_CARD} flex flex-col gap-5 p-8 max-md:p-6`}>
            <span className="text-[var(--twilight-lilac)]">{item.icon}</span>
            <h3 className="text-[18px] leading-snug font-normal tracking-[0.06em] text-[var(--starlight)] uppercase">
              {item.title}
            </h3>
            <p className={BODY}>{item.body}</p>
          </RevealLi>
        ))}
      </RevealList>
    </HomeSection>
  );
}
