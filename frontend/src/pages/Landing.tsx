import { motion, useScroll, useSpring } from 'framer-motion';
import HomeHero, { HomeNav } from '../components/home/HomeHero';
import {
  HowItWorks,
  InsideCourse,
  Exports,
  KeyFeatures,
  Languages,
  HomePricing,
  Voices,
  HomeFAQ,
  Closing,
  HomeFooter,
} from '../components/home/HomeSections';
import '../styles/globals.css';

export default function Landing() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <div className="noise-overlay min-h-screen bg-ink font-grotesk text-paper selection:bg-signal selection:text-paper">
      <motion.div
        aria-hidden
        style={{ scaleX: progress }}
        className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-signal"
      />
      <HomeNav />
      <main>
        <HomeHero />
        <HowItWorks />
        <InsideCourse />
        <KeyFeatures />
        <Exports />
        <Languages />
        <HomePricing />
        <Voices />
        <HomeFAQ />
        <Closing />
      </main>
      <HomeFooter />
    </div>
  );
}
