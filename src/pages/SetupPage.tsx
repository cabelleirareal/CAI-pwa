import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';

interface SetupTask {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  action?: () => void;
  actionLabel?: string;
  alwaysDone?: boolean;
}

const CheckIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
  </svg>
);

const SetupPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [completed, setCompleted] = useState<Record<string, boolean>>({
    account: true,
    analysis: false,
    profile: false,
    client: false,
    chat: false,
  });
  const [profileName, setProfileName] = useState('');
  const [celebrating, setCelebrating] = useState(false);

  // Load persisted state
  useEffect(() => {
    if (!user) return;

    const analysisDone = localStorage.getItem('onboarding_analysis_done');
    const chatDone = localStorage.getItem(`setup_chat_${user.id}`);
    const clientDone = localStorage.getItem(`setup_client_${user.id}`);

    // Check profile from DB
    supabase
      .from('profiles')
      .select('full_name, salon_name')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        const profileComplete = !!(data?.full_name && data?.salon_name);
        setProfileName(data?.full_name ?? '');
        setCompleted({
          account: true,
          analysis: !!analysisDone,
          profile: profileComplete,
          client: !!clientDone,
          chat: !!chatDone,
        });
      });
  }, [user]);

  const completedCount = Object.values(completed).filter(Boolean).length;
  const totalTasks = 5;
  // Start at 40% (account + analysis already done after onboarding)
  const baseProgress = 40;
  const remainingProgress = 60;
  const extraProgress = Math.round((completedCount - 2) / 3 * remainingProgress);
  const progress = Math.min(100, baseProgress + Math.max(0, extraProgress));

  const tasks: SetupTask[] = [
    {
      id: 'account',
      label: 'Conta criada',
      description: 'Sua conta está ativa e segura.',
      alwaysDone: true,
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
    },
    {
      id: 'analysis',
      label: 'Primeiro diagnóstico realizado',
      description: 'Você já viu a IA em ação.',
      alwaysDone: false,
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      ),
      action: () => navigate('/dashboard'),
      actionLabel: 'Fazer diagnóstico',
    },
    {
      id: 'profile',
      label: 'Complete seu perfil',
      description: 'Nome, salão, cidade e telefone.',
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      ),
      action: () => navigate('/profile'),
      actionLabel: 'Editar perfil',
    },
    {
      id: 'client',
      label: 'Adicione uma cliente',
      description: 'Comece a organizar seu CRM.',
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      action: () => {
        if (user) localStorage.setItem(`setup_client_${user.id}`, 'true');
        navigate('/clients');
      },
      actionLabel: 'Ir para Clientes',
    },
    {
      id: 'chat',
      label: 'Explore o assistente IA',
      description: 'Tire dúvidas de colorimetria em tempo real.',
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
      action: () => {
        if (user) localStorage.setItem(`setup_chat_${user.id}`, 'true');
        setCompleted(prev => ({ ...prev, chat: true }));
      },
      actionLabel: 'Marcar como feito',
    },
  ];

  const allDone = completedCount >= totalTasks;

  const handleFinish = () => {
    setCelebrating(true);
    setTimeout(() => navigate('/dashboard'), 1800);
  };

  return (
    <div
      className="relative w-full h-full overflow-y-auto overflow-x-hidden scrollbar-hide font-sans"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb orb-purple w-[600px] h-[600px] top-[-20%] left-[-15%] opacity-55 animate-breathe" />
        <div className="orb orb-pink   w-[500px] h-[500px] bottom-[-20%] right-[-15%] opacity-45 animate-breathe" style={{ animationDelay: '2s' }} />
      </div>

      {/* Celebration overlay */}
      {celebrating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center animate-fade-in">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-2xl font-extrabold text-white mb-2">Painel configurado!</h2>
            <p className="text-white/60 text-sm">Indo para o seu painel...</p>
          </div>
        </div>
      )}

      <main className="relative z-10 max-w-lg mx-auto px-4 pt-16 pb-20">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 badge-glass px-4 py-1.5 rounded-full text-brand-accent text-xs font-bold mb-4">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            Configure seu espaço
          </div>
          <h1 className="text-3xl font-extrabold text-white mb-2">
            {profileName ? `Olá, ${profileName.split(' ')[0]}!` : 'Quase pronto!'}
          </h1>
          <p className="text-white/50 text-sm">Complete as etapas abaixo para aproveitar o máximo da plataforma.</p>
        </div>

        {/* Progress bar — starts at 40% */}
        <div className="glass-card p-5 mb-6">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-white/60 uppercase tracking-wider">Seu progresso</span>
            <span className="text-sm font-extrabold text-brand-accent">{progress}%</span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #7C3AED, #DB2777)' }}
              initial={{ width: '40%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <div className="mt-2 text-xs text-white/35 text-right">
            {completedCount} de {totalTasks} etapas concluídas
          </div>
        </div>

        {/* Tasks */}
        <div className="space-y-3">
          {tasks.map(task => {
            const isDone = completed[task.id] || task.alwaysDone;
            return (
              <div
                key={task.id}
                className={`glass-card p-4 flex items-center gap-4 transition-all duration-300 ${isDone ? 'opacity-70' : 'hover:border-brand-purple/30'}`}
              >
                {/* Status indicator */}
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                  isDone
                    ? 'bg-brand-purple/30 text-brand-accent'
                    : 'glass text-white/30'
                }`}>
                  {isDone ? <CheckIcon /> : task.icon}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-bold ${isDone ? 'text-white/50 line-through' : 'text-white'}`}>
                    {task.label}
                  </p>
                  <p className="text-xs text-white/35 mt-0.5">{task.description}</p>
                </div>

                {/* Action */}
                {!isDone && task.action && (
                  <button
                    onClick={task.action}
                    className="btn-glass text-xs px-3 py-2 rounded-xl shrink-0 text-brand-accent border-brand-purple/20 hover:border-brand-purple/40"
                  >
                    {task.actionLabel}
                  </button>
                )}
                {isDone && (
                  <div className="w-6 h-6 rounded-full bg-brand-purple/20 border border-brand-purple/40 flex items-center justify-center shrink-0">
                    <svg className="w-3 h-3 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Finish / Skip */}
        <div className="mt-8 space-y-3">
          {allDone ? (
            <button
              onClick={handleFinish}
              className="btn-primary-glass w-full py-4 rounded-2xl text-base font-bold flex items-center justify-center gap-2"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              Ir para meu painel!
            </button>
          ) : (
            <button
              onClick={handleFinish}
              className="btn-primary-glass w-full py-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
            >
              Continuar para o Painel →
            </button>
          )}

          <Link
            to="/dashboard"
            className="block w-full text-center py-2 text-xs text-white/30 hover:text-white/50 transition-colors"
          >
            Configurar depois
          </Link>
        </div>
      </main>
    </div>
  );
};

export default SetupPage;
