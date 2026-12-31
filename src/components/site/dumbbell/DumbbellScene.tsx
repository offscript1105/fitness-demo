import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Billboard, Environment, Lightformer, Sparkles, useTexture } from "@react-three/drei";
import * as THREE from "three";

import { currentPose, journeyState } from "./journey";
import { images } from "../images";

const GOLD = new THREE.Color("#f2c14e");
const CHROME = new THREE.Color("#d9d9d9");
const TAU = Math.PI * 2;
const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
const backOut = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

function radialTexture(inner: string, outer: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(1, outer);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

function badgeTexture(label: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    context.beginPath();
    context.arc(64, 64, 58, 0, TAU);
    context.fillStyle = "#f2c14e";
    context.fill();
    context.lineWidth = 6;
    context.strokeStyle = "#fff3c4";
    context.stroke();
    context.fillStyle = "#0a0a0a";
    context.font = "800 62px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, 64, 68);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const BADGES = ["%", "%", "%", "%", "%"];

function Rig({ mobile, onReady }: { mobile: boolean; onReady: () => void }) {
  const root = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const dumbbell = useRef<THREE.Group>(null);
  const trophy = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const halo = useRef<THREE.Sprite>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const badges = useRef<(THREE.Group | null)[]>([]);
  const sparkles = useRef<THREE.Group>(null);

  const image = useTexture(images.animatedDumbbell);
  const imageMaterial = useMemo(() => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { image: { value: image }, goldMix: { value: 0 }, fade: { value: 1 } },
    vertexShader: `varying vec2 imageUv;
      void main() { imageUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D image; uniform float goldMix; uniform float fade; varying vec2 imageUv;
      void main() {
        vec4 pixel = texture2D(image, imageUv);
        if (pixel.a < 0.01) discard;
        float detail = dot(pixel.rgb, vec3(0.299, 0.587, 0.114));
        vec3 gold = vec3(1.0, 0.72, 0.22) * (0.3 + detail * 1.2);
        gl_FragColor = vec4(mix(pixel.rgb, gold, goldMix), pixel.a * fade);
        #include <colorspace_fragment>
      }`,
  }), [image]);
  useEffect(() => () => imageMaterial.dispose(), [imageMaterial]);

  const live = useRef({ ready: false, idle: 0, mouseX: 0, mouseY: 0, pointerX: 0, pointerY: 0, dim: 1, glow: 0 });

  const materials = useMemo(
    () => ({
      matte: new THREE.MeshStandardMaterial({ color: "#0d0d0d", roughness: 0.82, metalness: 0.45, emissive: GOLD, emissiveIntensity: 0 }),
      rim: new THREE.MeshStandardMaterial({ color: CHROME, roughness: 0.14, metalness: 1, emissive: GOLD, emissiveIntensity: 0 }),
      gold: new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.22, metalness: 1, emissive: GOLD, emissiveIntensity: 0.12 }),
      halo: new THREE.SpriteMaterial({ map: radialTexture("rgba(255,214,110,0.9)", "rgba(255,214,110,0)"), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }),
      shadow: new THREE.MeshBasicMaterial({ map: radialTexture("rgba(0,0,0,0.75)", "rgba(0,0,0,0)"), transparent: true, opacity: 0.5, depthWrite: false }),
      badge: new THREE.MeshBasicMaterial({ map: badgeTexture("%"), transparent: true, opacity: 0, depthWrite: false }),
    }),
    [],
  );
  const cup = useMemo(() => {
    const profile: [number, number][] = [
      [0, 0], [0.1, 0], [0.26, 0.1], [0.34, 0.28], [0.37, 0.5], [0.39, 0.52],
      [0.35, 0.52], [0.32, 0.3], [0.25, 0.14], [0.09, 0.04], [0, 0.04],
    ];
    return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), mobile ? 32 : 64);
  }, [mobile]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      live.current.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      live.current.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, rawDelta) => {
    const group = root.current;
    const turner = turn.current;
    if (!group || !turner) return;
    const delta = Math.min(rawDelta, 0.05);
    const time = state.clock.elapsedTime;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const { pose, target } = currentPose({
      vw,
      vh,
      mobile: vw <= 760,
      rect: (selector) => document.querySelector(selector)?.getBoundingClientRect() ?? null,
    });
    const now = live.current;
    const world = state.viewport.height / vh; // world units per pixel at z = 0
    const calm = Math.min(1, pose.spin + 0.35);
    const bob = Math.sin(time * (1.1 + calm)) * pose.float;

    // Position and size: damped, so resizes and fast flicks never snap.
    const targetX = (pose.x - vw / 2) * world;
    const targetY = -(pose.y + bob - vh / 2) * world;
    const targetScale = Math.max(0.0001, pose.size * world);
    if (!now.ready) {
      group.position.set(targetX, targetY, 0);
      group.scale.setScalar(targetScale);
      now.ready = true;
      onReady();
    }
    group.position.x = THREE.MathUtils.damp(group.position.x, targetX, 9, delta);
    group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 9, delta);
    group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, targetScale, 7, delta));

    // Cursor tilt, lerped.
    now.mouseX = THREE.MathUtils.damp(now.mouseX, now.pointerX, 4, delta);
    now.mouseY = THREE.MathUtils.damp(now.mouseY, now.pointerY, 4, delta);
    now.idle += delta * pose.spin;

    let roll = pose.rotZ;
    if (target && pose.point > 0.001) {
      const angle = Math.atan2(-(target.y - pose.y), target.x - pose.x);
      // The bar is symmetric, so take the nearest equivalent angle.
      const nearest = angle + Math.round((pose.rotZ - angle) / Math.PI) * Math.PI;
      roll = THREE.MathUtils.lerp(pose.rotZ, nearest, pose.point);
    }
    const morph = pose.morph;
    journeyState.morph = morph;
    turner.rotation.x = THREE.MathUtils.damp(turner.rotation.x, pose.rotX + now.mouseY * 0.35 * pose.mouse, 6, delta);
    turner.rotation.z = THREE.MathUtils.damp(turner.rotation.z, roll - now.mouseX * 0.12 * pose.mouse, 6, delta);
    // Keep the uploaded photograph facing visitors; flips happen in its own plane.
    const trophyTurn = smooth(0.6, 1, morph);
    turner.rotation.y = THREE.MathUtils.lerp(
      Math.sin(now.idle * 1.3) * 0.22 + now.mouseX * 0.22 * pose.mouse,
      now.idle + journeyState.spin, trophyTurn);

    // The same photograph warms to gold, spirals inward and dissolves into the cup.
    const burst = Math.sin(Math.PI * THREE.MathUtils.clamp((morph - 0.12) / 0.76, 0, 1));
    const glow = Math.max(pose.glow, burst);
    now.glow = THREE.MathUtils.damp(now.glow, glow, 6, delta);
    const launch = Math.min(1, Math.max(0, journeyState.intro));
    const fade = 1 - smooth(0.32, 0.8, morph);
    imageMaterial.uniforms["goldMix"]!.value = now.glow;
    imageMaterial.uniforms["fade"]!.value = fade;
    if (dumbbell.current) {
      dumbbell.current.visible = fade > 0.001;
      dumbbell.current.scale.setScalar(1 - smooth(0.3, 0.85, morph) * 0.65);
      dumbbell.current.rotation.z = pose.flips * TAU + journeyState.spin + smooth(0.1, 0.75, morph) * TAU;
    }
    if (trophy.current) {
      const grow = smooth(0.52, 0.95, morph);
      trophy.current.visible = grow > 0.001;
      trophy.current.scale.setScalar(Math.max(0.0001, backOut(grow)));
    }
    materials.rim.color.lerpColors(CHROME, GOLD, now.glow);
    materials.rim.emissiveIntensity = now.glow * 0.85;
    materials.matte.emissiveIntensity = now.glow * 0.22;
    materials.gold.emissiveIntensity = 0.12 + now.glow * 0.35 + Math.sin(time * 2.2) * 0.05;
    if (light.current) light.current.intensity = now.glow * 14;
    if (halo.current) {
      materials.halo.opacity = now.glow * 0.5;
      halo.current.scale.setScalar(1.1 + now.glow * 0.9);
    }
    if (sparkles.current) sparkles.current.visible = now.glow > 0.05;
    if (shadow.current) materials.shadow.opacity = 0.5 * (1 - now.glow * 0.6);

    // Offer badges orbit the dumbbell.
    materials.badge.opacity = pose.badges;
    badges.current.forEach((badge, index) => {
      if (!badge) return;
      const angle = time * 0.45 + (index / BADGES.length) * TAU;
      badge.visible = pose.badges > 0.01;
      badge.position.set(Math.cos(angle) * 0.72, Math.sin(time * 0.9 + index * 1.7) * 0.2 + Math.sin(angle) * 0.12, Math.sin(angle) * 0.35);
      badge.scale.setScalar(0.11 * pose.badges * (1 + Math.sin(angle) * 0.25));
    });

    now.dim = THREE.MathUtils.damp(now.dim, pose.dim, 5, delta);
    state.gl.domElement.style.opacity = String(now.dim);
    // Observable frame state for checking the persistent guide, without React updates.
    state.gl.domElement.dataset["launch"] = String(launch);
    state.gl.domElement.dataset["guideImage"] = "uploaded-dumbbell";
    state.gl.domElement.dataset["goldMix"] = String(now.glow);
    state.gl.domElement.dataset["imageFade"] = String(fade);
    state.gl.domElement.dataset["guideX"] = String(group.position.x / world + vw / 2);
    state.gl.domElement.dataset["guideY"] = String(vh / 2 - group.position.y / world);
    state.gl.domElement.dataset["morph"] = String(morph);
    state.gl.domElement.dataset["scrollProgress"] = String(journeyState.raw);
    state.gl.domElement.dataset["guideSize"] = String(group.scale.x / world);
    state.gl.domElement.dataset["targetSize"] = String(pose.size);
  });

  const segments = mobile ? 28 : 56;

  return (
    <group ref={root} scale={0.0001}>
      <sprite ref={halo} material={materials.halo} />
      <pointLight ref={light} color={GOLD} intensity={0} distance={6} decay={2} position={[0, 0, 0.6]} />
      <mesh ref={shadow} material={materials.shadow} position={[0, -0.58, -0.2]} scale={[1.15, 0.2, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>

      <group ref={turn} rotation-order="ZXY">
        <group ref={dumbbell}>
          <mesh material={imageMaterial} renderOrder={2} position={[-0.015, 0.04, 0]}>
            {/* Transparent padding is retained; the visible weight is about one unit wide. */}
            <planeGeometry args={[1.68, 1.68 * 768 / 1376]} />
          </mesh>
        </group>

        <group ref={trophy} visible={false} position-y={-0.06}>
          <mesh material={materials.gold} geometry={cup} />
          {[-1, 1].map((direction) => (
            <mesh key={direction} material={materials.gold} position={[direction * 0.36, 0.3, 0]} rotation-z={direction === 1 ? -Math.PI / 2 : Math.PI / 2}>
              <torusGeometry args={[0.13, 0.024, 12, 32, Math.PI]} />
            </mesh>
          ))}
          <mesh material={materials.gold} position-y={-0.12}>
            <cylinderGeometry args={[0.045, 0.075, 0.24, 32]} />
          </mesh>
          <mesh material={materials.gold} position-y={-0.01}>
            <sphereGeometry args={[0.07, 24, 16]} />
          </mesh>
          <mesh material={materials.rim} position-y={-0.26}>
            <cylinderGeometry args={[0.2, 0.2, 0.05, segments]} />
          </mesh>
          <mesh material={materials.matte} position-y={-0.34}>
            <cylinderGeometry args={[0.25, 0.27, 0.12, segments]} />
          </mesh>
        </group>
      </group>

      {BADGES.slice(0, mobile ? 3 : BADGES.length).map((label, index) => (
        <Billboard key={index} ref={(node) => { badges.current[index] = node; }} visible={false}>
          <mesh material={materials.badge}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        </Billboard>
      ))}

      {!mobile && (
        <group ref={sparkles} visible={false}>
          <Sparkles count={36} scale={[1.5, 1.2, 0.8]} size={2.4} speed={0.5} color="#ffd76a" />
        </group>
      )}
    </group>
  );
}

export default function DumbbellScene({ onReady }: { onReady: () => void }) {
  const mobile = useMemo(() => window.innerWidth <= 760, []);
  return (
    <Canvas
      dpr={mobile ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0, 10], fov: 35 }}
      gl={{ alpha: true, antialias: !mobile, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={2.4} />
      <directionalLight position={[-4, 2, -3]} intensity={1.3} color="#ffe2a0" />
      <Environment resolution={mobile ? 64 : 256} frames={1}>
        <Lightformer form="rect" intensity={4} position={[0, 5, -2]} scale={[10, 3, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={2} position={[-5, 1, 1]} scale={[3, 6, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={2.5} color="#ffe2a0" position={[5, 0, 2]} scale={[3, 6, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={3} position={[0, 0, 6]} scale={3} />
      </Environment>
      <Rig mobile={mobile} onReady={onReady} />
    </Canvas>
  );
}
