"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Image from "next/image";
import gsap from "gsap";

const links = [
  ["About", "#about"],
  ["Programs", "#programs"],
  ["Trainers", "#trainers"],
  ["Membership", "#membership"],
  ["Contact", "#contact"],
];

export default function Navbar() {
  const headerRef = useRef<HTMLElement>(null);
  const introOverlayRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const header = headerRef.current;
    const introOverlay = introOverlayRef.current;
    if (!header || !introOverlay) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        if (window.scrollY > 50) {
          gsap.set(introOverlay, { autoAlpha: 0 });
          return;
        }

        const brand = header.querySelector<HTMLElement>(".brand");
        if (!brand) return;

        const brandBounds = brand.getBoundingClientRect();
        const timeline = gsap.timeline({ defaults: { ease: "power2.inOut" } });

        timeline
          .from(
            brand,
            {
              x: window.innerWidth / 2 - (brandBounds.left + brandBounds.width / 2),
              y: window.innerHeight / 2 - (brandBounds.top + brandBounds.height / 2),
              scale: 1.5,
              duration: 2.6,
            },
            0.1,
          )
          .to(introOverlay, { autoAlpha: 0, duration: 0.8, ease: "power2.out" }, 2.7)
          .from(".nav-links a", { y: -14, autoAlpha: 0, stagger: 0.12, duration: 0.85 }, 2.7)
          .from(".nav-cta", { x: 20, autoAlpha: 0, duration: 0.9 }, 2.7)
          .from(".mobile-menu", {
            y: -8,
            scale: 0.9,
            autoAlpha: 0,
            duration: 0.45,
            ease: "power2.out",
          }, 3.5);

        return () => timeline.kill();
      });

      return () => media.revert();
    }, header);

    return () => context.revert();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <>
      <div ref={introOverlayRef} className="navbar-intro-overlay" aria-hidden="true" />
      <header ref={headerRef} className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <Link href="#home" className="brand" aria-label="Forge Fitness home">
          <Image
            src="/images/logo.png"
            alt="Forge logo"
            width={100}
            height={100}
            priority
            className="brand-logo"
          />

          <span className="brand-text">FORGE<span>.</span></span>
        </Link>
        <nav className={`nav-links${menuOpen ? " is-open" : ""}`} id="mobile-navigation" aria-label="Main navigation">
          {links.map(([label, href]) => (
            <Link key={label} href={href} onClick={() => setMenuOpen(false)}>{label}</Link>
          ))}
          <Link className="mobile-nav-cta" href="#contact" onClick={() => setMenuOpen(false)}>
            Join now <ArrowUpRight size={16} />
          </Link>
        </nav>
        <Link href="#contact" className="nav-cta" onClick={() => setMenuOpen(false)}>
          Join now <ArrowUpRight size={16} />
        </Link>
        <button
          type="button"
          className="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>
    </>
  );
}
