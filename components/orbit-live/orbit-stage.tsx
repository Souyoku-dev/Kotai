"use client";

// Orbit Live's WebGL stage. Loaded with next/dynamic and ssr:false, so three
// and the scene code are only ever imported in the browser. It mounts the
// scene into elements the page already rendered and disposes it on unmount.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { useEffect, type RefObject } from "react";
import { createOrbitScene, type SceneApi, type SceneOptions } from "./scene";

export type OrbitStageProps = {
  stageRef: RefObject<HTMLDivElement | null>;
  labelsRef: RefObject<HTMLDivElement | null>;
  getOptions: () => SceneOptions;
  onScene: (scene: SceneApi | null) => void;
  onFail: (err: unknown) => void;
};

export default function OrbitStage({ stageRef, labelsRef, getOptions, onScene, onFail }: OrbitStageProps) {
  useEffect(() => {
    const el = stageRef.current;
    const labels = labelsRef.current;
    if (!el || !labels) return;
    let scene: SceneApi | null = null;
    try {
      scene = createOrbitScene(THREE, OrbitControls, el, labels, getOptions());
      onScene(scene);
    } catch (err) {
      onFail(err);
    }
    return () => {
      onScene(null);
      scene?.dispose();
    };
    // Built once per mount; callbacks read live values through refs in the shell.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
