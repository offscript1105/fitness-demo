import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const CARDS = ".program-card, .trainer-card, .plan-card, .feature-card";
const HIDDEN_LINE = "inset(0% 0% 100% 0%)";
const SHOWN_LINE = "inset(-20% -6% -20% -6%)";

/** Page-wide motion polish: heading reveals, card tilt, image parallax, magnetic buttons. */
export function useSiteEffects() {
  useEffect(() => {
    const context = gsap.context(() => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        // Headings: each line slides up from behind a clip-path mask.
        const headings = gsap.utils.toArray<HTMLElement>("main h1, main h2");
        const splits = headings.map((heading) => {
          const inHero = Boolean(heading.closest(".hero"));
          return SplitText.create(heading, {
            type: "lines",
            linesClass: "reveal-line",
            autoSplit: true,
            onSplit: (self) =>
              gsap.fromTo(
                self.lines,
                { yPercent: 100, clipPath: HIDDEN_LINE },
                {
                  yPercent: 0,
                  clipPath: SHOWN_LINE,
                  duration: 1,
                  stagger: 0.12,
                  ease: "power4.out",
                  ...(inHero
                    ? { delay: window.scrollY > 50 ? 0 : 3.4 }
                    : { scrollTrigger: { trigger: heading, start: "top 88%", toggleActions: "play none none reverse" } }),
                },
              ),
          });
        });

        // Images drift inside their frames as the card passes through the viewport.
        gsap.utils.toArray<HTMLElement>(".program-image img, .trainer-image img").forEach((image) => {
          gsap.fromTo(
            image,
            { objectPosition: "50% 15%" },
            {
              objectPosition: "50% 85%",
              ease: "none",
              scrollTrigger: { trigger: image.parentElement, start: "top bottom", end: "bottom top", scrub: true },
            },
          );
        });

        // Background layers move at their own speeds.
        gsap.to(".hero-equipment", {
          yPercent: 16,
          ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
        });
        gsap.to(".hero-content", {
          yPercent: -6,
          ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
        });
        gsap.utils.toArray<HTMLElement>("main section:not(.hero) .eyebrow > span:first-child").forEach((line) => {
          gsap.fromTo(
            line,
            { scaleX: 0, transformOrigin: "left center" },
            { scaleX: 1, ease: "none", scrollTrigger: { trigger: line, start: "top 96%", end: "top 62%", scrub: true } },
          );
        });
        gsap.utils.toArray<HTMLElement>(".feature-index, .program-number, .program-tag, .popular-label").forEach((mark) => {
          gsap.fromTo(
            mark,
            { y: 14 },
            { y: -14, ease: "none", scrollTrigger: { trigger: mark, start: "top bottom", end: "bottom top", scrub: true } },
          );
        });

        document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => undefined);
        return () => splits.forEach((split) => split.revert());
      });

      media.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
        const cleanups: (() => void)[] = [];

        // Cards tilt towards the cursor in 3D.
        gsap.utils.toArray<HTMLElement>(CARDS).forEach((card) => {
          gsap.set(card, { transformPerspective: 900 });
          const tiltX = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3.out" });
          const tiltY = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3.out" });
          const move = (event: PointerEvent) => {
            const box = card.getBoundingClientRect();
            tiltY(((event.clientX - box.left) / box.width - 0.5) * 9);
            tiltX(-((event.clientY - box.top) / box.height - 0.5) * 9);
          };
          const leave = () => {
            tiltX(0);
            tiltY(0);
          };
          card.addEventListener("pointermove", move);
          card.addEventListener("pointerleave", leave);
          cleanups.push(() => {
            card.removeEventListener("pointermove", move);
            card.removeEventListener("pointerleave", leave);
          });
        });

        // Buttons pull gently towards the cursor.
        gsap.utils.toArray<HTMLElement>(".button, .nav-cta").forEach((button) => {
          const pullX = gsap.quickTo(button, "x", { duration: 0.45, ease: "power3.out" });
          const pullY = gsap.quickTo(button, "y", { duration: 0.45, ease: "power3.out" });
          const move = (event: PointerEvent) => {
            const box = button.getBoundingClientRect();
            pullX((event.clientX - (box.left + box.width / 2)) * 0.28);
            pullY((event.clientY - (box.top + box.height / 2)) * 0.38);
          };
          const leave = () => {
            pullX(0);
            pullY(0);
          };
          button.addEventListener("pointermove", move);
          button.addEventListener("pointerleave", leave);
          cleanups.push(() => {
            button.removeEventListener("pointermove", move);
            button.removeEventListener("pointerleave", leave);
          });
        });

        return () => cleanups.forEach((cleanup) => cleanup());
      });

      return () => media.revert();
    });
    return () => context.revert();
  }, []);
}
