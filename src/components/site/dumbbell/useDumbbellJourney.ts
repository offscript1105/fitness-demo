import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { HOME_STAGES, journeyState, measureJourney } from "./journey";

gsap.registerPlugin(ScrollTrigger);

/** Ties the dumbbell's journey to scroll with one scrubbed GSAP timeline for the whole page. */
export function useDumbbellJourney() {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const measure = () => measureJourney(HOME_STAGES);
      measure();
      const timeline = gsap.timeline({
        scrollTrigger: { start: 0, end: "max", scrub: 1, invalidateOnRefresh: true, onRefresh: measure },
      });
      timeline.fromTo(journeyState, { raw: 0 }, { raw: 1, ease: "none" });
      // Fonts and the trophy slot can finish sizing after the first measurement.
      let height = document.documentElement.scrollHeight;
      let refreshFrame = 0;
      const resize = new ResizeObserver(() => {
        const next = document.documentElement.scrollHeight;
        if (next === height) return;
        height = next;
        cancelAnimationFrame(refreshFrame);
        refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
      });
      resize.observe(document.body);
      const main = document.querySelector("main");
      if (main) resize.observe(main);

      return () => {
        resize.disconnect();
        cancelAnimationFrame(refreshFrame);
        timeline.scrollTrigger?.kill();
        timeline.kill();
        journeyState.stages = [];
        journeyState.stops = [];
        journeyState.raw = 0;
      };
    });
    return () => media.revert();
  }, []);
}
