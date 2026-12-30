"use client";

import { useEffect, useRef } from "react";
import { Dumbbell, HeartPulse, Target, Users } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const features = [
  { icon: Dumbbell, title: "Expert guidance", text: "Learn from coaches who care about your progress and form." },
  { icon: HeartPulse, title: "Train your way", text: "Find a routine that fits your goals, ability, and lifestyle." },
  { icon: Target, title: "Purposeful plans", text: "Stay focused with clear goals and a plan to move forward." },
  { icon: Users, title: "Real community", text: "Surround yourself with people who motivate you to keep going." },
];

export default function WhyChooseUs() {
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
            end: "bottom 32%",
            scrub: 1.1,
          },
          defaults: { ease: "power2.out" },
        });

        timeline
          .from(".why-section .section-heading h2, .why-section .section-heading .heading-note", {
            y: 34,
            autoAlpha: 0,
            duration: 0.95,
          }, "-=0.25")
          .from(".feature-card", {
            y: 48,
            scale: 0.94,
            autoAlpha: 0,
            stagger: 0.22,
            duration: 0.85,
          }, "-=0.1");

        return () => timeline.kill();
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section ref={sectionRef} className="section why-section">
      <div className="container">
        <p className="eyebrow"><span /><span className="eyebrow-text">The Forge difference</span></p>
        <div className="section-heading">
          <h2>YOUR GOALS.<br /><em>OUR COMMITMENT.</em></h2>
          <p className="muted heading-note">Everything you need to show up,<br />put in the work, and keep growing.</p>
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, text }, index) => (
            <article className="feature-card" key={title}>
              <span className="feature-index">0{index + 1}</span>
              <Icon size={28} strokeWidth={1.5} />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
