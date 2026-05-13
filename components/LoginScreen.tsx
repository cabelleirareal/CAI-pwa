import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '../src/lib/supabase';
import { loginSchema, signupSchema, type LoginInput } from '../src/lib/validation';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = isLogin ? loginSchema : signupSchema;

  const { register, handleSubmit, formState: { errors }, reset } = useForm<LoginInput>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
  });

  const onSubmit = async (data: LoginInput) => {
    setLoading(true);
    setServerError(null);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword(data);
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp(data);
        if (error) throw error;
        alert('Verifique seu e-mail para confirmar o cadastro!');
      }
      onLoginSuccess();
    } catch (err: any) {
      const msg = err?.message || 'Ocorreu um erro na autenticação.';
      setServerError(
        msg.includes('Invalid login') ? 'E-mail ou senha incorretos.' :
        msg.includes('already registered') ? 'Este e-mail já está cadastrado.' :
        msg
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setServerError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/login` },
      });
      if (error) throw error;
    } catch (err: any) {
      setServerError(err.message || 'Erro ao entrar com Google.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(v => !v);
    setServerError(null);
    reset();
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full flex items-center justify-center overflow-hidden font-sans"
      style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
    >
      {/* Ambient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb orb-purple w-[700px] h-[700px] top-[-25%] left-[-20%] opacity-60 animate-breathe" />
        <div className="orb orb-pink   w-[600px] h-[600px] bottom-[-25%] right-[-20%] opacity-50 animate-breathe" style={{ animationDelay: '3s' }} />
        <div className="orb orb-blue   w-[300px] h-[300px] top-[50%] left-[55%] opacity-30 animate-breathe" style={{ animationDelay: '1.5s' }} />
      </div>

      {/* Card */}
      <div className="relative z-10 w-full max-w-md p-5 animate-fade-in">
        <div className="glass-panel rounded-[2rem] p-8 md:p-10">

          {/* Logo */}
          <div className="text-center mb-8 flex flex-col items-center">
            <div className="relative mb-5">
              <div className="absolute inset-0 bg-brand-purple/30 rounded-2xl blur-xl" />
              <img
                src="https://i.postimg.cc/L4Yf79sr/Captura-de-Tela-2026-03-16-a-s-00-02-04.png"
                alt="Cabelleira.IA Logo"
                className="relative w-24 h-24 object-contain rounded-2xl border border-white/10 shadow-xl"
                referrerPolicy="no-referrer"
              />
            </div>
            <h2 className="text-2xl font-extrabold text-white mb-1">
              Cabelleira<span className="text-brand-accent">.IA</span>
            </h2>
            <p className="text-white/45 text-sm">
              {isLogin ? 'Bem-vindo de volta, Expert!' : 'Junte-se à revolução da colorimetria.'}
            </p>
          </div>

          {/* Google SSO */}
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 btn-glass rounded-xl py-3 px-4 mb-5 disabled:opacity-50"
          >
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
            </svg>
            <span className="text-white text-sm font-semibold">Entrar com Google</span>
          </button>

          {/* Divider */}
          <div className="relative mb-5">
            <div className="divider-glass" />
            <div className="relative flex justify-center -mt-2.5">
              <span className="px-3 text-white/35 text-xs">ou continue com email</span>
            </div>
          </div>

          {/* Server Error */}
          {serverError && (
            <div className="mb-4 p-3 rounded-xl text-xs text-center border border-red-500/30 bg-red-500/15 text-red-200">
              {serverError}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
            {/* Email */}
            <div className="space-y-1">
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-white/35 group-focus-within:text-brand-accent transition-colors" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  type="email"
                  placeholder="Seu melhor email"
                  {...register('email')}
                  className={`input-glass w-full rounded-xl py-3.5 pl-11 pr-4 text-sm ${errors.email ? 'border-red-500/50' : ''}`}
                />
              </div>
              {errors.email && (
                <p className="text-red-400 text-[10px] px-1">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1">
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="h-4 w-4 text-white/35 group-focus-within:text-brand-accent transition-colors" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type="password"
                  placeholder="Sua senha secreta"
                  {...register('password')}
                  className={`input-glass w-full rounded-xl py-3.5 pl-11 pr-4 text-sm ${errors.password ? 'border-red-500/50' : ''}`}
                />
              </div>
              {errors.password && (
                <p className="text-red-400 text-[10px] px-1">{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary-glass w-full py-3.5 rounded-xl text-sm flex items-center justify-center mt-1"
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                isLogin ? 'Entrar no App' : 'Criar Conta Grátis'
              )}
            </button>
          </form>

          {/* Toggle */}
          <div className="mt-5 text-center">
            <button
              onClick={toggleMode}
              className="text-white/50 hover:text-white text-sm font-medium transition-colors"
            >
              {isLogin ? (
                <>Não tem conta? <span className="text-brand-accent underline underline-offset-4">Cadastre-se</span></>
              ) : (
                <>Já é membro? <span className="text-brand-accent underline underline-offset-4">Faça Login</span></>
              )}
            </button>
          </div>
        </div>

        <div className="mt-6 text-center flex justify-center gap-6 text-xs text-white/25">
          <a href="#" className="hover:text-white/50 transition-colors">Termos</a>
          <a href="#" className="hover:text-white/50 transition-colors">Privacidade</a>
          <a href="#" className="hover:text-white/50 transition-colors">Ajuda</a>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
