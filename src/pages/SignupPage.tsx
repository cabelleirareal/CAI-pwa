import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';

/* ── Schemas ─────────────────────────────────────────────── */
const step1Schema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Mínimo de 6 caracteres'),
});

const step2Schema = z.object({
  full_name: z.string().min(2, 'Digite seu nome completo'),
  salon_name: z.string().min(2, 'Digite o nome do salão'),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;

/* ── Component ───────────────────────────────────────────── */
const SignupPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Se já estiver logado, vai pro dashboard
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div
      className="relative w-full h-full overflow-y-auto overflow-x-hidden scrollbar-hide font-sans"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Ambient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb orb-purple w-[700px] h-[700px] top-[-25%] left-[-20%] opacity-60 animate-breathe" />
        <div className="orb orb-pink   w-[600px] h-[600px] bottom-[-25%] right-[-20%] opacity-50 animate-breathe" style={{ animationDelay: '3s' }} />
        <div className="orb orb-blue   w-[300px] h-[300px] top-[50%] left-[55%] opacity-30 animate-breathe" style={{ animationDelay: '1.5s' }} />
      </div>

      <div className="relative z-10 w-full min-h-full flex items-center justify-center p-5 py-12 animate-fade-in">
      <div className="w-full max-w-md">
        <div className="glass-panel rounded-[2rem] p-8 md:p-10">

          {/* Logo */}
          <div className="text-center mb-8 flex flex-col items-center">
            <div className="relative mb-5">
              <div className="absolute inset-0 bg-brand-purple/30 rounded-2xl blur-xl" />
              <img
                src="https://i.postimg.cc/L4Yf79sr/Captura-de-Tela-2026-03-16-a-s-00-02-04.png"
                alt="Cabelleira.IA Logo"
                className="relative w-20 h-20 object-contain rounded-2xl border border-white/10 shadow-xl"
                referrerPolicy="no-referrer"
              />
            </div>
            <h2 className="text-2xl font-extrabold text-white mb-1">
              Cabelleira<span className="text-brand-accent">.IA</span>
            </h2>
            <p className="text-white/45 text-sm">Junte-se à revolução da colorimetria.</p>
          </div>

          {/* Stepper */}
          <div className="flex items-center gap-2 mb-8">
            {[1, 2].map(n => (
              <React.Fragment key={n}>
                <div className={`flex items-center gap-2 ${n < 2 ? 'flex-1' : ''}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    step === n
                      ? 'bg-brand-purple text-white shadow-lg shadow-brand-purple/40'
                      : step > n
                      ? 'bg-brand-purple/60 text-white'
                      : 'glass text-white/30'
                  }`}>
                    {step > n ? (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : n}
                  </div>
                  {n < 2 && <div className={`flex-1 h-px transition-all ${step > n ? 'bg-brand-purple/60' : 'bg-white/10'}`} />}
                </div>
              </React.Fragment>
            ))}
          </div>

          {serverError && (
            <div className="mb-4 p-3 rounded-xl text-xs text-center border border-red-500/30 bg-red-500/15 text-red-200">
              {serverError}
            </div>
          )}

          {step === 1 ? (
            <Step1Form
              loading={loading}
              setLoading={setLoading}
              setServerError={setServerError}
              onSuccess={() => setStep(2)}
            />
          ) : (
            <Step2Form
              loading={loading}
              setLoading={setLoading}
              setServerError={setServerError}
              onSuccess={() => navigate('/onboarding')}
            />
          )}

          <div className="mt-5 text-center">
            <span className="text-white/50 text-sm">
              Já tem conta?{' '}
              <Link to="/login" className="text-brand-accent underline underline-offset-4 hover:text-white transition-colors">
                Faça Login
              </Link>
            </span>
          </div>
        </div>

        <div className="mt-6 text-center flex justify-center gap-6 text-xs text-white/25">
          <a href="#" className="hover:text-white/50 transition-colors">Termos</a>
          <a href="#" className="hover:text-white/50 transition-colors">Privacidade</a>
        </div>
      </div>
      </div>
    </div>
  );
};

/* ── Step 1: Email + Senha ───────────────────────────────── */
const Step1Form: React.FC<{
  loading: boolean;
  setLoading: (v: boolean) => void;
  setServerError: (e: string | null) => void;
  onSuccess: () => void;
}> = ({ loading, setLoading, setServerError, onSuccess }) => {
  const { register, handleSubmit, formState: { errors } } = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    mode: 'onBlur',
  });

  const onSubmit = async (data: Step1Data) => {
    setLoading(true);
    setServerError(null);
    try {
      const { error } = await supabase.auth.signUp({ email: data.email, password: data.password });
      if (error) throw error;
      onSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar conta.';
      setServerError(
        msg.includes('already registered') ? 'Este e-mail já está cadastrado.' : msg
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setServerError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/login` },
      });
      if (error) throw error;
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Erro ao entrar com Google.');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-center text-white/60 text-sm font-medium mb-2">Passo 1 — Seus dados de acesso</p>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={loading}
        className="w-full flex items-center justify-center gap-3 btn-glass rounded-xl py-3 px-4 disabled:opacity-50"
      >
        <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
        </svg>
        <span className="text-white text-sm font-semibold">Continuar com Google</span>
      </button>

      <div className="relative">
        <div className="divider-glass" />
        <div className="relative flex justify-center -mt-2.5">
          <span className="px-3 text-white/35 text-xs">ou com e-mail</span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <div className="space-y-1">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-white/35 group-focus-within:text-brand-accent transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
              </svg>
            </div>
            <input
              type="email"
              placeholder="Seu melhor e-mail"
              {...register('email')}
              className={`input-glass w-full rounded-xl py-3.5 pl-11 pr-4 text-sm ${errors.email ? 'border-red-500/50' : ''}`}
            />
          </div>
          {errors.email && <p className="text-red-400 text-[10px] px-1">{errors.email.message}</p>}
        </div>

        <div className="space-y-1">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-4 w-4 text-white/35 group-focus-within:text-brand-accent transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <input
              type="password"
              placeholder="Crie uma senha (mín. 6 caracteres)"
              {...register('password')}
              className={`input-glass w-full rounded-xl py-3.5 pl-11 pr-4 text-sm ${errors.password ? 'border-red-500/50' : ''}`}
            />
          </div>
          {errors.password && <p className="text-red-400 text-[10px] px-1">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary-glass w-full py-3.5 rounded-xl text-sm flex items-center justify-center mt-1"
        >
          {loading ? (
            <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          ) : 'Continuar →'}
        </button>
      </form>
    </div>
  );
};

/* ── Step 2: Nome + Salão ────────────────────────────────── */
const Step2Form: React.FC<{
  loading: boolean;
  setLoading: (v: boolean) => void;
  setServerError: (e: string | null) => void;
  onSuccess: () => void;
}> = ({ loading, setLoading, setServerError, onSuccess }) => {
  const { register, handleSubmit, formState: { errors } } = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    mode: 'onBlur',
  });

  const onSubmit = async (data: Step2Data) => {
    setLoading(true);
    setServerError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não encontrado.');

      const { error } = await supabase
        .from('profiles')
        .upsert({ id: user.id, full_name: data.full_name, salon_name: data.salon_name });
      if (error) throw error;

      onSuccess();
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Erro ao salvar perfil.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <p className="text-center text-white/60 text-sm font-medium mb-2">Passo 2 — Seu perfil profissional</p>

      <div className="space-y-1">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
          Seu Nome Completo
        </label>
        <input
          type="text"
          placeholder="Ex: Ana Silva"
          {...register('full_name')}
          className={`input-glass w-full rounded-xl py-3.5 px-4 text-sm ${errors.full_name ? 'border-red-500/50' : ''}`}
        />
        {errors.full_name && <p className="text-red-400 text-[10px] px-1">{errors.full_name.message}</p>}
      </div>

      <div className="space-y-1">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-white/40 mb-1.5">
          Nome do Seu Salão
        </label>
        <input
          type="text"
          placeholder="Ex: Studio Ana Beauty"
          {...register('salon_name')}
          className={`input-glass w-full rounded-xl py-3.5 px-4 text-sm ${errors.salon_name ? 'border-red-500/50' : ''}`}
        />
        {errors.salon_name && <p className="text-red-400 text-[10px] px-1">{errors.salon_name.message}</p>}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-primary-glass w-full py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 mt-2"
      >
        {loading ? (
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        ) : (
          <>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            Criar Minha Conta Grátis
          </>
        )}
      </button>
    </form>
  );
};

export default SignupPage;
