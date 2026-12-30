"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

export default function TaglineAnimations() {
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const taglineElements = Array.from(
          main.querySelectorAll<HTMLElement>(".eyebrow-text"),
        ).filter((element) => !element.closest(".hero"));
        const splits = taglineElements.map(
          (element) => SplitText.create(element, { type: "chars", charsClass: "eyebrow-char" }),
        );
        const tweens = splits.map((split) => {
          gsap.set(split.chars, { display: "inline-block" });
          return gsap.from(split.chars, {
            yPercent: 70,
            autoAlpha: 0,
            stagger: 0.018,
            duration: 0.16,
            ease: "power2.out",
            scrollTrigger: {
              trigger: split.elements[0],
              start: "top 92%",
              toggleActions: "play none none reverse",
            },
          });
        });

        return () => {
          tweens.forEach((tween) => {
            tween.scrollTrigger?.kill();
            tween.kill();
          });
          splits.forEach((split) => split.revert());
        };
      });

      return () => media.revert();
    }, main);

    return () => context.revert();
  }, []);

  return null;
}
