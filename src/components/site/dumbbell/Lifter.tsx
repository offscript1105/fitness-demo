import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { journeyState, lifterFitness } from "./journey";

const mix = THREE.MathUtils.lerp;
const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
const BONE = 0.2;
/** Man height below his raised hand, in his own units. */
const HEIGHT = 1.06;

type Part = THREE.Mesh | null;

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
  const parts = useRef<Record<string, Part>>({});
  const live = useRef({ fit: 0, scale: 0, drop: 0 });
  const part = (name: string) => (node: Part) => {
    parts.current[name] = node;
  };

  const materials = useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: "#c9906c", roughness: 0.62, metalness: 0.05 }),
      shirt: new THREE.MeshStandardMaterial({ color: "#ecebe6", roughness: 0.8, metalness: 0 }),
      shorts: new THREE.MeshStandardMaterial({ color: "#c5ff41", roughness: 0.55, metalness: 0.1 }),
      dark: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.6, metalness: 0.3 }),
      gold: new THREE.MeshStandardMaterial({ color: "#f2c14e", roughness: 0.3, metalness: 1 }),
    }),
    [],
  );
  const geometry = useMemo(() => {
    const detail = mobile ? 14 : 24;
    return {
      sphere: new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7)),
      tube: new THREE.CylinderGeometry(1, 1, 1, detail),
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
    const upper = mix(0.052, 0.05, fit);
    const biceps = mix(0.055, 0.072, fit);
    limb(p["armA1"] ?? null, shoulder, 0, ex, ey, upper);
    limb(p["armA2"] ?? null, ex, ey, hx, hy, 0.038);
    ball(p["bicepsA"] ?? null, (shoulder + ex) / 2, ey / 2, 0.012, biceps * 0.9, biceps * 1.25, biceps * 0.9);
    ball(p["elbowA"] ?? null, ex, ey, 0, 0.042);
    ball(p["handA"] ?? null, hx, hy, 0, 0.045);

    // Free arm: hangs at his side while heavy, curls into a flex once he is fit.
    const flex = smooth(0.72, 1, fit);
    const pump = flex * Math.sin(time * 2.3) * 0.012;
    const fx = mix(-shoulder - 0.05, -shoulder - 0.19, flex);
    const fy = mix(-0.19, 0.02, flex);
    const gx = mix(-shoulder - 0.035, -shoulder - 0.12, flex);
    const gy = mix(-0.37, 0.2 + pump, flex);
    limb(p["armB1"] ?? null, -shoulder, 0, fx, fy, upper);
    limb(p["armB2"] ?? null, fx, fy, gx, gy, 0.038);
    ball(p["bicepsB"] ?? null, (-shoulder + fx) / 2, fy / 2 + flex * 0.02, 0.012, biceps * 0.9, biceps * (1.25 + flex * 0.2), biceps * 0.9);
    ball(p["elbowB"] ?? null, fx, fy, 0, 0.042);
    ball(p["handB"] ?? null, gx, gy, 0, 0.045);

    const delt = mix(0.058, 0.08, fit);
    ball(p["deltA"] ?? null, shoulder, 0, 0, delt);
    ball(p["deltB"] ?? null, -shoulder, 0, 0, delt);
    ball(p["chest"] ?? null, 0, -0.08, 0, mix(0.155, 0.17, fit), mix(0.13, 0.135, fit), mix(0.125, 0.1, fit));
    const pec = mix(0.05, 0.072, fit);
    ball(p["pecA"] ?? null, 0.068, -0.06, mix(0.075, 0.06, fit), pec, pec * 0.8, pec * 0.7);
    ball(p["pecB"] ?? null, -0.068, -0.06, mix(0.075, 0.06, fit), pec, pec * 0.8, pec * 0.7);
    ball(p["belly"] ?? null, 0, mix(-0.23, -0.21, fit), mix(0.035, 0, fit), mix(0.2, 0.108, fit) * breath, mix(0.165, 0.135, fit), mix(0.2, 0.082, fit) * breath);
    ball(p["hips"] ?? null, 0, -0.34, 0, mix(0.17, 0.118, fit), mix(0.105, 0.09, fit), mix(0.155, 0.09, fit));
    ball(p["head"] ?? null, 0, 0.155, 0, 0.085 * mix(1.14, 1, fit), 0.092, 0.088);
    ball(p["chin"] ?? null, 0, 0.085, 0.02, mix(0.07, 0.03, fit), mix(0.045, 0.02, fit), mix(0.06, 0.03, fit));

    const leg = mix(0.088, 0.068, fit);
    const thigh = mix(0.08, 0.064, fit);
    const shin = mix(0.05, 0.046, fit);
    for (const [name, side] of [["A", 1], ["B", -1]] as const) {
      limb(p[`thigh${name}`] ?? null, side * leg, -0.36, side * leg, -0.5, thigh);
      limb(p[`shin${name}`] ?? null, side * leg, -0.49, side * leg, -0.63, shin);
      ball(p[`calf${name}`] ?? null, side * leg, -0.54, -0.012, shin * mix(1.05, 1.3, fit), 0.05, shin * 1.2);
      ball(p[`foot${name}`] ?? null, side * leg, -0.645, 0.03, 0.05, 0.028, 0.085);
    }
    state.gl.domElement.dataset["fit"] = String(fit);
    state.gl.domElement.dataset["lifterHeight"] = String(heightPx);
  });

  const mesh = (name: string, shape: "sphere" | "tube", material: THREE.Material) => (
    <mesh key={name} ref={part(name)} geometry={geometry[shape]} material={material} />
  );

  return (
    <group ref={man} scale={0.0001}>
      <group ref={body}>
        {mesh("chest", "sphere", materials.shirt)}
        {mesh("pecA", "sphere", materials.shirt)}
        {mesh("pecB", "sphere", materials.shirt)}
        {mesh("belly", "sphere", materials.shirt)}
        {mesh("hips", "sphere", materials.shorts)}
        {mesh("head", "sphere", materials.skin)}
        {mesh("chin", "sphere", materials.skin)}
        <mesh geometry={geometry.tube} material={materials.skin} position={[0, 0.06, 0]} scale={[0.036, 0.08, 0.036]} />
        <mesh material={materials.gold} position={[0, 0.185, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.083, 0.012, 8, mobile ? 20 : 32]} />
        </mesh>
        {["A", "B"].flatMap((side) => [
          mesh(`delt${side}`, "sphere", materials.skin),
          mesh(`arm${side}1`, "tube", materials.skin),
          mesh(`arm${side}2`, "tube", materials.skin),
          mesh(`biceps${side}`, "sphere", materials.skin),
          mesh(`elbow${side}`, "sphere", materials.skin),
          mesh(`hand${side}`, "sphere", materials.skin),
          mesh(`thigh${side}`, "tube", materials.shorts),
          mesh(`shin${side}`, "tube", materials.skin),
          mesh(`calf${side}`, "sphere", materials.skin),
          mesh(`foot${side}`, "sphere", materials.dark),
        ])}
      </group>
    </group>
  );
}
