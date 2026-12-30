"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const programs = [
  {
    number: "01",
    title: "Strength training",
    description: "Build muscle, develop strength, and improve your performance.",
    image: "/images/program-strength.jpg",
    tag: "Build power",
  },
  {
    number: "02",
    title: "HIIT training",
    description: "Push your limits with focused, high-intensity workouts.",
    image: "/images/program-hiit.jpg",
    tag: "Find your pace",
  },
  {
    number: "03",
    title: "Yoga & mobility",
    description: "Improve flexibility, balance, recovery, and mental wellness.",
    image: "/images/program-yoga.jpg",
    tag: "Move freely",
  },
  {
    number: "04",
    title: "Personal training",
    description: "Get one-to-one guidance built around your personal goals.",
    image: "/images/program-personal-training.jpg",
    tag: "Your own coach",
  },
];

export default function Programs() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const cards = gsap.utils.toArray<HTMLElement>(".program-card");
        const firstPair = cards.slice(0, 2);
        const secondPair = cards.slice(2, 4);

        const heading = gsap.from(".section-heading h2, .section-heading .heading-note", {
          y: 45,
          autoAlpha: 0,
          duration: 0.7,
          ease: "power2.out",
          scrollTrigger: {
            trigger: section,
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        });

        const revealPair = (pair: HTMLElement[]) => gsap.fromTo(
          pair,
          {
            y: 120,
            x: 24,
            scale: 0.78,
            rotation: -4,
            rotationX: -12,
            autoAlpha: 0,
            transformOrigin: "center center",
          },
          {
            y: 0,
            x: 0,
            scale: 1,
            rotation: 0,
            rotationX: 0,
            autoAlpha: 1,
            duration: 1.2,
            ease: "back.out(1.35)",
            scrollTrigger: {
              trigger: pair[0],
              start: "top 82%",
              toggleActions: "play none none reverse",
            },
          },
        );

        const firstPairReveal = revealPair(firstPair);
        const secondPairReveal = revealPair(secondPair);

        return () => {
          heading.scrollTrigger?.kill();
          heading.kill();
          firstPairReveal.scrollTrigger?.kill();
          firstPairReveal.kill();
          secondPairReveal.scrollTrigger?.kill();
          secondPairReveal.kill();
        };
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section ref={sectionRef} className="section programs-section" id="programs">
      <div className="container">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span /><span className="eyebrow-text">What we offer</span></p>
            <h2>FIND YOUR <em>STRENGTH.</em></h2>
          </div>
          <p className="muted heading-note">Different goals. Different paths.<br />One place to make progress.</p>
        </div>
        <div className="program-grid">
          {programs.map((program) => (
            <article className="program-card" key={program.number}>
              <div className="program-image">
                <Image src={program.image} alt={program.title} fill sizes="(max-width: 700px) 100vw, 50vw" />
                <span className="program-number">{program.number}</span>
                <span className="program-tag">{program.tag}</span>
              </div>
              <div className="program-info">
                <div><h3>{program.title}</h3><p>{program.description}</p></div>
                <a href="#contact" aria-label={`Enquire about ${program.title}`}><ArrowUpRight /></a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
