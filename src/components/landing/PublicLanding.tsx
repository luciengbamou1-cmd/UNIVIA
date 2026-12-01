import Header from "./Header";
import Hero from "./Hero";
import Features from "./Features";
import HowItWorks from "./HowItWorks";
import TargetAudience from "./TargetAudience";
import Security from "./Security";
import FAQ from "./FAQ";
import CTA from "./CTA";
import Footer from "./Footer";

export default function PublicLanding() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <TargetAudience />
        <Security />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
