// Scroll choreography for the persistent 3D dumbbell. Browser-safe: no three.js imports here.

export type Pose = {
  /** Centre in viewport pixels. */
  x: number;
  y: number;
  /** Longest side in viewport pixels. */
  size: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  /** Cumulative full turns; a change between two stages becomes a flip in the air. */
  flips: number;
  /** Idle turntable speed in rad/s. */
  spin: number;
  /** Idle float amplitude in pixels. */
  float: number;
  glow: number;
  badges: number;
  /** 0 = dumbbell, 1 = trophy. */
  morph: number;
  /** Canvas opacity. */
  dim: number;
  /** How strongly it tilts towards the cursor. */
  mouse: number;
  /** How strongly it points at the nearest card of the stage. */
  point: number;
};

export type PoseContext = {
  vw: number;
  vh: number;
  mobile: boolean;
  rect: (selector: string) => DOMRect | null;
};

export type Stage = {
  selector: string;
  cards?: string;
  pose: (context: PoseContext) => Pose;
};

export type Stop = { a: number; b: number; cards: HTMLElement[] };

const BASE: Pose = {
  x: 0,
  y: 0,
  size: 120,
  rotX: 0.35,
  rotY: -0.5,
  rotZ: 0.18,
  flips: 0,
  spin: 0.3,
  float: 8,
  glow: 0,
  badges: 0,
  morph: 0,
  dim: 1,
  mouse: 0.25,
  point: 0,
};

const corner = (c: PoseContext): Pick<Pose, "x" | "y" | "size"> =>
  c.mobile ? { x: c.vw - 50, y: 118, size: 72 } : { x: c.vw - 86, y: 150, size: 124 };

const guide = (flips: number) => (c: PoseContext): Pose => ({
  ...BASE,
  ...corner(c),
  rotX: 0.5,
  rotY: -0.3,
  rotZ: 0.6,
  flips,
  spin: 0,
  float: 9,
  mouse: 0.12,
  point: 1,
});

export const HOME_STAGES: Stage[] = [
  {
    selector: ".hero",
    pose: (c) => {
      const r = c.rect(".hero-equipment");
      const place = r
        ? { x: r.left + r.width * 0.53, y: r.top + r.height * (c.mobile ? 0.5 : 0.2), size: Math.min(r.width * 0.36, 460) }
        : { x: c.vw * 0.72, y: c.vh * 0.4, size: c.vw * 0.28 };
      return { ...BASE, ...place, spin: 0.35, float: 10, mouse: 1 };
    },
  },
  {
    selector: ".about-section",
    pose: (c) => {
      const r = c.rect(".about-visual");
      const place = r
        ? { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.width * 0.8, r.height * 0.95, 520) }
        : { x: c.vw * 0.25, y: c.vh * 0.5, size: c.vw * 0.3 };
      return { ...BASE, ...place, rotX: 0.3, rotZ: -0.45, flips: 1, spin: 0.25, mouse: 0.4 };
    },
  },
  { selector: ".programs-section", cards: ".program-card", pose: guide(1) },
  {
    selector: ".why-section",
    pose: (c) => ({
      ...BASE,
      ...(c.mobile ? { x: 48, y: c.vh - 86, size: 72 } : { x: 96, y: c.vh * 0.8, size: 150 }),
      rotZ: 0.5,
      flips: 2,
      spin: 0.5,
    }),
  },
  { selector: "#trainers", cards: ".trainer-card", pose: guide(2) },
  {
    selector: ".membership-section",
    pose: (c) => ({
      ...BASE,
      x: c.vw / 2,
      y: c.vh * 0.54,
      size: c.mobile ? c.vw * 0.78 : Math.min(c.vw * 0.52, 640),
      rotX: 0.45,
      rotZ: -0.2,
      flips: 3,
      spin: 0.3,
      glow: 1,
      badges: 1,
      dim: c.mobile ? 0.3 : 0.34,
    }),
  },
  {
    selector: ".testimonials-section",
    pose: (c) => ({
      ...BASE,
      ...(c.vw >= 1000 ? { x: c.vw - Math.max(96, (c.vw - 760) / 4), y: c.vh * 0.5, size: 170 } : corner(c)),
      flips: 3,
      spin: 0.4,
      glow: 0.15,
    }),
  },
  {
    selector: ".cta-section",
    pose: (c) => {
      const r = c.rect(".cta-trophy-slot");
      const place =
        r && r.width > 0
          ? { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.width, r.height) * 1.05 }
          : { x: c.vw - 60, y: c.vh - 110, size: 96 };
      return { ...BASE, ...place, rotX: 0.12, rotY: 0, rotZ: 0, flips: 3, spin: 0.5, float: 6, glow: 0.45, morph: 1, mouse: 0.3 };
    },
  },
  {
    selector: ".contact-section",
    pose: (c) => {
      const form = c.mobile ? null : c.rect(".contact-form");
      const place = form
        ? { x: form.left - 60, y: c.vh * 0.5, size: 92 }
        : { x: c.vw - 46, y: c.vh - 96, size: 78 };
      return { ...BASE, ...place, rotX: 0.1, rotY: 0, rotZ: 0, flips: 3, spin: 0.12, float: 10, glow: 0.2, morph: 1, mouse: 0.1 };
    },
  },
];

/** Shared, mutable state: GSAP writes it, the render loop reads it. */
export const journeyState = {
  /** Scroll progress 0..1, smoothed by a GSAP timeline with scrub. */
  raw: 0,
  /** Extra turntable angle, used for the quick spin on page changes. */
  spin: 0,
  /** Entrance scale after the intro. */
  intro: 0,
  maxScroll: 0,
  stages: [] as Stage[],
  stops: [] as Stop[],
};

/** Where each stage holds, in scroll pixels. Between two holds the dumbbell travels. */
export function buildStops(
  sections: { top: number; height: number }[],
  vh: number,
): { a: number; b: number }[] {
  const stops: { a: number; b: number }[] = [];
  sections.forEach((section, index) => {
    let a = section.top - vh * 0.35;
    let b = section.top + section.height - vh * 0.65;
    if (b < a) a = b = section.top + section.height / 2 - vh / 2;
    if (index === 0) {
      a = 0;
      b = vh * 0.1;
    }
    const previous = stops[index - 1];
    if (previous) a = Math.max(a, previous.b + 1);
    b = Math.max(a, b);
    stops.push({ a, b });
  });
  const last = stops[stops.length - 1];
  if (last) last.b = Number.POSITIVE_INFINITY;
  return stops;
}

export function locate(
  stops: { a: number; b: number }[],
  scroll: number,
): { from: number; to: number; mix: number } {
  for (let index = 0; index < stops.length; index += 1) {
    const stop = stops[index];
    if (!stop || scroll > stop.b) continue;
    if (index === 0 || scroll >= stop.a) return { from: index, to: index, mix: 0 };
    const start = stops[index - 1]?.b ?? 0;
    const span = stop.a - start;
    return { from: index - 1, to: index, mix: span > 0 ? (scroll - start) / span : 1 };
  }
  const last = Math.max(0, stops.length - 1);
  return { from: last, to: last, mix: 0 };
}

export function measureJourney(stages: Stage[]) {
  const vh = window.innerHeight;
  const found = stages.flatMap((stage) => {
    const element = document.querySelector<HTMLElement>(stage.selector);
    if (!element) return [];
    const box = element.getBoundingClientRect();
    const cards = stage.cards ? Array.from(document.querySelectorAll<HTMLElement>(stage.cards)) : [];
    return [{ stage, top: box.top + window.scrollY, height: box.height, cards }];
  });
  const ranges = buildStops(found, vh);
  journeyState.stages = found.map((entry) => entry.stage);
  journeyState.stops = found.map((entry, index) => ({
    a: ranges[index]?.a ?? 0,
    b: ranges[index]?.b ?? 0,
    cards: entry.cards,
  }));
  journeyState.maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mixNumber = (a: number, b: number, t: number) => a + (b - a) * t;

/** The pose for this frame, plus the card (if any) the dumbbell should point at. */
export function currentPose(context: PoseContext): { pose: Pose; target: { x: number; y: number } | null } {
  const { stages, stops } = journeyState;
  const where = locate(stops, journeyState.raw * journeyState.maxScroll);
  const fromStage = stages[where.from];
  const toStage = stages[where.to];
  if (!fromStage || !toStage) {
    // No journey on this page: idle quietly in the corner.
    return { pose: { ...BASE, ...corner(context), spin: 0.4 }, target: null };
  }
  const a = fromStage.pose(context);
  const b = toStage.pose(context);
  const t = easeInOut(Math.min(1, Math.max(0, where.mix)));
  const pose = { ...a };
  (Object.keys(a) as (keyof Pose)[]).forEach((key) => {
    pose[key] = mixNumber(a[key], b[key], t);
  });
  // Rise a little while travelling, so the move reads as a flight.
  pose.y -= Math.sin(Math.PI * t) * context.vh * 0.06;

  const cards = (stops[where.to]?.cards.length ? stops[where.to]?.cards : stops[where.from]?.cards) ?? [];
  let target: { x: number; y: number } | null = null;
  let best = Number.POSITIVE_INFINITY;
  for (const card of cards) {
    const box = card.getBoundingClientRect();
    const centre = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const distance = Math.abs(centre.y - context.vh / 2);
    if (distance < best) {
      best = distance;
      target = centre;
    }
  }
  return { pose, target };
}
