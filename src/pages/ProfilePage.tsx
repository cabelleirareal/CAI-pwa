import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { usePlanLimits } from '../hooks/usePlanLimits';
import { useToast } from '../components/Toast';
import Header from '../../components/Header';
import BottomNav from '../../components/BottomNav';

interface Profile {
  full_name: string;
  salon_name: string;
  phone: string;
  city: string;
}

const PLAN_LABELS: Record<string, string> = {
  free: 'Free',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

const PLAN_COLORS: Record<string, string> = {
  free: 'border-white/20 text-white/60',
  pro: 'border-brand-purple/60 text-brand-accent bg-brand-purple/10',
  enterprise: 'border-brand-pink/60 text-brand-pink bg-brand-pink/10',
};

const ProfilePage: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const planLimits = usePlanLimits();
  const { success, error: showError } = useToast();

  const [profile, setProfile] = useState<Profile>({
    full_name: '',
    salon_name: '',
    phone: '',
    city: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('full_name, salon_name, phone, city')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data) setProfile(data);
        setLoading(false);
      });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, ...profile });
    setSaving(false);
    if (error) showError('Erro ao salvar perfil.');
    else success('Perfil salvo com sucesso!');
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const handleExportData = async () => {
    if (!user) return;
    const [{ data: diagnoses }, { data: clients }] = await Promise.all([
      supabase.from('diagnoses').select('*').eq('user_id', user.id),
      supabase.from('clients').select('*').eq('user_id', user.id),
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

  return (
    <div
      className="w-full h-full font-sans overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Orbs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="orb orb-purple w-[500px] h-[500px] top-[-10%] left-[-10%] opacity-50" />
        <div className="orb orb-pink   w-[400px] h-[400px] bottom-[-10%] right-[-5%]  opacity-40" />
      </div>

      <Header />

      <div
        className="w-full overflow-y-auto overflow-x-hidden scrollbar-hide scroll-smooth relative z-10 mb-20 md:mb-0"
        style={{ height: '100dvh' }}
      >
      <main className="max-w-3xl mx-auto px-4 pt-28 pb-10">
        {/* Title */}
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-white mb-1">Meu Perfil</h1>
          <p className="text-white/40 text-sm">Gerencie suas informações e plano</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left: Plan info */}
          <div className="md:col-span-1 space-y-5">
            {/* Plan badge */}
            <div className="glass-card p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/35 mb-3">Seu Plano</p>
              {planLimits.isLoading ? (
                <div className="skeleton-glass h-8 rounded-xl" />
              ) : (
                <>
                  <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold border ${PLAN_COLORS[planLimits.plan]}`}>
                    {PLAN_LABELS[planLimits.plan]}
                  </span>
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">Diagnósticos/mês</span>
                      <span className="text-white/80 font-bold">
                        {planLimits.diagnoses_per_month === 2147483647 ? '∞' : planLimits.diagnoses_per_month}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">Clientes CRM</span>
                      <span className="text-white/80 font-bold">
                        {planLimits.clients === 2147483647 ? '∞' : planLimits.clients}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">Histórico</span>
                      <span className="text-white/80 font-bold">
                        {planLimits.history_days === 2147483647 ? '∞' : `${planLimits.history_days}d`}
                      </span>
                    </div>
                  </div>
                  {planLimits.plan !== 'enterprise' && (
                    <button
                      onClick={() => navigate('/plans')}
                      className="btn-primary-glass w-full py-2.5 rounded-xl text-xs font-bold mt-4"
                    >
                      Fazer Upgrade
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Account info */}
            <div className="glass-card p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/35 mb-3">Conta</p>
              <p className="text-xs text-white/60 break-all">{user?.email}</p>
              <div className="divider-glass my-3" />
              <button
                onClick={handleExportData}
                className="btn-glass w-full py-2.5 rounded-xl text-xs font-bold mb-2 flex items-center justify-center gap-2"
              >
                <svg className="h-3.5 w-3.5 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Exportar meus dados
              </button>
              {planLimits.plan !== 'free' && (
                <button
                  onClick={() => navigate('/cancel')}
                  className="btn-glass w-full py-2.5 rounded-xl text-xs font-bold mb-2 text-red-300/60 border-red-500/15 hover:border-red-500/35"
                >
                  Cancelar assinatura
                </button>
              )}
              <button
                onClick={handleSignOut}
                className="btn-glass w-full py-2.5 rounded-xl text-xs font-bold text-red-300/80 border-red-500/20 hover:border-red-500/40"
              >
                Sair da Conta
              </button>
            </div>
          </div>

          {/* Right: Profile form */}
          <div className="md:col-span-2">
            <div className="glass-card p-6 md:p-8">
              <h2 className="text-lg font-bold text-white mb-6">Informações Profissionais</h2>

              {loading ? (
                <div className="space-y-4">
                  {[1,2,3,4].map(i => <div key={i} className="skeleton-glass h-12 rounded-xl" />)}
                </div>
              ) : (
                <form onSubmit={handleSave} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
                      Nome Completo
                    </label>
                    <input
                      type="text"
                      value={profile.full_name}
                      onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))}
                      className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                      placeholder="Ex: Ana Silva"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
                      Nome do Salão
                    </label>
                    <input
                      type="text"
                      value={profile.salon_name}
                      onChange={e => setProfile(p => ({ ...p, salon_name: e.target.value }))}
                      className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                      placeholder="Ex: Studio Ana Beauty"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
                        Telefone / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={profile.phone}
                        onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                        className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
                        Cidade
                      </label>
                      <input
                        type="text"
                        value={profile.city}
                        onChange={e => setProfile(p => ({ ...p, city: e.target.value }))}
                        className="input-glass w-full px-4 py-3 rounded-xl text-sm"
                        placeholder="São Paulo - SP"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary-glass w-full py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 mt-2"
                  >
                    {saving ? (
                      <>
                        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Salvando...
                      </>
                    ) : 'Salvar Perfil'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
      </div>

      <BottomNav />
    </div>
  );
};

export default ProfilePage;
