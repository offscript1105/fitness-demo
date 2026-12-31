import { afterEach, describe, expect, it } from "vitest";
import { currentPose, HOME_STAGES, journeyState, rackLaunchPose, type PoseContext } from "@/components/site/dumbbell/journey";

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
  it("starts at the rack weight with a short lift and modest opening size", () => {
    const start = rackLaunchPose(context, 0);
    const end = rackLaunchPose(context, 1);
    expect(start.x).toBe(924);
    expect(start.y).toBe(440);
    expect(start.y - end.y).toBe(60);
    expect(start.x - end.x).toBe(16);
    expect(end.size).toBe(184);
    for (let step = 0; step <= 10; step += 1) {
      const pose = rackLaunchPose(context, step / 10);
      expect(start.y - pose.y).toBeLessThanOrEqual(72);
      expect(pose.size).toBeLessThanOrEqual(240);
    }
    expect(HOME_STAGES[1]?.pose(context).size).toBeGreaterThan(end.size);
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

  it("keeps the phone opening small and close to the rack", () => {
    const phone = { ...context, vw: 390, vh: 844, mobile: true,
      rect: () => ({ left: 94, top: 350, width: 390, height: 218 } as DOMRect) };
    const start = rackLaunchPose(phone, 0);
    const pose = rackLaunchPose(phone, 1);
    expect(pose.size).toBe(72);
    expect(start.x - pose.x).toBeCloseTo(8);
    expect(start.y - pose.y).toBe(36);
  });
});
