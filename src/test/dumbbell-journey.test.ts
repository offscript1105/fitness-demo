import { afterEach, describe, expect, it } from "vitest";
import { currentPose, HOME_STAGES, journeyState, lifterFitness, rackLaunchPose, type PoseContext } from "@/components/site/dumbbell/journey";

const context: PoseContext = {
  vw: 1280, vh: 900, mobile: false,
  rect: () => ({ left: 500, top: 350, width: 800, height: 450 } as DOMRect),
};

afterEach(() => {
  journeyState.intro = 0;
  journeyState.raw = 0;
  journeyState.maxScroll = 0;
  journeyState.stages = [];
  journeyState.stops = [];
});

describe("rack launch and persistent guide", () => {
  it("starts at the rack weight and lifts clear as a larger distinctive dumbbell", () => {
    const start = rackLaunchPose(context, 0);
    const end = rackLaunchPose(context, 1);
    expect(start.x).toBe(924);
    expect(start.y).toBe(440);
    expect(end.y).toBeLessThan(start.y - 100);
    expect(end.size).toBeGreaterThan(start.size);
    expect(rackLaunchPose(context, 0.5).glow).toBeGreaterThan(0.8);
    expect(end.glow).toBeCloseTo(0);
  });

  it("keeps the completed guide in view even when the rack scrolls off screen", () => {
    journeyState.intro = 1;
    journeyState.stages = HOME_STAGES.slice(0, 1);
    journeyState.stops = [{ a: 0, b: Infinity, cards: [] }];
    const { pose } = currentPose({ ...context, rect: () => ({ left: 500, top: -1500, width: 800, height: 450 } as DOMRect) });
    expect(pose.y).toBeGreaterThan(86);
    expect(pose.y).toBeLessThan(context.vh);
    expect(pose.x).toBeGreaterThan(0);
    expect(pose.x).toBeLessThan(context.vw);
  });

  it("lands as a smaller corner guide on phones", () => {
    const pose = rackLaunchPose({ ...context, vw: 390, vh: 844, mobile: true }, 1);
    expect(pose.size).toBe(82);
    expect(pose.x).toBe(336);
    expect(pose.y).toBe(138);
  });
});

describe("lifter transformation", () => {
  it("starts heavy at the top, ends muscular at the bottom and never gets less fit on the way", () => {
    expect(lifterFitness(0)).toBe(0);
    expect(lifterFitness(1)).toBe(1);
    let previous = 0;
    for (let step = 0; step <= 100; step += 1) {
      const fit = lifterFitness(step / 100);
      expect(fit).toBeGreaterThanOrEqual(previous);
      previous = fit;
    }
    expect(lifterFitness(0.5)).toBeGreaterThan(0.3);
    expect(lifterFitness(0.5)).toBeLessThan(0.8);
  });
});
