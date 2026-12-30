import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { PROGRAM_OPTIONS, contactSchema } from "@/lib/contact";
import { submitContact } from "@/lib/contact.functions";

gsap.registerPlugin(ScrollTrigger);

type Status = "idle" | "sent" | "invalid" | "failed";

export default function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const submit = useServerFn(submitContact);
  const mutation = useMutation({ mutationFn: submit });

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const entrance = gsap.from(".contact-copy > :not(.eyebrow):not(h2), .contact-form", {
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const read = (key: string) => {
      const value = fields.get(key);
      return typeof value === "string" ? value : "";
    };
    const parsed = contactSchema.safeParse({
      name: read("name"),
      email: read("email"),
      program: read("program"),
      message: read("message"),
      trap: read("company"),
    });
    if (!parsed.success) {
      setStatus("invalid");
      return;
    }
    mutation.mutate(
      { data: parsed.data },
      {
        onSuccess: (result) => {
          if (result.ok) {
            form.reset();
            setStatus("sent");
          } else {
            setStatus("failed");
          }
        },
        onError: () => setStatus("failed"),
      },
    );
  };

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
      <form className="contact-form" onSubmit={handleSubmit}>
        <label>Name<input name="name" placeholder="Your name" maxLength={120} required /></label>
        <label>Email<input name="email" type="email" placeholder="you@example.com" maxLength={254} required /></label>
        <label>Interested in
          <select name="program" defaultValue="">
            <option value="" disabled>Select a program</option>
            {PROGRAM_OPTIONS.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
        <label>Message<textarea name="message" rows={4} maxLength={4000} placeholder="Tell us what you're looking for..." /></label>
        <div className="contact-trap" aria-hidden="true">
          <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <button className="button button-primary" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Sending..." : "Send enquiry"} <ArrowUpRight size={18} />
        </button>
        <div aria-live="polite">
          {status === "sent" && <p className="form-status is-success">Thanks — your enquiry has been sent.</p>}
          {status === "invalid" && <p className="form-status is-error">Please check your name and email address, then try again.</p>}
          {status === "failed" && <p className="form-status is-error">Your enquiry could not be sent. Please try again, or email us directly.</p>}
        </div>
      </form>
    </section>
  );
}
