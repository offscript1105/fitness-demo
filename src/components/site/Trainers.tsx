
import { useEffect, useRef } from "react";
import { Camera } from "lucide-react";
import gsap from "gsap";
import { images } from "./images";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const trainers = [
  { name: "Alex Morgan", role: "Strength & conditioning", image: images.trainerAlex },
  { name: "Sarah Williams", role: "Yoga & mobility", image: images.trainerSarah },
  { name: "Daniel Carter", role: "Personal fitness", image: images.trainerDaniel },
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
          .from(".section-heading .heading-note", { y: 32, autoAlpha: 0, duration: 0.75 })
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
              <img src={trainer.image} alt={trainer.name} width={800} height={1200} loading="lazy" decoding="async" />
              <a href="#contact" aria-label={`Contact ${trainer.name}`}><Camera size={18} /></a>
            </div>
            <h3>{trainer.name}</h3><p>{trainer.role}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
