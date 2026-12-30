"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function Contact() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const entrance = gsap.from(".contact-copy > :not(.eyebrow), .contact-form", {
          y: 48,
          autoAlpha: 0,
          duration: 0.95,
          ease: "power3.out",
          scrollTrigger: {
            trigger: section,
            start: "top 78%",
            toggleActions: "play none none reverse",
          },
        });

        return () => {
          entrance.scrollTrigger?.kill();
          entrance.kill();
        };
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section ref={sectionRef} className="section container contact-section" id="contact">
      <div className="contact-copy">
        <p className="eyebrow"><span /><span className="eyebrow-text">Take the first step</span></p>
        <h2>LET&apos;S GET YOU <em>STARTED.</em></h2>
        <p className="muted">Have a question or want to find the right program? Send us a message and our team will get back to you.</p>
        <div className="contact-details">
          <a href="mailto:hello@forgefitness.example"><Mail /> hello@forgefitness.example</a>
          <a href="tel:+919876543210"><Phone /> +91 98765 43210</a>
          <span><MapPin /> Chennai, Tamil Nadu</span>
        </div>
      </div>
      <form className="contact-form" action="mailto:hello@forgefitness.example" method="post" encType="text/plain">
        <label>Name<input name="name" placeholder="Your name" required /></label>
        <label>Email<input name="email" type="email" placeholder="you@example.com" required /></label>
        <label>Interested in
          <select name="program" defaultValue="">
            <option value="" disabled>Select a program</option>
            <option>Strength training</option><option>HIIT training</option>
            <option>Yoga & mobility</option><option>Personal training</option>
          </select>
        </label>
        <label>Message<textarea name="message" rows={4} placeholder="Tell us what you're looking for..." /></label>
        <button className="button button-primary" type="submit">Send enquiry <ArrowUpRight size={18} /></button>
        <small>This is a demo form. Connect a form service or backend before using it for real enquiries.</small>
      </form>
    </section>
  );
}
