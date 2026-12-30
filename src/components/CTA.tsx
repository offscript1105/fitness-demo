"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function CTA() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top 82%",
            end: "bottom 40%",
            scrub: 0.8,
          },
          defaults: { ease: "power2.out" },
        });

        timeline
          .from(".cta-content h2", { y: 42, autoAlpha: 0, duration: 0.85 })
          .from(".cta-content > p:not(.eyebrow)", { y: 22, autoAlpha: 0, duration: 0.7 }, 0.3)
          .from(".cta-content > .button", { y: 18, scale: 0.96, autoAlpha: 0, duration: 0.65 }, 0.55);

        return () => timeline.kill();
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section ref={sectionRef} className="cta-section">
      <div className="container cta-content">
        <p className="eyebrow"><span /><span className="eyebrow-text">Your next chapter</span></p>
        <h2>YOUR STRONGEST SELF<br />STARTS <em>TODAY.</em></h2>
        <p>Stop waiting for the perfect moment. Take the first step towards a stronger, healthier you.</p>
        <Link className="button button-primary" href="#contact">Get started today <ArrowUpRight size={18} /></Link>
      </div>
    </section>
  );
}
