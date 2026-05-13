import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../src/context/AuthContext';
import Footer from './Footer';

const LOGO_URL =
  'https://i.postimg.cc/L4Yf79sr/Captura-de-Tela-2026-03-16-a-s-00-02-04.png';
const HERO_IMAGE_URL =
  'https://i.postimg.cc/q79N3PNW/Captura-de-Tela-2026-01-31-as-19-29-43.png';

const logos = ['Studio Prime', 'Glow Lab', 'Ateliê Cores', 'Real Beauty', 'Color Society'];

const features = [
  {
    title: 'Diagnóstico de cor por IA',
    description:
      'Analise base, fundo de clareamento e histórico químico para obter recomendações confiáveis em segundos.',
  },
  {
    title: 'Fórmula inteligente personalizada',
    description:
      'Sugestões de mistura com ajustes de ox e tonalizantes para cada objetivo de resultado.',
  },
  {
    title: 'Preview visual seguro',
    description:
      'Simulação visual para alinhar expectativa antes de iniciar o procedimento no salão.',
  },
  {
    title: 'Biblioteca profissional',
    description:
      'Fluxos prontos para retoque de raiz, correção de cor e neutralização de reflexos indesejados.',
  },
];

const testimonials = [
  {
    name: 'Marina A.',
    role: 'Colorista Master',
    quote:
      'Reduzi retrabalho e passei a fechar mais serviços premium porque a cliente entende o resultado antes.',
  },
  {
    name: 'Renata L.',
    role: 'Dona de salão',
    quote:
      'A equipe ganhou padrão técnico. Hoje entregamos consistência mesmo em atendimentos complexos.',
  },
  {
    name: 'Paula F.',
    role: 'Especialista em loiros',
    quote:
      'A precisão das fórmulas economizou produto e tempo de cadeira desde a primeira semana.',
  },
];

const pricing = [
  {
    plan: 'Free',
    id: 'free',
    price: 'R$ 0',
    subtitle: 'Para começar a explorar',
    perks: ['5 diagnósticos/mês', '10 gerações de conteúdo', 'Chat com IA ilimitado', 'Histórico por 30 dias'],
  },
  {
    plan: 'Pro',
    id: 'pro',
    price: 'R$ 49',
    subtitle: 'Para profissionais ativos',
    perks: ['100 diagnósticos/mês', '100 gerações de conteúdo', 'Chat com IA ilimitado', '3 clientes no CRM', 'Histórico por 6 meses', 'Export PDF'],
    highlighted: true,
  },
  {
    plan: 'Enterprise',
    id: 'enterprise',
    price: 'R$ 149',
    subtitle: 'Para salões em crescimento',
    perks: ['Diagnósticos ilimitados', 'Conteúdo ilimitado', 'Chat IA com prioridade', 'Clientes ilimitados no CRM', 'Histórico ilimitado', 'Export PDF + CSV', 'Suporte prioritário'],
  },
];

const LandingNav: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'backdrop-blur-xl bg-[#090911]/80 border-b border-white/10' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
        <button onClick={() => navigate('/login')} className="flex items-center gap-3">
          <img
            src={LOGO_URL}
            alt="Cabelleira.IA"
            className="w-9 h-9 rounded-xl border border-white/10 object-contain"
            referrerPolicy="no-referrer"
          />
          <span className="text-white font-semibold tracking-tight text-lg">
            Cabelleira<span className="text-brand-accent">.IA</span>
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm text-white/70">
          <a href="#como-funciona" className="hover:text-white transition-colors">Como funciona</a>
          <a href="#recursos" className="hover:text-white transition-colors">Recursos</a>
          <a href="#precos" className="hover:text-white transition-colors">Preços</a>
        </nav>

        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/login')} className="px-4 py-2 text-sm rounded-full text-white/80 hover:text-white">
            Entrar
          </button>
          <button
            onClick={() => navigate('/login')}
            className="px-4 py-2 rounded-full text-sm font-semibold text-white bg-gradient-to-r from-brand-accent to-purple-500 shadow-lg shadow-purple-500/30"
          >
            Começar grátis
          </button>
        </div>
      </div>
    </header>
  );
};

const LandingPage: React.FC = () => {
  const { user, isReady } = useAuth();
  const navigate = useNavigate();
  const handleSubscribe = (planId: string) => {
    navigate('/login');
  };

  if (isReady && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="h-screen bg-[#06060d] text-white overflow-y-auto overflow-x-hidden scroll-smooth">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-purple-600/30 blur-3xl animate-pulse" />
        <div className="absolute top-1/2 -right-32 w-[520px] h-[520px] rounded-full bg-fuchsia-500/20 blur-3xl animate-pulse" />
        <div className="absolute bottom-0 left-1/3 w-[460px] h-[460px] rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      </div>

      <LandingNav />

      <main className="relative z-10 pt-24">
        {/* ── HERO ── */}
        <section className="mx-auto max-w-7xl px-4 pt-10 pb-6 lg:pt-16 lg:pb-10 scroll-mt-28">
          <div className="grid lg:grid-cols-2 gap-12 items-center">

            {/* Left: copy */}
            <div className="flex flex-col items-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs text-white/80 mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" />
                Plataforma premium de colorimetria com IA
              </span>
              <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.08] tracking-tight">
                Mais precisão técnica,
                <span className="block bg-clip-text text-transparent bg-gradient-to-r from-brand-accent via-purple-300 to-fuchsia-400">
                  mais margem no salão
                </span>
              </h1>
              <p className="mt-5 text-white/65 text-base md:text-lg max-w-lg leading-relaxed">
                Diagnóstico inteligente, preview visual e fórmulas em segundos — tudo que você precisa para elevar cada atendimento.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => navigate('/login')}
                  className="px-7 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-brand-accent to-purple-500 shadow-xl shadow-purple-500/30 hover:opacity-90 transition-opacity"
                >
                  Começar grátis
                </button>
                <a href="#precos" className="px-7 py-3.5 rounded-xl font-semibold border border-white/20 bg-white/5 text-center hover:bg-white/10 transition-colors">
                  Ver planos
                </a>
              </div>

              {/* Social proof pills */}
              <div className="mt-10 flex flex-wrap gap-4">
                {[
                  { icon: '⚡', label: '< 5s por diagnóstico' },
                  { icon: '🎯', label: '98% de precisão' },
                  { icon: '💜', label: '+500 profissionais' },
                ].map(({ icon, label }) => (
                  <div key={label} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70">
                    <span>{icon}</span>
                    {label}
                  </div>
                ))}
              </div>
            </div>

            {/* Right: app preview com 3D */}
            <div className="relative flex items-center justify-center h-full min-h-[400px] lg:min-h-[500px]">
              {/* Glow backdrop grande */}
              <div className="absolute inset-0 rounded-3xl bg-brand-accent/20 blur-3xl pointer-events-none" />
              <div className="absolute -top-12 -right-12 w-80 h-80 rounded-full bg-fuchsia-500/25 blur-3xl pointer-events-none animate-pulse" />
              <div className="absolute -bottom-12 -left-12 w-72 h-72 rounded-full bg-purple-500/20 blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1s' }} />

              {/* 3D Container */}
              <div className="relative w-full h-full flex items-center justify-center perspective">
                <style>{`
                  @media (prefers-reduced-motion: no-preference) {
                    .hero-image-3d {
                      transform: perspective(1200px) rotateX(5deg) rotateY(-8deg) scale(1);
                      transition: transform 0.6s cubic-bezier(0.23, 1, 0.320, 1);
                    }

                    .hero-image-3d:hover {
                      transform: perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1.02);
                    }
                  }
                `}</style>

                {/* Image with 3D depth */}
                <div className="relative w-full max-w-sm md:max-w-md lg:max-w-lg hero-image-3d">
                  {/* Shadows para profundidade */}
                  <div className="absolute inset-0 rounded-[2rem] bg-brand-accent/30 blur-2xl -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute inset-0 rounded-[2rem] shadow-2xl" style={{
                    boxShadow: '0 20px 40px rgba(124, 58, 237, 0.3), 0 40px 80px rgba(219, 39, 119, 0.15), inset 0 1px 0 rgba(255,255,255,0.1)'
                  }} />

                  {/* Main image */}
                  <img
                    src={HERO_IMAGE_URL}
                    alt="Preview da plataforma Cabelleira.IA"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    className="relative w-full h-auto rounded-[2rem] border border-white/20 shadow-2xl object-cover"
                  />

                  {/* Shine effect */}
                  <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-br from-white/10 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Floating card: accuracy - top right */}
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0f0f1f]/95 backdrop-blur-md px-4 py-3 shadow-2xl animate-bounce" style={{ animationDuration: '3s' }}>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-accent to-purple-500 flex items-center justify-center text-xl shrink-0">
                    🎯
                  </div>
                  <div>
                    <p className="text-[10px] text-white/50 leading-tight font-medium">Precisão</p>
                    <p className="text-base font-bold leading-tight">98.4%</p>
                  </div>
                </div>

                {/* Floating card: speed - bottom left */}
                <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 md:bottom-8 md:left-8 flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0f0f1f]/95 backdrop-blur-md px-4 py-3 shadow-2xl animate-bounce" style={{ animationDelay: '0.5s', animationDuration: '3s' }}>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-500 flex items-center justify-center text-xl shrink-0">
                    ⚡
                  </div>
                  <div>
                    <p className="text-[10px] text-white/50 leading-tight font-medium">Velocidade</p>
                    <p className="text-base font-bold leading-tight">&lt; 5 seg</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-12 scroll-mt-28">
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-4 md:p-6">
            <p className="text-xs uppercase tracking-[0.25em] text-white/50 mb-3">Confiado por profissionais</p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
              {logos.map((logo) => (
                <div key={logo} className="py-3 rounded-xl bg-white/5 border border-white/10 text-white/70 text-sm">
                  {logo}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-14 grid lg:grid-cols-2 gap-6 scroll-mt-28">
          <div className="rounded-2xl border border-red-300/20 bg-red-500/10 p-6">
            <h2 className="text-2xl font-bold mb-3">Problema</h2>
            <p className="text-white/75">
              Decisões técnicas feitas apenas por memória aumentam risco de mancha, retrabalho e perda de confiança da cliente.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-300/20 bg-emerald-500/10 p-6">
            <h2 className="text-2xl font-bold mb-3">Solução</h2>
            <p className="text-white/75">
              A Cabelleira.IA combina histórico, objetivo e ciência da cor para recomendar passos seguros e previsíveis em poucos cliques.
            </p>
          </div>
        </section>

        <section id="como-funciona" className="mx-auto max-w-7xl px-4 pb-16 scroll-mt-28">
          <h2 className="text-3xl md:text-4xl font-bold mb-8">Como funciona</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {['Faça o diagnóstico', 'Receba a fórmula', 'Apresente o preview e execute'].map((step, i) => (
              <div key={step} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <p className="text-sm text-brand-accent font-semibold">Passo {i + 1}</p>
                <h3 className="text-xl font-semibold mt-2">{step}</h3>
              </div>
            ))}
          </div>
        </section>

        <section id="recursos" className="mx-auto max-w-7xl px-4 pb-16 scroll-mt-28">
          <h2 className="text-3xl md:text-4xl font-bold mb-8">Funcionalidades premium</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <h3 className="text-xl font-semibold">{feature.title}</h3>
                <p className="text-white/70 mt-2">{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 scroll-mt-28">
          <h2 className="text-3xl md:text-4xl font-bold mb-8">Depoimentos</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {testimonials.map((t) => (
              <blockquote key={t.name} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <p className="text-white/80">“{t.quote}”</p>
                <footer className="mt-4 text-sm text-white/60">
                  <strong className="text-white">{t.name}</strong> · {t.role}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        <section id="precos" className="mx-auto max-w-7xl px-4 pb-16 scroll-mt-28">
          <h2 className="text-3xl md:text-4xl font-bold mb-8">Pricing</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {pricing.map((plan) => (
              <div
                key={plan.plan}
                className={`rounded-2xl p-6 border ${plan.highlighted ? 'border-brand-accent bg-brand-accent/10' : 'border-white/10 bg-white/5'}`}
              >
                <h3 className="text-xl font-semibold">{plan.plan}</h3>
                <p className="text-3xl font-bold mt-2">{plan.price}<span className="text-sm text-white/60">/mês</span></p>
                <p className="text-white/70 mt-2">{plan.subtitle}</p>
                <ul className="mt-4 space-y-2 text-sm text-white/75">
                  {plan.perks.map((perk) => (
                    <li key={perk}>• {perk}</li>
                  ))}
                </ul>
                <button
                  onClick={() => handleSubscribe(plan.id)}
                  className={`mt-6 w-full py-2.5 rounded-xl font-semibold ${plan.highlighted ? 'bg-gradient-to-r from-brand-accent to-purple-500' : 'bg-white/10 border border-white/20'}`}
                >
                  Escolher plano
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-20 scroll-mt-28">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-[#15152c] to-[#1d1338] p-8 md:p-12 text-center">
            <h2 className="text-3xl md:text-4xl font-bold">Pronta para elevar o padrão do seu salão?</h2>
            <p className="text-white/70 mt-3">
              Teste gratuitamente e veja a diferença no primeiro diagnóstico.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="mt-6 px-7 py-3 rounded-xl font-semibold bg-gradient-to-r from-brand-accent to-purple-500"
            >
              Criar conta grátis
            </button>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
};

export default LandingPage;
