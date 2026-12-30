"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const benefits = [
  "Expert-certified trainers",
  "Modern training equipment",
  "Personalized workout plans",
  "A community that pushes you forward",
];

export default function About() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const reveal = gsap.from(
          ".about-copy h2, .about-copy > .muted, .check-list li, .about-copy > .text-link",
          {
            y: 28,
            autoAlpha: 0,
            duration: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: section,
              start: "top 78%",
              end: "bottom 32%",
              scrub: 1,
            },
          },
        );

        return () => {
          reveal.scrollTrigger?.kill();
          reveal.kill();
        };
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section ref={sectionRef} className="section about-section container" id="about">
      <div className="about-visual">
    
      </div>
      <div className="about-copy">
        <p className="eyebrow"><span /><span className="eyebrow-text">Who we are</span></p>
        <h2>MORE THAN A GYM.<br /><em>A LIFESTYLE.</em></h2>
        <p className="muted">
          At FORGE FITNESS, we believe fitness is more than lifting weights.
          It is about building discipline, pushing boundaries, and becoming
          better every single day.
        </p>
        <ul className="check-list">
          {benefits.map((benefit) => (
            <li key={benefit}><Check size={17} /> {benefit}</li>
          ))}
        </ul>
        <a className="text-link" href="#programs">Explore what we do <ArrowUpRight size={17} /></a>
      </div>
    </section>
  );
}
