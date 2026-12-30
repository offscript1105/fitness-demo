import { Suspense, lazy, useEffect, useState } from "react";
import { ClientOnly, useRouter } from "@tanstack/react-router";
import gsap from "gsap";

import { journeyState } from "./journey";

// three.js is browser-only: load it lazily, behind <ClientOnly>.
const DumbbellScene = lazy(() => import("./DumbbellScene"));

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function Layer() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(!query.matches && hasWebGL());
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled || !ready) return;
    // Enter once the logo intro has cleared (or straight away when the page loads scrolled).
    const intro = gsap.to(journeyState, {
      intro: 1,
      duration: window.scrollY > 50 ? 0.35 : 2.4,
      delay: window.scrollY > 50 ? 0.2 : 3.2,
      ease: "none",
    });
    // The canvas lives above the router outlet, so it survives page changes: just spin.
    const unsubscribe = router.subscribe("onResolved", (event) => {
      if (!event.pathChanged) return;
      gsap.to(journeyState, { spin: `+=${Math.PI * 2}`, duration: 0.9, ease: "power3.inOut", overwrite: "auto" });
    });
    return () => {
      intro.kill();
      unsubscribe();
      journeyState.intro = 0;
      document.documentElement.classList.remove("has-dumbbell-3d");
    };
  }, [enabled, ready, router]);

  if (!enabled) return null;
  return (
    <div className="dumbbell-layer" aria-hidden="true">
      <Suspense fallback={null}>
        <DumbbellScene onReady={() => {
          document.documentElement.classList.add("has-dumbbell-3d");
          setReady(true);
        }} />
      </Suspense>
    </div>
  );
}

export function DumbbellLayer() {
  return (
    <ClientOnly fallback={null}>
      <Layer />
    </ClientOnly>
  );
}
