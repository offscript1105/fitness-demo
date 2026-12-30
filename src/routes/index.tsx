import { createFileRoute } from "@tanstack/react-router";

import About from "@/components/site/About";
import Contact from "@/components/site/Contact";
import { useDumbbellJourney } from "@/components/site/dumbbell/useDumbbellJourney";
import { useSiteEffects } from "@/components/site/motion/useSiteEffects";
import CTA from "@/components/site/CTA";
import Footer from "@/components/site/Footer";
import Hero from "@/components/site/Hero";
import Membership from "@/components/site/Membership";
import Navbar from "@/components/site/Navbar";
import Programs from "@/components/site/Programs";
import TaglineAnimations from "@/components/site/TaglineAnimations";
import Testimonials from "@/components/site/Testimonials";
import Trainers from "@/components/site/Trainers";
import WhyChooseUs from "@/components/site/WhyChooseUs";

const TITLE = "FORGE FITNESS";
const DESCRIPTION =
  "Train with purpose at FORGE FITNESS. Explore strength training, HIIT, yoga and personal coaching.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  useSiteEffects();
  useDumbbellJourney();

  return (
    <>
      <Navbar />
      <main>
        <TaglineAnimations />
        <Hero />
        <About />
        <Programs />
        <WhyChooseUs />
        <Trainers />
        <Membership />
        <Testimonials />
        <CTA />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
