import React, { useState } from 'react';
import Header from '../../components/Header';
import BottomNav from '../../components/BottomNav';
import Hero from '../../components/Hero';
import History from '../../components/History';
import ImageAnalysisModal from '../../components/ImageAnalysisModal';
import { useFreeUsage } from '../hooks/useFreeUsage';

const DashboardPage: React.FC = () => {
  const [isAnalysisOpen, setAnalysisOpen] = useState(false);
  const [historyKey, setHistoryKey] = useState(0);
  const { remaining, isSubscribed } = useFreeUsage();

  return (
    <div
      className="w-full h-full font-sans overflow-hidden relative"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Global ambient orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[600px] h-[600px] top-[-15%] left-[-10%] opacity-60" />
        <div className="orb orb-pink   w-[500px] h-[500px] bottom-[-10%] right-[-8%]  opacity-50" style={{ animationDelay: '2s' }} />
        <div className="orb orb-blue   w-[400px] h-[400px] top-[40%] right-[25%]    opacity-30" style={{ animationDelay: '4s' }} />
      </div>

      <Header />

      <main
        id="app-main"
        className="w-full overflow-y-auto overflow-x-hidden scrollbar-hide scroll-smooth relative z-10 mb-20 md:mb-0"
        style={{ height: '100dvh' }}
      >
        <Hero
          onStartDiagnosis={() => setAnalysisOpen(true)}
          freeUsageRemaining={remaining === Infinity ? undefined : remaining}
          isSubscribed={isSubscribed}
        />
        <History key={historyKey} />
      </main>

      <BottomNav />

      {isAnalysisOpen && (
        <ImageAnalysisModal
          onClose={() => setAnalysisOpen(false)}
          onComplete={() => setHistoryKey(k => k + 1)}
        />
      )}
    </div>
  );
};

export default DashboardPage;
