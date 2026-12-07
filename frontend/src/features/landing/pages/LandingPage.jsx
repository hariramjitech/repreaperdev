import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { ScrollProgressBar } from '../components/MotionPrimitives';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import LandingNavbar from '../components/LandingNavbar';
import HeroSection from '../components/HeroSection';
import MarqueeSection from '../components/MarqueeSection';
import TrainingSystemSection from '../components/TrainingSystemSection';
import MuscleIntelligenceSection from '../components/MuscleIntelligenceSection';
import ProgressAnalyticsSection from '../components/ProgressAnalyticsSection';
import AchievementsSection from '../components/AchievementsSection';
import FinalCtaFooter from '../components/FinalCtaFooter';

gsap.registerPlugin(ScrollTrigger);

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced || typeof window === 'undefined') return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const rafTick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(rafTick);
      lenis.destroy();
    };
  }, [reduced]);

  return (
    <div className="min-h-screen w-full bg-[#080808] text-white font-sans pb-20 lg:pb-0 overflow-x-hidden">
      <ScrollProgressBar />
      <LandingNavbar />

      <HeroSection />
      <div className="relative z-10">
        <MarqueeSection />
        <TrainingSystemSection />
        <MuscleIntelligenceSection />
        <ProgressAnalyticsSection />
        <AchievementsSection />
        <FinalCtaFooter />
      </div>

      {/* Mobile Sticky Conversion CTA when signed out */}
      {!isSignedIn && (
        <div
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-[#080808]/95 backdrop-blur-md border-t border-[#292929]"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))' }}
        >
          <Link
            to="/register"
            className="w-full min-h-[46px] px-5 py-2.5 bg-[#E10600] hover:bg-[#c20500] text-white font-grotesk text-xs font-bold uppercase tracking-[0.16em] rounded-md transition-colors flex items-center justify-center gap-2"
          >
            <span>START TRAINING</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
