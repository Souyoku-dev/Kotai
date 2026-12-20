"use client";

// The Orrery's WebGL stage. Loaded with next/dynamic and ssr:false, so three
// is only ever imported in the browser. It mounts the scene (create-hero.ts)
// into the stage element that the page already rendered, and disposes it on
// unmount. Any failure calls onFail, and the page falls back to .no-webgl.

import * as THREE from "three";
import { useEffect, type RefObject } from "react";
import { createHero, type HeroApi, type HeroOptions } from "./create-hero";

export type OrreryStageProps = {
  stageRef: RefObject<HTMLDivElement | null>;
  getOptions: () => HeroOptions;
  onScene: (scene: HeroApi | null) => void;
  onFail: (err: unknown) => void;
};

export default function OrreryStage({ stageRef, getOptions, onScene, onFail }: OrreryStageProps) {
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let scene: HeroApi | null = null;
    try {
      scene = createHero(THREE, el, getOptions());
      onScene(scene);
    } catch (err) {
      onFail(err);
    }
    return () => {
      onScene(null);
      scene?.dispose();
    };
    // The scene is built once per mount; the callbacks read live values through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
