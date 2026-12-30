"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const trainers = [
  { name: "Alex Morgan", role: "Strength & conditioning", image: "/images/trainer-alex.jpg" },
  { name: "Sarah Williams", role: "Yoga & mobility", image: "/images/trainer-sarah.jpg" },
  { name: "Daniel Carter", role: "Personal fitness", image: "/images/trainer-daniel.jpg" },
];

export default function Trainers() {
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
            start: "top 78%",
            end: "bottom 40%",
            scrub: 0.75,
          },
          defaults: { ease: "power2.out" },
        });

        timeline
          .from(".section-heading h2, .section-heading .heading-note", { y: 32, autoAlpha: 0, duration: 0.75 })
          .from(".trainer-card", {
            y: 58,
            scale: 0.95,
            rotationY: -7,
            autoAlpha: 0,
            stagger: 0.18,
            duration: 0.85,
            transformOrigin: "center center",
          }, "-=0.1");

        return () => timeline.kill();
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section ref={sectionRef} className="section container" id="trainers">
      <div className="section-heading">
        <div><p className="eyebrow"><span /><span className="eyebrow-text">Meet your coaches</span></p><h2>TRAIN WITH <em>THE BEST.</em></h2></div>
        <p className="muted heading-note">Good coaching makes the work<br />count. Meet the people behind it.</p>
      </div>
      <div className="trainer-grid">
        {trainers.map((trainer) => (
          <article className="trainer-card" key={trainer.name}>
            <div className="trainer-image">
              <Image src={trainer.image} alt={trainer.name} fill sizes="(max-width: 700px) 100vw, 33vw" />
              <a href="#contact" aria-label={`Contact ${trainer.name}`}><Camera size={18} /></a>
            </div>
            <h3>{trainer.name}</h3><p>{trainer.role}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
