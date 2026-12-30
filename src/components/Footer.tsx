"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const footerLinks = [
  ["About", "#about"],
  ["Programs", "#programs"],
  ["Trainers", "#trainers"],
  ["Membership", "#membership"],
  ["Contact", "#contact"],
];

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: footer,
            start: "top 88%",
            toggleActions: "play none none reverse",
          },
          defaults: { ease: "power2.out" },
        });

        timeline
          .from(".footer-main > div", {
            y: 34,
            autoAlpha: 0,
            stagger: 0.14,
            duration: 0.75,
          })
          .from(
            ".footer-bottom > *",
            {
              y: 14,
              autoAlpha: 0,
              stagger: 0.1,
              duration: 0.5,
            },
            "-=0.25",
          );

        return () => {
          timeline.scrollTrigger?.kill();
          timeline.kill();
        };
      });

      return () => media.revert();
    }, footer);

    return () => context.revert();
  }, []);

  return (
    <footer ref={footerRef} className="footer">
      <div className="container footer-main">
        <div>
          <Link href="#home" className="brand">
            FORGE<span>.</span>
          </Link>
          <p>
            Build strength. Define yourself.
            <br />
            Show up for the work.
          </p>
        </div>
        <div className="footer-nav">
          <span className="footer-label">Explore</span>
          {footerLinks.map(([label, href]) => (
            <Link key={label} href={href}>
              {label}
            </Link>
          ))}
        </div>
        <div className="footer-connect">
          <span className="footer-label">Get in touch</span>
          <a href="mailto:hello@forgefitness.example">
            hello@forgefitness.example <ArrowUpRight size={15} />
          </a>
          <span>Chennai, India</span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} FORGE FITNESS. Demo brand.</span>
        <a href="#home">Back to top ↑</a>
      </div>
    </footer>
  );
}
