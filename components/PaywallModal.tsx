import React from 'react';
import { useNavigate } from 'react-router-dom';

interface PaywallModalProps {
  onClose: () => void;
  feature?: 'diagnosis' | 'image';
}

const CONTENT = {
  diagnosis: {
    title: 'Limite de Diagnósticos Atingido',
    limit: '5 diagnósticos por mês',
    sub: 'Assine um plano para continuar gerando diagnósticos e fórmulas ilimitadas com IA.',
  },
  image: {
    title: 'Limite de Geração de Imagens Atingido',
    limit: '2 gerações de imagem por mês',
    sub: 'Assine um plano para criar imagens ilimitadas com IA para o seu salão.',
  },
};

const PaywallModal: React.FC<PaywallModalProps> = ({ onClose, feature = 'diagnosis' }) => {
  const navigate = useNavigate();
  const content = CONTENT[feature];

  const handleSubscribe = () => {
    onClose();
    navigate('/plans');
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[60] flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-md rounded-[2rem] p-8 flex flex-col items-center text-center border border-white/12">

        {/* Icon */}
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mb-6"
          style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.35), rgba(219,39,119,0.35))' }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>

        {/* Title */}
        <h2 className="text-xl md:text-2xl font-extrabold text-white mb-2">
          {content.title}
        </h2>

        {/* Description */}
        <p className="text-sm md:text-base text-white/60 mb-2 leading-relaxed">
          Você atingiu o limite gratuito de{' '}
          <span className="text-white font-semibold">{content.limit}</span>.
        </p>
        <p className="text-sm text-white/50 mb-8 leading-relaxed">{content.sub}</p>

        {/* CTAs */}
        <button
          onClick={handleSubscribe}
          className="btn-primary-glass w-full py-3.5 rounded-xl text-sm font-bold mb-3"
        >
          Ver Planos e Assinar
        </button>

        <button
          onClick={onClose}
          className="btn-glass w-full py-3 rounded-xl text-sm text-white/60"
        >
          Fechar
        </button>
      </div>
    </div>
  );
};

export default PaywallModal;
