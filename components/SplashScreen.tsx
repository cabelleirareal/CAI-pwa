import React, { useEffect, useState } from 'react';

const SplashScreen: React.FC = () => {
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimate(true), 50);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: '#070714' }}
    >
      {/* Ambient orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="orb orb-purple w-[900px] h-[900px] top-[-30%] left-[-20%] opacity-40 animate-breathe" />
        <div className="orb orb-pink   w-[700px] h-[700px] bottom-[-30%] right-[-20%] opacity-35 animate-breathe" style={{ animationDelay: '3s' }} />
      </div>

      {/* Central glass logo card */}
      <div
        className={`relative z-10 flex flex-col items-center transition-all duration-1000 ${
          animate ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-95'
        }`}
      >
        {/* Logo container */}
        <div className="relative w-44 h-44 md:w-56 md:h-56 mb-8">
          {/* Glass ring */}
          <div className="absolute inset-[-8px] glass rounded-[2.5rem] animate-breathe" />
          {/* Purple glow */}
          <div className="absolute inset-2 bg-gradient-to-br from-brand-purple/50 to-brand-pink/30 rounded-[2rem] blur-2xl animate-glow-pulse" />
          {/* Image */}
          <div className="relative w-full h-full glass-card rounded-[2rem] flex items-center justify-center overflow-hidden">
            <img
              src="https://i.postimg.cc/L4Yf79sr/Captura-de-Tela-2026-03-16-a-s-00-02-04.png"
              alt="Cabelleira.IA"
              className="w-4/5 h-4/5 object-contain drop-shadow-2xl"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Branding */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-2">
            Cabelleira<span className="text-brand-accent">.IA</span>
          </h1>
          <p className="text-white/40 text-sm tracking-[0.22em] uppercase font-light">
            Inteligência para Colorimetria
          </p>
          <div className="mt-5 divider-glass mx-auto w-40" />
        </div>

        {/* Progress bar */}
        <div className="w-36 h-[3px] glass rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-purple to-brand-accent rounded-full"
            style={{ animation: 'progress 2.4s cubic-bezier(0.4, 0, 0.2, 1) forwards' }}
          />
        </div>
      </div>

      <style>{`
        @keyframes progress {
          0%   { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;
