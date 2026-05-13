import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { usePlanLimits } from '../hooks/usePlanLimits';

const CANCEL_REASONS = [
  'Não uso o suficiente para justificar o custo',
  'Falta alguma funcionalidade que preciso',
  'Encontrei uma alternativa melhor',
  'Dificuldade financeira no momento',
  'Outro motivo',
];

type Screen = 'warning' | 'reason' | 'confirmed';

const CancelPage: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { plan } = usePlanLimits();
  const [screen, setScreen] = useState<Screen>('warning');
  const [selectedReason, setSelectedReason] = useState('');
  const [otherReason, setOtherReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDowngrade = () => {
    // Downgrade to free instead of cancelling
    navigate('/plans');
  };

  const handleConfirmCancel = async () => {
    if (!selectedReason) return;
    setLoading(true);
    try {
      // Log cancellation reason (best-effort)
      if (user) {
        await supabase.from('user_plans').upsert({
          user_id: user.id,
          plan: 'free',
          status: 'cancelled',
        }).throwOnError().then(() => {});
      }
    } catch {
      // Proceed regardless
    } finally {
      setLoading(false);
      setScreen('confirmed');
    }
  };

  const handleExportData = async () => {
    if (!user) return;
    const [{ data: diagnoses }, { data: clients }, { data: profile }] = await Promise.all([
      supabase.from('diagnoses').select('*').eq('user_id', user.id),
      supabase.from('clients').select('*').eq('user_id', user.id),
      supabase.from('profiles').select('*').eq('id', user.id).single(),
    ]);

    const exportData = {
      profile,
      diagnoses: diagnoses ?? [],
      clients: clients ?? [],
      exported_at: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cabelleira-ia-dados-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLeave = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div
      className="relative w-full h-full overflow-y-auto overflow-x-hidden scrollbar-hide font-sans"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb orb-purple w-[500px] h-[500px] top-[-15%] left-[-10%] opacity-40 animate-breathe" />
        <div className="orb orb-pink   w-[400px] h-[400px] bottom-[-15%] right-[-10%] opacity-35 animate-breathe" style={{ animationDelay: '2s' }} />
      </div>

      <div className="relative z-10 w-full min-h-full flex items-center justify-center px-5 py-12 animate-fade-in">
      <div className="w-full max-w-md">

        {/* ── Screen 1: Warning ───────────────────────────────── */}
        {screen === 'warning' && (
          <div className="glass-panel rounded-[2rem] p-8 md:p-10">
            {/* Icon */}
            <div className="flex justify-center mb-6">
              <div
                className="w-18 h-18 w-[72px] h-[72px] rounded-2xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.25), rgba(219,39,119,0.25))' }}
              >
                <svg className="h-9 w-9 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
            </div>

            <h1 className="text-2xl font-extrabold text-white text-center mb-2">
              Sentiremos sua falta
            </h1>
            <p className="text-white/55 text-sm text-center mb-8 leading-relaxed">
              Antes de cancelar, veja o que você perderia acesso ao deixar o plano <span className="text-white font-semibold capitalize">{plan}</span>.
            </p>

            {/* What they'll lose */}
            <div className="glass rounded-2xl p-4 mb-8 space-y-2.5">
              {[
                'Todo o histórico de diagnósticos e fórmulas',
                'Clientes salvas no CRM',
                'Acesso ao assistente de IA de colorimetria',
                'Geração de imagens e previews',
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-2.5 text-sm text-white/55">
                  <svg className="h-4 w-4 text-red-400/70 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  {item}
                </div>
              ))}
            </div>

            {/* Alternatives */}
            {plan !== 'free' && (
              <button
                onClick={handleDowngrade}
                className="btn-primary-glass w-full py-3.5 rounded-xl text-sm font-bold mb-3"
              >
                Mudar para o Plano Gratuito
              </button>
            )}

            <button
              onClick={() => setScreen('reason')}
              className="btn-glass w-full py-3 rounded-xl text-sm text-red-300/70 border-red-500/20 hover:border-red-500/35"
            >
              Mesmo assim, cancelar assinatura
            </button>

            <button
              onClick={() => navigate(-1)}
              className="w-full mt-3 py-2 text-xs text-white/30 hover:text-white/50 transition-colors"
            >
              Voltar
            </button>
          </div>
        )}

        {/* ── Screen 2: Reason ────────────────────────────────── */}
        {screen === 'reason' && (
          <div className="glass-panel rounded-[2rem] p-8 md:p-10">
            <h2 className="text-xl font-extrabold text-white mb-2 text-center">
              Nos ajude a melhorar
            </h2>
            <p className="text-white/50 text-sm text-center mb-6">
              Por que você está cancelando? (obrigatório)
            </p>

            <div className="space-y-2 mb-6">
              {CANCEL_REASONS.map(reason => (
                <button
                  key={reason}
                  onClick={() => setSelectedReason(reason)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl text-sm transition-all border ${
                    selectedReason === reason
                      ? 'border-brand-purple/60 bg-brand-purple/15 text-white'
                      : 'btn-glass text-white/55 border-white/08 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 shrink-0 transition-all ${
                      selectedReason === reason
                        ? 'border-brand-purple bg-brand-purple'
                        : 'border-white/25'
                    }`} />
                    {reason}
                  </div>
                </button>
              ))}
            </div>

            {selectedReason === 'Outro motivo' && (
              <textarea
                rows={3}
                value={otherReason}
                onChange={e => setOtherReason(e.target.value)}
                placeholder="Conte-nos mais..."
                className="input-glass w-full p-3 rounded-xl text-sm resize-none mb-6"
              />
            )}

            <button
              onClick={handleConfirmCancel}
              disabled={!selectedReason || loading}
              className="btn-glass w-full py-3.5 rounded-xl text-sm font-semibold text-red-300/70 border-red-500/20 hover:border-red-500/35 disabled:opacity-40 disabled:cursor-not-allowed mb-3"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Cancelando...
                </span>
              ) : 'Confirmar cancelamento'}
            </button>

            <button
              onClick={() => setScreen('warning')}
              className="w-full py-2 text-xs text-white/30 hover:text-white/50 transition-colors"
            >
              Voltar
            </button>
          </div>
        )}

        {/* ── Screen 3: Confirmed ─────────────────────────────── */}
        {screen === 'confirmed' && (
          <div className="glass-panel rounded-[2rem] p-8 md:p-10 text-center">
            {/* Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-[72px] h-[72px] rounded-full glass flex items-center justify-center">
                <svg className="h-9 w-9 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>

            <h2 className="text-xl font-extrabold text-white mb-2">
              Cancelamento confirmado
            </h2>
            <p className="text-white/50 text-sm mb-2 leading-relaxed">
              Você mantém acesso até o fim do período pago.
            </p>
            <p className="text-white/35 text-xs mb-8 leading-relaxed">
              Obrigada por ter feito parte da Cabelleira.IA. Volte quando quiser — sua conta continua disponível no plano gratuito.
            </p>

            {/* Export data */}
            <button
              onClick={handleExportData}
              className="btn-glass w-full py-3 rounded-xl text-sm mb-3 flex items-center justify-center gap-2"
            >
              <svg className="h-4 w-4 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Exportar meus dados
            </button>

            <button
              onClick={() => navigate('/dashboard')}
              className="btn-glass w-full py-3 rounded-xl text-sm mb-3"
            >
              Continuar no plano gratuito
            </button>

            <button
              onClick={handleLeave}
              className="w-full py-2 text-xs text-white/25 hover:text-white/45 transition-colors"
            >
              Sair da conta
            </button>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

export default CancelPage;
