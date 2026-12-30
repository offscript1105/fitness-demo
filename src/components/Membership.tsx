"use client";

import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const plans = [
  { name: "Basic", price: "999", description: "A strong start to your fitness routine.", features: ["Gym access", "Standard equipment", "Locker access"] },
  { name: "Pro", price: "1,999", description: "More support to keep your progress moving.", popular: true, features: ["Full gym access", "Group classes", "Fitness assessment", "Diet guidance"] },
  { name: "Elite", price: "3,499", description: "Personal attention for focused training.", features: ["All Pro benefits", "Personal trainer", "Custom workout plan", "Priority support"] },
];

export default function Membership() {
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
          .from(".section-heading h2, .section-heading .heading-note", { y: 34, autoAlpha: 0, duration: 0.7 })
          .from(".plan-card", {
            y: 58,
            scale: 0.94,
            autoAlpha: 0,
            stagger: 0.15,
            duration: 0.75,
          }, "-=0.1")
          .from(".demo-note", { y: 12, autoAlpha: 0, duration: 0.45 }, "-=0.1");

        return () => timeline.kill();
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section ref={sectionRef} className="section membership-section" id="membership">
      <div className="container">
        <div className="section-heading">
          <div><p className="eyebrow"><span /><span className="eyebrow-text">Membership</span></p><h2>INVEST IN <em>YOURSELF.</em></h2></div>
          <p className="muted heading-note">Choose the support that works<br />for your goals and your routine.</p>
        </div>
        <div className="plans-grid">
          {plans.map((plan) => (
            <article className={`plan-card ${plan.popular ? "plan-popular" : ""}`} key={plan.name}>
              {plan.popular && <span className="popular-label">Most popular</span>}
              <p className="plan-name">{plan.name}</p>
              <p className="plan-description">{plan.description}</p>
              <div className="plan-price"><span>₹</span>{plan.price}<small> / month</small></div>
              <div className="plan-divider" />
              <ul>{plan.features.map((feature) => <li key={feature}><Check size={16} />{feature}</li>)}</ul>
              <a className={plan.popular ? "button button-primary" : "button button-outline"} href="#contact">Choose {plan.name}</a>
            </article>
          ))}
        </div>
        <p className="demo-note">Demo pricing for presentation purposes. Final plans can be customized for each client.</p>
      </div>
    </section>
  );
}
