
import { useEffect, useRef } from "react";
import { images } from "./images";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const tagline = hero.querySelector<HTMLElement>(".eyebrow-text");
        const taglineSplit = tagline
          ? SplitText.create(tagline, { type: "chars", charsClass: "eyebrow-char" })
          : null;
        if (taglineSplit) gsap.set(taglineSplit.chars, { display: "inline-block" });

        const flight = hero.querySelector<HTMLElement>(".animated-dumbbell-flight");
        const aboutSection = document.querySelector<HTMLElement>(".about-section");
        const aboutVisual = aboutSection?.querySelector<HTMLElement>(".about-visual");

        const getLayoutRect = (element: HTMLElement) => {
          let left = 0;
          let top = 0;
          let current: HTMLElement | null = element;

          while (current) {
            left += current.offsetLeft;
            top += current.offsetTop;
            current = current.offsetParent as HTMLElement | null;
          }

          return { left, top, width: element.offsetWidth, height: element.offsetHeight };
        };

        const flightTween = flight && aboutSection && aboutVisual
          ? gsap.to(flight, {
            x: () => {
              const source = getLayoutRect(flight);
              const target = getLayoutRect(aboutVisual);
              return target.left + target.width / 2 - source.left - source.width / 2;
            },
            y: () => {
              const source = getLayoutRect(flight);
              const target = getLayoutRect(aboutVisual);
              return target.top + target.height / 2 - source.top - source.height / 2;
            },
            scale: () => {
              const source = getLayoutRect(flight);
              const target = getLayoutRect(aboutVisual);
              return Math.min(
                (target.width * 1.4) / source.width,
                (target.height * 0.94) / source.height,
              );
            },
            rotation: 360,
            ease: "none",
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              endTrigger: aboutSection,
              end: "top top",
              scrub: 1,
              invalidateOnRefresh: true,
            },
          })
          : null;

        const timeline = gsap.timeline({
          delay: 3.1,
          paused: true,
          defaults: { ease: "power2.out" },
        });
        const rack = hero.querySelector<HTMLImageElement>(".equipment-rack");
        const revealGuide = () => {
          hero.dataset["rackReady"] = "true";
          window.dispatchEvent(new Event("forge:rack-ready"));
        };
        const startReveal = () => {
          if (rack && rack.naturalWidth > 0) timeline.play();
        };

        timeline
          .from(".equipment-rack", {
            x: 70,
            scale: 0.95,
            autoAlpha: 0,
            duration: 1.6,
            onComplete: revealGuide,
          })
          .from(".animated-dumbbell", {
            y: 80,
            rotate: -24,
            scale: 0.8,
            autoAlpha: 0,
            duration: 1.25,
          }, 1.8)
          .from(".hero-copy", { y: 18, autoAlpha: 0, duration: 0.85 }, 0.6)
          .from(".hero-actions > *", {
            y: 14,
            autoAlpha: 0,
            stagger: 0.13,
            duration: 0.75,
          }, 0.8)
          .from(".hero-bottom", { y: 10, autoAlpha: 0, duration: 0.65 }, 1.05);

        if (taglineSplit) {
          timeline.from(taglineSplit.chars, {
            yPercent: 70,
            autoAlpha: 0,
            stagger: 0.018,
            duration: 0.16,
            ease: "power2.out",
          }, 0.35);
        }

        // Do not start the sequence until the background image is decoded.
        let active = true;
        const decodeRack = () => {
          void rack?.decode().catch(() => {}).then(() => {
            if (active) startReveal();
          });
        };
        if (rack?.complete) decodeRack();
        else rack?.addEventListener("load", decodeRack, { once: true });

        return () => {
          active = false;
          rack?.removeEventListener("load", decodeRack);
          delete hero.dataset["rackReady"];
          timeline.kill();
          taglineSplit?.revert();
          flightTween?.scrollTrigger?.kill();
          flightTween?.kill();
        };
      });

      return () => media.revert();
    }, hero);

    return () => context.revert();
  }, []);

  return (
    <section ref={heroRef} className="hero" id="home">

      {/* Stationary gym equipment */}
      <div className="hero-equipment">
        <img src={images.dumbbellRack} alt="Forge Fitness dumbbell rack" width={1376} height={768} fetchPriority="high" decoding="async" className="equipment-rack" />

        <div className="animated-dumbbell-flight">
          <img src={images.animatedDumbbell} alt="Dumbbell" width={1376} height={768} fetchPriority="high" decoding="async" className="animated-dumbbell" />
        </div>
      </div>

      <div className="hero-shade" />

      <div className="hero-content container">
        <p className="eyebrow">
          <span /><span className="eyebrow-text">The next level of fitness</span>
        </p>

        <h1>
          BUILD YOUR<br />
          LIMITS. <em>BREAK</em><br />
          YOUR BOUNDARIES.
        </h1>

        <p className="hero-copy">
          Transform your body, strengthen your mind, and become the strongest
          version of yourself. Your journey starts here.
        </p>

        <div className="hero-actions">
          <a href="#programs" className="button button-primary">
            Explore programs <ArrowUpRight size={18} />
          </a>

          <a href="#about" className="text-link">
            Discover Forge
          </a>
        </div>

        <div className="hero-bottom">
          <span className="scroll-hint">
            <ArrowDown size={15} /> Scroll to explore
          </span>
        </div>
      </div>
    </section>
  );
}
