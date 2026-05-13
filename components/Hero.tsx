import React from 'react';

interface HeroProps {
  onStartDiagnosis: () => void;
  freeUsageRemaining?: number;
  isSubscribed?: boolean;
}

const Hero: React.FC<HeroProps> = ({ onStartDiagnosis, freeUsageRemaining, isSubscribed }) => {
  return (
    <section className="relative min-h-[100dvh] flex items-center justify-center pt-20 md:pt-0 overflow-hidden">

      {/* ── Deep background gradient ── */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-[#070714] via-[#1a0533] to-[#0d0b2a]" />


        {/* Large animated orbs */}
        <div className="orb orb-purple w-[700px] h-[700px] top-[-20%] left-[-15%] opacity-50 animate-breathe" />
        <div className="orb orb-pink   w-[600px] h-[600px] bottom-[-20%] right-[-15%] opacity-40 animate-breathe" style={{ animationDelay: '2.5s' }} />
        <div className="orb orb-blue   w-[400px] h-[400px] top-[30%] right-[10%] opacity-25 animate-breathe" style={{ animationDelay: '1.2s' }} />
      </div>

      {/* ── Content ── */}
      <div className="container mx-auto px-4 md:px-6 text-center relative z-20 flex flex-col items-center pb-8 md:pb-12">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 glass border border-white/15 text-white/90 px-4 py-1.5 rounded-full text-[10px] md:text-sm mb-6 md:mb-10 animate-fade-in mt-2 md:mt-0">
          <span className="flex h-1.5 w-1.5 md:h-2 md:w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-accent opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 md:h-2 md:w-2 bg-brand-accent" />
          </span>
          Inteligência Artificial para Colorimetria
        </div>

        {/* Headline */}
        <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold mb-4 md:mb-7 leading-[1.08] tracking-tight">
          <span className="text-white drop-shadow-sm">A Revolução da</span>
          <br className="hidden md:block" />
          <span className="block md:inline mt-1 md:mt-0 text-transparent bg-clip-text bg-gradient-to-r from-white via-brand-light to-brand-accent">
            {' '}Colorimetria Profissional
          </span>
        </h1>

        {/* Sub */}
        <p className="text-sm md:text-xl text-white/65 max-w-lg md:max-w-2xl mx-auto mb-8 md:mb-12 font-light leading-relaxed px-2">
          O primeiro assistente de IA especializado em coloração capilar.
          Diagnósticos precisos e fórmulas inteligentes para o seu salão.
        </p>

        {/* CTA */}
        <div className="flex flex-col items-center gap-3 w-full max-w-xs mx-auto px-4 md:px-0">
          <button
            onClick={onStartDiagnosis}
            className="btn-primary-glass w-full group px-8 py-4 rounded-2xl text-sm md:text-base flex items-center justify-center gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 group-hover:rotate-12 transition-transform duration-300"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
            </svg>
            Cor Perfeita com IA
          </button>

          {/* Feature pills */}
          <div className="flex gap-2 flex-wrap justify-center mt-2">
            {['Diagnóstico Instantâneo', 'Fórmulas Precisas', 'Preview IA'].map(tag => (
              <span
                key={tag}
                className="badge-glass text-[10px] md:text-xs font-medium px-3 py-1 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Free usage badge */}
          {!isSubscribed && freeUsageRemaining !== undefined && (
            <div className={`mt-3 badge-glass text-[10px] md:text-xs px-4 py-1.5 rounded-full font-medium ${freeUsageRemaining === 0 ? 'text-red-400/80' : 'text-white/55'}`}>
              {freeUsageRemaining > 0
                ? `${freeUsageRemaining} geração${freeUsageRemaining !== 1 ? 'ões gratuitas' : ' gratuita'} restante${freeUsageRemaining !== 1 ? 's' : ''}`
                : 'Limite gratuito atingido — Assine para continuar'}
            </div>
          )}
        </div>

        {/* Floating glass stats */}
        <div className="mt-12 md:mt-16 grid grid-cols-3 gap-3 md:gap-6 w-full max-w-lg mx-auto">
          {[
            { value: '98%', label: 'Precisão IA' },
            { value: '< 5s', label: 'Por Diagnóstico' },
            { value: '∞', label: 'Fórmulas' },
          ].map(stat => (
            <div
              key={stat.label}
              className="glass-card p-4 md:p-5 text-center animate-fade-in"
            >
              <div className="text-xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-white to-brand-accent">
                {stat.value}
              </div>
              <div className="text-[9px] md:text-xs text-white/50 mt-1 font-medium tracking-wide uppercase">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#070714] to-transparent pointer-events-none z-10" />
    </section>
  );
};

export default Hero;
