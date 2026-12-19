"use client";

import { useContext, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  GlobalLayoutRouterContext,
  LayoutRouterContext,
} from "next/dist/shared/lib/app-router-context.shared-runtime";
import ChromaBlurTransition from "@/components/smoothui/chroma-blur-transition";

/**
 * Freezes Next.js App Router's router contexts for an outgoing route once
 * pathname changes so the previous page stays visible until the sweep midpoint.
 */
function FrozenRoute({
  children,
  routeKey,
}: {
  children: ReactNode;
  routeKey: string;
}) {
  const currentPathname = usePathname();
  const layoutContext = useContext(LayoutRouterContext);
  const globalContext = useContext(GlobalLayoutRouterContext);
  const [frozenLayout] = useState(layoutContext);
  const [frozenGlobal] = useState(globalContext);

  const isCurrent = routeKey === currentPathname;

  return (
    <GlobalLayoutRouterContext.Provider
      value={isCurrent ? globalContext : frozenGlobal}
    >
      <LayoutRouterContext.Provider
        value={isCurrent ? layoutContext : frozenLayout}
      >
        {children}
      </LayoutRouterContext.Provider>
    </GlobalLayoutRouterContext.Provider>
  );
}

/** Wraps route content in SmoothUI's chroma-blur page transition keyed by pathname. */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <ChromaBlurTransition
      transitionKey={pathname}
      className="flex flex-1 flex-col rounded-none bg-transparent"
    >
      <FrozenRoute key={pathname} routeKey={pathname}>
        {children}
      </FrozenRoute>
    </ChromaBlurTransition>
  );
}
