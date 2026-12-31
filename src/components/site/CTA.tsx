
import { useEffect, useRef } from "react";
import { ArrowUpRight, MessageCircle, Phone } from "lucide-react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const reveal = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
};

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
        <a className="button button-primary" href="#contact">Get started today <ArrowUpRight size={18} /></a>

        {/* The uploaded dumbbell turns into a trophy inside the slot; the rest staggers in around it. */}
        <motion.div
          className="cta-transform"
          initial="hidden"
          whileInView="show"
          viewport={{ amount: 0.4 }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.14, delayChildren: 0.3 } } }}
        >
          <motion.p className="cta-transform-title" variants={reveal}>Your Transformation Starts Here</motion.p>
          <div className="cta-trophy-slot" aria-hidden="true" />
          <motion.div className="cta-transform-actions" variants={reveal}>
            <a className="button button-primary" href="tel:+919876543210"><Phone size={16} /> Call now</a>
            <a className="button button-outline" href="https://wa.me/919876543210" target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> WhatsApp order</a>
          </motion.div>
          <motion.a className="cta-offer" href="#membership" variants={reveal}>
            <span>Today&apos;s best offer</span>
            <strong>Pro plan — ₹1,999 / month</strong>
          </motion.a>
        </motion.div>
      </div>
    </section>
  );
}
