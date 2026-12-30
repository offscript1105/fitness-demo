import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Programs from "@/components/Programs";
import WhyChooseUs from "@/components/WhyChooseUs";
import Trainers from "@/components/Trainers";
import Membership from "@/components/Membership";
import Testimonials from "@/components/Testimonials";
import CTA from "@/components/CTA";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import TaglineAnimations from "@/components/TaglineAnimations";

export default function Home() {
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
