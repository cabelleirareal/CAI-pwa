import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { usePlanLimits } from '../hooks/usePlanLimits';

const SuccessPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planLimits = usePlanLimits();
  const isCancelled = searchParams.get('cancelled') === 'true';
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { clearInterval(timer); navigate('/'); }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [navigate]);

  if (isCancelled) {
    return (
      <div
        className="min-h-[100dvh] flex items-center justify-center font-sans"
        style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
      >
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="orb orb-pink w-[500px] h-[500px] top-[-10%] right-[-10%] opacity-40" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 glass-card p-10 max-w-md w-full mx-4 text-center"
        >
          <div className="text-5xl mb-5">😔</div>
          <h1 className="text-2xl font-extrabold text-white mb-2">Pagamento Cancelado</h1>
          <p className="text-white/50 text-sm mb-8">Nenhuma cobrança foi realizada. Você pode tentar novamente quando quiser.</p>
          <div className="flex flex-col gap-3">
            <button onClick={() => navigate('/plans')} className="btn-primary-glass w-full py-3.5 rounded-xl text-sm font-bold">
              Ver Planos
            </button>
            <button onClick={() => navigate('/')} className="btn-glass w-full py-3 rounded-xl text-sm font-bold">
              Voltar ao Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className="min-h-[100dvh] flex items-center justify-center font-sans"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[600px] h-[600px] top-[-10%] left-[-10%] opacity-50" />
        <div className="orb orb-pink   w-[400px] h-[400px] bottom-[-10%] right-[-5%]  opacity-40" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 150, damping: 20 }}
        className="relative z-10 glass-card p-10 max-w-md w-full mx-4 text-center"
      >
        {/* Success icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
          className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500/30 to-brand-purple/30 border border-emerald-400/40 flex items-center justify-center mx-auto mb-6"
        >
          <svg className="w-10 h-10 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>

        <h1 className="text-2xl font-extrabold text-white mb-2">Pagamento Confirmado!</h1>
        <p className="text-white/50 text-sm mb-2">
          Seu plano foi ativado com sucesso.
        </p>

        {!planLimits.isLoading && planLimits.plan !== 'free' && (
          <div className="inline-block px-4 py-1.5 rounded-full border border-brand-purple/60 bg-brand-purple/15 text-brand-accent text-sm font-bold mb-6">
            Plano {planLimits.plan.charAt(0).toUpperCase() + planLimits.plan.slice(1)} Ativo
          </div>
        )}

        <div className="glass rounded-2xl p-4 mb-6 text-left space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/30 mb-2">Seus benefícios</p>
          {!planLimits.isLoading && (
            <>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                {planLimits.diagnoses_per_month <= 0 ? 'Diagnósticos ilimitados' : `${planLimits.diagnoses_per_month} diagnósticos/mês`}
              </div>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                {planLimits.clients <= 0 ? 'Clientes ilimitados' : `${planLimits.clients} clientes no CRM`}
              </div>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                {planLimits.history_days <= 0 ? 'Histórico ilimitado' : `Histórico por ${planLimits.history_days} dias`}
              </div>
            </>
          )}
        </div>

        <button onClick={() => navigate('/')} className="btn-primary-glass w-full py-3.5 rounded-xl text-sm font-bold">
          Ir para o Dashboard
        </button>
        <p className="text-white/25 text-xs mt-3">Redirecionando em {countdown}s…</p>
      </motion.div>
    </div>
  );
};

export default SuccessPage;
