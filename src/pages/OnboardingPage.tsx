import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import ImageAnalysisModal from '../../components/ImageAnalysisModal';

const STEPS = [
  {
    id: 1,
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
    badge: 'Bem-vinda!',
    title: 'Sua IA de Colorimetria está pronta',
    description: 'Em menos de 2 minutos você vai gerar seu primeiro diagnóstico profissional com IA. Veja como é simples.',
    bullets: [
      'Faça upload de uma foto do cabelo atual',
      'Adicione a referência desejada',
      'Receba fórmula e plano técnico completo',
    ],
    cta: 'Vamos lá! →',
    skip: false,
  },
  {
    id: 2,
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    badge: 'Momento Aha!',
    title: 'Faça seu primeiro diagnóstico',
    description: 'Envie as fotos e veja a IA gerar um plano técnico completo em segundos. Este é o coração do Cabelleira.IA.',
    bullets: [],
    cta: 'Abrir Diagnóstico Inteligente',
    skip: true,
  },
  {
    id: 3,
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    badge: 'Quase lá!',
    title: 'Tudo pronto. Vamos configurar seu espaço.',
    description: 'Incrível! Você acabou de gerar sua primeira análise profissional. Agora personalize o seu painel para começar a usar de verdade.',
    bullets: [
      'Complete seu perfil profissional',
      'Cadastre suas primeiras clientes no CRM',
      'Explore o assistente de IA no chat',
    ],
    cta: 'Configurar meu painel',
    skip: false,
  },
];

const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [analysisCompleted, setAnalysisCompleted] = useState(false);

  const step = STEPS[currentStep];

  const handleCTA = () => {
    if (step.id === 2) {
      setAnalysisOpen(true);
    } else if (step.id === 3) {
      navigate('/setup');
    } else {
      setCurrentStep(s => s + 1);
    }
  };

  const handleAnalysisComplete = () => {
    setAnalysisOpen(false);
    setAnalysisCompleted(true);
    // Mark analysis done and advance to final step
    localStorage.setItem('onboarding_analysis_done', 'true');
    setCurrentStep(2);
  };

  const handleAnalysisClose = () => {
    setAnalysisOpen(false);
    // Let user advance even if they closed without completing
  };

  return (
    <div
      className="relative w-full h-full overflow-y-auto overflow-x-hidden scrollbar-hide font-sans"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Ambient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb orb-purple w-[600px] h-[600px] top-[-20%] left-[-15%] opacity-55 animate-breathe" />
        <div className="orb orb-pink   w-[500px] h-[500px] bottom-[-20%] right-[-15%] opacity-45 animate-breathe" style={{ animationDelay: '2.5s' }} />
      </div>

      {/* Step dots */}
      <div className="absolute top-6 left-0 right-0 flex justify-center gap-2 z-20">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === currentStep
                ? 'w-8 bg-brand-accent'
                : i < currentStep
                ? 'w-4 bg-brand-purple/60'
                : 'w-4 bg-white/15'
            }`}
          />
        ))}
      </div>

      <div className="relative z-10 w-full min-h-full flex items-center justify-center px-5 py-16 animate-fade-in">
      <div className="w-full max-w-lg">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="glass-panel rounded-[2rem] p-8 md:p-10"
          >
            {/* Icon */}
            <div className="flex justify-center mb-6">
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center text-brand-accent"
                style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.25), rgba(219,39,119,0.25))' }}
              >
                {step.icon}
              </div>
            </div>

            {/* Badge */}
            <div className="flex justify-center mb-4">
              <span className="badge-glass text-xs font-bold px-4 py-1.5 rounded-full text-brand-accent">
                {step.badge}
              </span>
            </div>

            {/* Content */}
            <h1 className="text-2xl md:text-3xl font-extrabold text-white text-center mb-4 leading-tight">
              {step.title}
            </h1>
            <p className="text-white/55 text-sm md:text-base text-center leading-relaxed mb-6">
              {step.description}
            </p>

            {/* Bullets */}
            {step.bullets.length > 0 && (
              <ul className="space-y-2.5 mb-8">
                {step.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-white/65">
                    <div className="w-5 h-5 rounded-full bg-brand-purple/30 border border-brand-purple/40 flex items-center justify-center shrink-0 mt-0.5">
                      <svg className="w-3 h-3 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    {b}
                  </li>
                ))}
              </ul>
            )}

            {/* Analysis completed badge */}
            {step.id === 2 && analysisCompleted && (
              <div className="mb-6 p-3 rounded-xl border border-green-500/30 bg-green-500/10 flex items-center gap-3">
                <svg className="h-5 w-5 text-green-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-green-300 text-xs font-semibold">Diagnóstico concluído! Avançando...</span>
              </div>
            )}

            {/* CTA */}
            <button
              onClick={handleCTA}
              className="btn-primary-glass w-full py-4 rounded-2xl text-sm md:text-base font-bold flex items-center justify-center gap-2"
            >
              {step.id === 2 && (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              )}
              {step.cta}
            </button>

            {/* Skip */}
            {step.skip && (
              <button
                onClick={() => {
                  localStorage.setItem('onboarding_analysis_done', 'skipped');
                  setCurrentStep(2);
                }}
                className="w-full mt-3 py-2 text-xs text-white/30 hover:text-white/50 transition-colors"
              >
                Pular por agora
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      </div>

      {analysisOpen && (
        <ImageAnalysisModal
          onClose={handleAnalysisClose}
          onComplete={handleAnalysisComplete}
        />
      )}
    </div>
  );
};

export default OnboardingPage;
