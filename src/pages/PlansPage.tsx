import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Header from '../../components/Header';
import { abacatepayService, PLANS } from '../services/abacatepayService';

const PlansPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    if (!user) { navigate('/login'); return; }
    setLoading(planId);
    setError(null);
    try {
      // Extract user data
      const userId = user.id;
      const customerEmail = user.email || '';
      const customerName = (user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'Cliente').split('@')[0];

      const { checkoutUrl } = await abacatepayService.createCheckout({
        plan: planId as 'pro' | 'enterprise',
        userId,
        customerName,
        customerEmail,
      });

      window.location.href = checkoutUrl;
    } catch (err: any) {
      setError(err.message || 'Erro ao iniciar checkout.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      className="w-full h-full font-sans overflow-hidden relative"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[500px] h-[500px] top-[-10%] left-[-10%] opacity-50" />
        <div className="orb orb-pink   w-[400px] h-[400px] bottom-[-10%] right-[-5%]  opacity-40" />
      </div>

      <Header />

      <div
        id="app-main"
        className="w-full overflow-y-auto overflow-x-hidden scrollbar-hide scroll-smooth relative z-10"
        style={{ height: '100dvh' }}
      >
      <main className="max-w-5xl mx-auto px-4 pt-28 pb-20">
        {/* Title */}
        <div className="text-center mb-14">
          <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-3">
            Escolha seu <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-accent to-brand-pink">Plano</span>
          </h1>
          <p className="text-white/45 text-sm md:text-base">Pagamentos via PIX · Sem fidelidade</p>
        </div>

        {error && (
          <div className="mb-8 p-4 rounded-2xl border border-red-500/30 bg-red-500/15 text-red-200 text-sm text-center max-w-md mx-auto">
            {error}
          </div>
        )}

        {/* Plan cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map(plan => (
            <div
              key={plan.id}
              className={`glass-card p-7 flex flex-col ${plan.featured ? 'border-brand-purple/50 shadow-[0_0_40px_rgba(124,58,237,0.2)]' : ''}`}
            >
              {plan.featured && (
                <div className="badge-glass text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-4 self-start">
                  Mais Popular
                </div>
              )}

              <h2 className="text-xl font-extrabold text-white mb-1">{plan.name}</h2>
              <div className="text-3xl font-extrabold text-white mb-1">
                R$ {plan.price}
                <span className="text-sm font-normal text-white/40">/mês</span>
              </div>
              <p className="text-white/40 text-xs mb-6">{plan.description}</p>

              <ul className="space-y-2.5 mb-8 flex-1">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm text-white/70">
                    <svg className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => plan.price === '0' ? navigate('/') : handleSubscribe(plan.id)}
                disabled={loading === plan.id}
                className={`w-full py-3.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                  plan.featured ? 'btn-primary-glass' : 'btn-glass'
                }`}
              >
                {loading === plan.id ? (
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : plan.price === '0' ? 'Usar Grátis' : 'Assinar via PIX'}
              </button>
            </div>
          ))}
        </div>

        <p className="text-center text-white/25 text-xs mt-10">
          Pagamentos processados por AbacatePay (PicPay) · CNPJ protegido
        </p>
      </main>
      </div>
    </div>
  );
};

export default PlansPage;
