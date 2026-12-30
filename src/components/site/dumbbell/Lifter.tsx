import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { journeyState, lifterFitness } from "./journey";

const mix = THREE.MathUtils.lerp;
const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
const BONE = 0.2;
/** Man height below his raised hand, in his own units. */
const HEIGHT = 1.17;

type Part = THREE.Mesh | null;

const RING_SEGMENTS = 28;
/** Torso cross-sections from collar to hem: y, then [half width, front depth, back depth] heavy and fit. */
const RINGS: [number, [number, number, number], [number, number, number]][] = [
  [0.05, [0.046, 0.042, 0.042], [0.048, 0.042, 0.042]],
  [0.022, [0.118, 0.062, 0.06], [0.142, 0.062, 0.064]],
  [-0.03, [0.15, 0.1, 0.078], [0.17, 0.092, 0.078]],
  [-0.08, [0.162, 0.138, 0.082], [0.17, 0.112, 0.08]],
  [-0.13, [0.174, 0.176, 0.086], [0.15, 0.092, 0.075]],
  [-0.18, [0.186, 0.212, 0.09], [0.128, 0.076, 0.07]],
  [-0.23, [0.196, 0.236, 0.095], [0.113, 0.068, 0.066]],
  [-0.28, [0.19, 0.214, 0.096], [0.109, 0.066, 0.066]],
  [-0.32, [0.176, 0.16, 0.096], [0.112, 0.07, 0.07]],
  [-0.355, [0.164, 0.122, 0.094], [0.115, 0.072, 0.072]],
];

function torsoGeometry() {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(RINGS.length * (RING_SEGMENTS + 1) * 3);
  const index: number[] = [];
  const row = RING_SEGMENTS + 1;
  for (let ring = 0; ring < RINGS.length - 1; ring += 1) {
    for (let segment = 0; segment < RING_SEGMENTS; segment += 1) {
      const a = ring * row + segment;
      index.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Reshape the torso for this frame: one smooth skin from collar to hem. */
function shapeTorso(geometry: THREE.BufferGeometry, fit: number, breath: number) {
  const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
  RINGS.forEach(([y, heavy, lean], ring) => {
    const width = mix(heavy[0], lean[0], fit);
    const middle = ring > 2 && ring < RINGS.length - 1 ? breath : 1;
    const front = mix(heavy[1], lean[1], fit) * middle;
    const back = mix(heavy[2], lean[2], fit);
    for (let segment = 0; segment <= RING_SEGMENTS; segment += 1) {
      // The seam sits at the back.
      const angle = -Math.PI / 2 + (segment / RING_SEGMENTS) * Math.PI * 2;
      const depth = Math.sin(angle);
      positions.setXYZ(ring * (RING_SEGMENTS + 1) + segment, Math.cos(angle) * width, y, depth * (depth > 0 ? front : back));
    }
  });
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** Stretch a unit cylinder between two points in the body plane. */
function limb(mesh: Part, ax: number, ay: number, bx: number, by: number, radius: number) {
  if (!mesh) return;
  const dx = bx - ax;
  const dy = by - ay;
  mesh.position.set((ax + bx) / 2, (ay + by) / 2, 0);
  mesh.rotation.z = Math.atan2(-dx, dy);
  mesh.scale.set(radius, Math.hypot(dx, dy), radius);
}

function ball(mesh: Part, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) {
  if (!mesh) return;
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
}

/**
 * The lifter: a heavy man who takes the dumbbell off the rack and carries it down the page,
 * getting leaner and more muscular with scroll progress. His raised hand is the group origin,
 * which is the dumbbell's centre, so the dumbbell can turn freely in his grip.
 */
export default function Lifter({ mobile }: { mobile: boolean }) {
  const man = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const parts = useRef<Record<string, Part>>({});
  const live = useRef({ fit: 0, scale: 0, drop: 0 });
  const part = (name: string) => (node: Part) => {
    parts.current[name] = node;
  };

  const materials = useMemo(
    () => ({
      skin: new THREE.MeshPhysicalMaterial({ color: "#b8805d", roughness: 0.5, metalness: 0, sheen: 0.4, sheenColor: new THREE.Color("#ffd0b0"), sheenRoughness: 0.5 }),
      shirt: new THREE.MeshStandardMaterial({ color: "#dedcd6", roughness: 0.85, metalness: 0, side: THREE.DoubleSide }),
      shorts: new THREE.MeshStandardMaterial({ color: "#c5ff41", roughness: 0.6, metalness: 0.05 }),
      dark: new THREE.MeshStandardMaterial({ color: "#161616", roughness: 0.55, metalness: 0.2 }),
      hair: new THREE.MeshStandardMaterial({ color: "#1d1512", roughness: 0.9, metalness: 0 }),
      white: new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: 0.6, metalness: 0 }),
    }),
    [],
  );
  const geometry = useMemo(() => {
    const detail = mobile ? 16 : 28;
    return {
      sphere: new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7)),
      tube: new THREE.CylinderGeometry(1, 1, 1, detail),
      // Limbs narrow towards the wrist, knee and ankle.
      taper: new THREE.CylinderGeometry(0.72, 1, 1, detail),
      cap: new THREE.SphereGeometry(1, detail, Math.round(detail * 0.5), 0, Math.PI * 2, 0, Math.PI * 0.43),
      torso: torsoGeometry(),
    };
  }, [mobile]);

  useFrame((state, rawDelta) => {
    const group = man.current;
    const torso = body.current;
    const parent = group?.parent;
    if (!group || !torso || !parent) return;
    const delta = Math.min(rawDelta, 0.05);
    const time = state.clock.elapsedTime;
    const now = live.current;
    const p = parts.current;
    const vh = window.innerHeight;
    const world = state.viewport.height / vh;
    const sizePx = parent.scale.x / world;
    const handPx = vh / 2 - parent.position.y / world;

    const fit = (now.fit = THREE.MathUtils.damp(now.fit, lifterFitness(journeyState.raw), 4, delta));
    // Once the dumbbell is a trophy he holds it up by its base.
    now.drop = THREE.MathUtils.damp(now.drop, smooth(0.5, 1, journeyState.morph) * 0.38, 5, delta);
    // In the trophy slot his feet stay inside it, clear of the buttons underneath.
    const slot = journeyState.morph > 0.5 ? document.querySelector(".cta-trophy-slot")?.getBoundingClientRect() : null;
    const floor = slot && slot.height > 0 && handPx > slot.top && handPx < slot.bottom ? slot.bottom : vh - 10;
    const room = (floor - handPx - now.drop * sizePx) / HEIGHT;
    const heightPx = Math.max(64, Math.min(sizePx * 1.5, vh * 0.4, 340, room));
    const target = (heightPx * world) / Math.max(parent.scale.x, 0.0001);
    now.scale = now.scale === 0 ? target : THREE.MathUtils.damp(now.scale, target, 6, delta);
    group.scale.setScalar(now.scale);
    group.position.y = -now.drop;
    group.rotation.y = Math.sin(time * 0.7) * 0.22;

    // Off the rack: the arm starts bent and presses out; after that he keeps doing slow reps.
    const launch = Math.min(1, Math.max(0, journeyState.intro));
    const rep = Math.pow(Math.max(0, Math.sin(time * 1.15)), 3) * 0.09 * smooth(0.8, 1, launch);
    const reach = mix(0.23, 0.39, smooth(0.15, 0.9, launch)) - rep;
    const breath = 1 + Math.sin(time * 1.8) * 0.02 * (1.4 - fit);
    const shoulder = mix(0.13, 0.165, fit);
    torso.position.set(0.03 - shoulder, -reach, 0);

    // Raised arm, two-bone IK from the shoulder to the hand on the bar.
    const hx = shoulder - 0.03;
    const hy = reach;
    const reachLength = Math.hypot(hx - shoulder, hy);
    const bend = Math.sqrt(Math.max(0, BONE * BONE - (reachLength * reachLength) / 4));
    const ex = (shoulder + hx) / 2 + (hy / reachLength) * bend;
    const ey = hy / 2 + ((shoulder - hx) / reachLength) * bend;
    const upper = mix(0.058, 0.054, fit);
    const fore = mix(0.044, 0.046, fit);
    const biceps = mix(0.054, 0.064, fit);
    const armPart = (name: string, sx: number, sy: number, mx: number, my: number, tx: number, ty: number, curl: number) => {
      limb(p[`arm${name}1`] ?? null, sx, sy, mx, my, upper);
      limb(p[`arm${name}2`] ?? null, mx, my, tx, ty, fore);
      ball(p[`biceps${name}`] ?? null, mix(sx, mx, 0.5), mix(sy, my, 0.5), 0.014, biceps * 0.86, biceps * (1.25 + curl * 0.25), biceps * 0.9);
      ball(p[`forearm${name}`] ?? null, mix(mx, tx, 0.3), mix(my, ty, 0.3), 0.004, fore * mix(0.95, 1.12, fit), 0.06, fore * mix(0.95, 1.1, fit));
      // Muscles lie along their bones.
      const along = p[`biceps${name}`];
      if (along) along.rotation.z = Math.atan2(-(mx - sx), my - sy);
      const lower = p[`forearm${name}`];
      if (lower) lower.rotation.z = Math.atan2(-(tx - mx), ty - my);
      ball(p[`elbow${name}`] ?? null, mx, my, 0, upper * 0.74);
      ball(p[`hand${name}`] ?? null, tx, ty, 0, 0.037, 0.044, 0.034);
    };
    armPart("A", shoulder, 0, ex, ey, hx, hy, 0);

    // Free arm: hangs at his side while heavy, curls into a flex once he is fit.
    const flex = smooth(0.72, 1, fit);
    const pump = flex * Math.sin(time * 2.3) * 0.012;
    armPart(
      "B", -shoulder, 0,
      mix(-shoulder - 0.05, -shoulder - 0.19, flex), mix(-0.19, 0.02, flex),
      mix(-shoulder - 0.035, -shoulder - 0.12, flex), mix(-0.37, 0.2 + pump, flex),
      flex,
    );

    const delt = mix(0.06, 0.08, fit);
    ball(p["deltA"] ?? null, shoulder, 0, 0, delt, delt * 0.95, delt * 0.92);
    ball(p["deltB"] ?? null, -shoulder, 0, 0, delt, delt * 0.95, delt * 0.92);
    shapeTorso(geometry.torso, fit, breath);
    const pec = mix(0.05, 0.07, fit);
    ball(p["pecA"] ?? null, 0.066, -0.062, mix(0.085, 0.058, fit), pec * 1.05, pec * 0.78, pec * 0.62);
    ball(p["pecB"] ?? null, -0.066, -0.062, mix(0.085, 0.058, fit), pec * 1.05, pec * 0.78, pec * 0.62);
    ball(p["hips"] ?? null, 0, -0.35, 0.006, mix(0.172, 0.12, fit), mix(0.1, 0.085, fit), mix(0.14, 0.088, fit));
    ball(p["jaw"] ?? null, 0, -0.05, 0.012, mix(0.08, 0.062, fit), mix(0.058, 0.05, fit), mix(0.074, 0.064, fit));
    ball(p["neck"] ?? null, 0, 0.07, 0, mix(0.05, 0.042, fit), 0.06, mix(0.05, 0.042, fit));
    if (head.current) {
      // He keeps an eye on the weight and glances around.
      head.current.rotation.y = Math.sin(time * 0.55) * 0.28;
      head.current.rotation.x = -0.16 + Math.sin(time * 0.9) * 0.04;
    }
    const blink = Math.sin(time * 0.9) > 0.985 ? 0.15 : 1;
    p["eyeA"]?.scale.setY(0.011 * blink);
    p["eyeB"]?.scale.setY(0.011 * blink);

    const leg = mix(0.09, 0.066, fit);
    const thigh = mix(0.084, 0.066, fit);
    const shin = mix(0.052, 0.05, fit);
    for (const [name, side] of [["A", 1], ["B", -1]] as const) {
      limb(p[`thigh${name}`] ?? null, side * leg, -0.35, side * leg, -0.56, thigh);
      limb(p[`short${name}`] ?? null, side * leg, -0.35, side * leg, -0.47, thigh * 1.1);
      ball(p[`knee${name}`] ?? null, side * leg, -0.56, 0.004, thigh * 0.74);
      limb(p[`shin${name}`] ?? null, side * leg, -0.56, side * leg, -0.725, shin);
      ball(p[`calf${name}`] ?? null, side * leg, -0.61, -0.014, shin * mix(1, 1.22, fit), 0.06, shin * 1.15);
      limb(p[`sock${name}`] ?? null, side * leg, -0.7, side * leg, -0.732, shin * 0.8);
      ball(p[`foot${name}`] ?? null, side * leg, -0.742, 0.03, 0.046, 0.03, 0.085);
      ball(p[`sole${name}`] ?? null, side * leg, -0.762, 0.03, 0.048, 0.011, 0.088);
    }
    state.gl.domElement.dataset["fit"] = String(fit);
    state.gl.domElement.dataset["lifterHeight"] = String(heightPx);
  });

  const mesh = (name: string, shape: "sphere" | "tube" | "taper", material: THREE.Material) => (
    <mesh key={name} ref={part(name)} geometry={geometry[shape]} material={material} />
  );

  return (
    <group ref={man} scale={0.0001}>
      <group ref={body}>
        <mesh geometry={geometry.torso} material={materials.shirt} frustumCulled={false} />
        {mesh("pecA", "sphere", materials.shirt)}
        {mesh("pecB", "sphere", materials.shirt)}
        {mesh("hips", "sphere", materials.shorts)}
        {mesh("neck", "sphere", materials.skin)}
        <group ref={head} position={[0, 0.16, 0.004]}>
          <mesh geometry={geometry.sphere} material={materials.skin} scale={[0.079, 0.094, 0.088]} />
          {mesh("jaw", "sphere", materials.skin)}
          <mesh geometry={geometry.cap} material={materials.hair} position={[0, 0.012, -0.006]} rotation-x={-0.42} scale={[0.083, 0.098, 0.093]} />
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh geometry={geometry.sphere} material={materials.skin} position={[side * 0.08, -0.004, 0]} scale={[0.012, 0.024, 0.016]} />
              <mesh ref={part(side === 1 ? "eyeA" : "eyeB")} geometry={geometry.sphere} material={materials.dark} position={[side * 0.03, 0.006, 0.079]} scale={[0.011, 0.011, 0.006]} />
              <mesh geometry={geometry.sphere} material={materials.hair} position={[side * 0.031, 0.028, 0.08]} rotation-z={side * -0.14} scale={[0.02, 0.0045, 0.006]} />
            </group>
          ))}
          <mesh geometry={geometry.sphere} material={materials.skin} position={[0, -0.014, 0.088]} scale={[0.013, 0.022, 0.016]} />
          <mesh geometry={geometry.sphere} material={materials.dark} position={[0, -0.05, 0.08]} scale={[0.022, 0.004, 0.006]} />
        </group>
        {["A", "B"].flatMap((side) => [
          mesh(`delt${side}`, "sphere", materials.skin),
          mesh(`arm${side}1`, "taper", materials.skin),
          mesh(`arm${side}2`, "taper", materials.skin),
          mesh(`biceps${side}`, "sphere", materials.skin),
          mesh(`forearm${side}`, "sphere", materials.skin),
          mesh(`elbow${side}`, "sphere", materials.skin),
          mesh(`hand${side}`, "sphere", materials.skin),
          mesh(`thigh${side}`, "taper", materials.skin),
          mesh(`short${side}`, "tube", materials.shorts),
          mesh(`knee${side}`, "sphere", materials.skin),
          mesh(`shin${side}`, "taper", materials.skin),
          mesh(`calf${side}`, "sphere", materials.skin),
          mesh(`sock${side}`, "tube", materials.white),
          mesh(`foot${side}`, "sphere", materials.dark),
          mesh(`sole${side}`, "sphere", materials.white),
        ])}
      </group>
    </group>
  );
}
