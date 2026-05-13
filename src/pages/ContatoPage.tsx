import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';

const WHATSAPP_URL = 'https://wa.me/5548999517585';
const WHATSAPP_NUMBER = '(48) 99951-7585';

const ContatoPage: React.FC = () => {
  return (
    <div
      className="w-full h-full font-sans overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[500px] h-[500px] top-[-10%] left-[-10%] opacity-55 animate-breathe" />
        <div className="orb orb-pink   w-[450px] h-[450px] bottom-[-10%] right-[-5%]  opacity-45 animate-breathe" style={{ animationDelay: '2.5s' }} />
        <div className="orb orb-blue   w-[300px] h-[300px] top-[40%] right-[30%]      opacity-25 animate-breathe" style={{ animationDelay: '1.2s' }} />
      </div>

      <Header />

      <div
        className="w-full overflow-y-auto overflow-x-hidden scrollbar-hide scroll-smooth relative z-10"
        style={{ height: '100dvh' }}
      >
      <main className="max-w-2xl mx-auto px-4 pt-28 pb-8 animate-fade-in">

        {/* Hero */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-5">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(219,39,119,0.3))' }}
            >
              {/* WhatsApp icon */}
              <svg className="h-8 w-8 text-brand-accent" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3 leading-tight">
            Fale Conosco
          </h1>
          <p className="text-white/55 text-base leading-relaxed">
            Atendemos pelo WhatsApp. Resposta rápida, atendimento humano.
          </p>
        </div>

        {/* Main WhatsApp CTA */}
        <div className="glass-panel rounded-[2rem] p-8 md:p-10 text-center mb-6">
          {/* Pulse indicator */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-400" />
            </span>
            <span className="text-sm text-green-400 font-medium">Online agora</span>
          </div>

          <p className="text-white/60 text-sm mb-2">Número de atendimento</p>
          <p className="text-xl font-extrabold text-white mb-8">{WHATSAPP_NUMBER}</p>

          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary-glass w-full py-4 rounded-2xl text-base font-bold flex items-center justify-center gap-3"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Falar no WhatsApp
          </a>

          <p className="text-xs text-white/30 mt-4">
            Ao clicar, você será redirecionado para o WhatsApp
          </p>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          <div className="glass-card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl glass flex items-center justify-center shrink-0">
                <svg className="h-4 w-4 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-sm font-bold text-white">Horário de Atendimento</p>
            </div>
            <p className="text-sm text-white/55 leading-relaxed">
              Segunda a sexta<br />
              <span className="text-white/80 font-semibold">09h às 18h</span>
            </p>
          </div>

          <div className="glass-card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl glass flex items-center justify-center shrink-0">
                <svg className="h-4 w-4 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <p className="text-sm font-bold text-white">Tempo de Resposta</p>
            </div>
            <p className="text-sm text-white/55 leading-relaxed">
              Geralmente em<br />
              <span className="text-white/80 font-semibold">até 2 horas</span>
            </p>
          </div>
        </div>

        {/* Assuntos comuns */}
        <div className="glass-card p-6 mb-10">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/35 mb-4">
            Podemos ajudar com
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              'Dúvidas sobre planos e preços',
              'Problemas técnicos na plataforma',
              'Cancelamento ou reembolso',
              'Como usar o diagnóstico IA',
              'Sugestão de funcionalidade',
              'Parceria ou revenda',
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2.5 text-sm text-white/55">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-accent shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>

        {/* Legal links */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center text-center">
          <Link to="/privacidade" className="btn-glass text-xs px-5 py-2.5 rounded-xl">
            Política de Privacidade
          </Link>
          <Link to="/termos" className="btn-glass text-xs px-5 py-2.5 rounded-xl">
            Termos de Uso
          </Link>
        </div>
      </main>

      <Footer />
      </div>
    </div>
  );
};

export default ContatoPage;
