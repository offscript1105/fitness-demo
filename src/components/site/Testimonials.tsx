
import { useEffect, useRef, useState } from "react";
import { Pause, Play, Quote } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const testimonials = [
  { quote: "Joining FORGE changed my approach to fitness. The coaches keep me focused and motivated.", name: "Michael R.", detail: "Member for 8 months" },
  { quote: "I feel stronger, more confident, and more consistent. The community makes a real difference.", name: "Jessica M.", detail: "Member for 1 year" },
  { quote: "The personal coaching helped me build a routine I can actually stick to.", name: "Arun K.", detail: "Member for 6 months" },
  { quote: "The training plan fits my schedule, and I can see the progress week by week.", name: "Taylor B.", detail: "Sample member" },
  { quote: "I came in looking for structure and found a team that keeps me accountable.", name: "Priya S.", detail: "Sample member" },
  { quote: "Every session feels purposeful. I have more energy and confidence in my routine.", name: "Jordan L.", detail: "Sample member" },
];

export default function Testimonials() {
  const sectionRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<gsap.core.Timeline | null>(null);
  const inViewRef = useRef(false);
  const pointerPausedRef = useRef(false);
  const userPausedRef = useRef(false);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const carousel = carouselRef.current;
    const track = trackRef.current;
    if (!section || !carousel || !track) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const heading = gsap.from(".section-heading .heading-note", {
          y: 32,
          autoAlpha: 0,
          duration: 0.8,
          scrollTrigger: {
            trigger: section,
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        });

        const loop = gsap.timeline({ repeat: -1, paused: true });

        for (let index = 1; index <= testimonials.length; index += 1) {
          loop.to(
            track,
            {
              xPercent: -100 * index,
              duration: 0.7,
              ease: "power2.inOut",
            },
            `+=2.2`,
          );
        }

        const playWhenVisible = () => {
          inViewRef.current = true;
          if (!pointerPausedRef.current && !userPausedRef.current) loop.play();
        };
        const pauseWhenHidden = () => {
          inViewRef.current = false;
          loop.pause();
        };
        const visibilityTrigger = ScrollTrigger.create({
          trigger: carousel,
          start: "top 90%",
          end: "bottom top",
          onEnter: playWhenVisible,
          onEnterBack: playWhenVisible,
          onLeave: pauseWhenHidden,
          onLeaveBack: pauseWhenHidden,
        });

        loopRef.current = loop;

        return () => {
          visibilityTrigger.kill();
          heading.scrollTrigger?.kill();
          heading.kill();
          loop.kill();
          loopRef.current = null;
        };
      });

      return () => media.revert();
    }, section);

    return () => context.revert();
  }, []);

  const pauseOnPointerEnter = () => {
    pointerPausedRef.current = true;
    loopRef.current?.pause();
  };

  const resumeOnPointerLeave = () => {
    pointerPausedRef.current = false;
    if (inViewRef.current && !userPausedRef.current) loopRef.current?.play();
  };

  const toggleUserPaused = () => {
    const next = !userPausedRef.current;
    userPausedRef.current = next;
    setUserPaused(next);
    if (next) loopRef.current?.pause();
    else if (inViewRef.current && !pointerPausedRef.current) loopRef.current?.play();
  };

  return (
    <section ref={sectionRef} className="section container testimonials-section">
      <div className="section-heading">
        <div><p className="eyebrow"><span /><span className="eyebrow-text">Success stories</span></p><h2>RESULTS THAT <em>SPEAK.</em></h2></div>
        <p className="muted heading-note">Progress looks different on everyone.<br />Here&apos;s what our members say.</p>
      </div>
      <div
        ref={carouselRef}
        className="testimonial-carousel"
        aria-label="Member testimonials"
        aria-roledescription="carousel"
        onMouseEnter={pauseOnPointerEnter}
        onMouseLeave={resumeOnPointerLeave}
      >
        <div className="testimonial-viewport">
          <div ref={trackRef} className="testimonial-grid" aria-live="off">
            {[...testimonials, ...testimonials].map((item, index) => (
              <article
                className="testimonial-card"
                key={`${item.name}-${index}`}
                aria-hidden={index >= testimonials.length}
              >
                <Quote size={27} />
                <p className="testimonial-quote">“{item.quote}”</p>
                <div><strong>{item.name}</strong><span>{item.detail}</span></div>
              </article>
            ))}
          </div>
        </div>
        <button type="button" className="testimonial-toggle" onClick={toggleUserPaused}>
          {userPaused ? <Play size={14} /> : <Pause size={14} />}
          {userPaused ? "Play testimonials" : "Pause testimonials"}
        </button>
      </div>
    </section>
  );
}
