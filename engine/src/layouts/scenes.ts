import type { SceneName } from "../schema/director";

export interface RegionRect {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  opacity: number;
  isPip?: boolean;
}

export interface SceneLayoutSpec {
  camera: RegionRect;
  stage: RegionRect;
  screen: RegionRect;
}

const PIP_RECT: RegionRect = {
  x: 1528,
  y: 804,
  width: 344,
  height: 216,
  radius: 18,
  opacity: 1,
  isPip: true,
};

const HIDDEN_CAMERA: RegionRect = {
  ...PIP_RECT,
  opacity: 0,
};

const HIDDEN_STAGE: RegionRect = {
  x: 48,
  y: 48,
  width: 1216,
  height: 984,
  radius: 22,
  opacity: 0,
};

const SCREEN_SHOWCASE: RegionRect = {
  x: 44,
  y: 44,
  width: 1832,
  height: 992,
  radius: 20,
  opacity: 1,
};

export const SCENES: Record<SceneName, SceneLayoutSpec> = {
  // Left 2/3 animation stage + Right 1/3 talking head
  scene_1: {
    stage: { x: 48, y: 48, width: 1216, height: 984, radius: 22, opacity: 1 },
    camera: { x: 1292, y: 48, width: 580, height: 984, radius: 22, opacity: 1, isPip: false },
    screen: { ...SCREEN_SHOWCASE, opacity: 0 },
  },
  // 92% styled screen showcase + bottom-right talking-head PiP
  scene_2: {
    stage: HIDDEN_STAGE,
    camera: PIP_RECT,
    screen: SCREEN_SHOWCASE,
  },
  // 100% full-screen theory / heavy motion (camera hidden, voiceover continues)
  scene_3: {
    stage: { x: 0, y: 0, width: 1920, height: 1080, radius: 0, opacity: 1 },
    camera: HIDDEN_CAMERA,
    screen: { ...SCREEN_SHOWCASE, opacity: 0 },
  },
};

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpRect(a: RegionRect, b: RegionRect, t: number): RegionRect {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    width: lerp(a.width, b.width, t),
    height: lerp(a.height, b.height, t),
    radius: lerp(a.radius, b.radius, t),
    opacity: lerp(a.opacity, b.opacity, t),
    isPip: t > 0.5 ? b.isPip : a.isPip,
  };
}
