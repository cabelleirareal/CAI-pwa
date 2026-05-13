import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './src/context/AuthContext';
import { ToastProvider } from './src/components/Toast';
import AuthGuard from './src/components/AuthGuard';
import ErrorBoundary from './src/components/ErrorBoundary';
import SplashScreen from './components/SplashScreen';

// Lazy-load pages
const DashboardPage    = React.lazy(() => import('./src/pages/DashboardPage'));
const HistoricoPage    = React.lazy(() => import('./src/pages/HistoricoPage'));
const AjudaPage        = React.lazy(() => import('./src/pages/AjudaPage'));
const LoginPage        = React.lazy(() => import('./src/pages/LoginPage'));
const SignupPage       = React.lazy(() => import('./src/pages/SignupPage'));
const OnboardingPage   = React.lazy(() => import('./src/pages/OnboardingPage'));
const SetupPage        = React.lazy(() => import('./src/pages/SetupPage'));
const CancelPage       = React.lazy(() => import('./src/pages/CancelPage'));
const PlansPage        = React.lazy(() => import('./src/pages/PlansPage'));
const ProfilePage      = React.lazy(() => import('./src/pages/ProfilePage'));
const ClientsPage      = React.lazy(() => import('./src/pages/ClientsPage'));
const SuccessPage      = React.lazy(() => import('./src/pages/SuccessPage'));
const LandingPage      = React.lazy(() => import('./components/LandingPage'));
const PrivacidadePage  = React.lazy(() => import('./src/pages/PrivacidadePage'));
const TermosPage       = React.lazy(() => import('./src/pages/TermosPage'));
const ContatoPage      = React.lazy(() => import('./src/pages/ContatoPage'));

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  if (showSplash) return <SplashScreen />;

  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <React.Suspense fallback={<SplashScreen />}>
            <Routes>
              {/* Public */}
              <Route path="/"        element={<LandingPage />} />
              <Route path="/login"   element={<LoginPage />} />
              <Route path="/signup"  element={<SignupPage />} />

              {/* Onboarding & Setup — protected */}
              <Route path="/onboarding" element={
                <AuthGuard><OnboardingPage /></AuthGuard>
              } />
              <Route path="/setup" element={
                <AuthGuard><SetupPage /></AuthGuard>
              } />

              {/* Protected app */}
              <Route path="/dashboard" element={
                <AuthGuard><DashboardPage /></AuthGuard>
              } />
              <Route path="/historico" element={
                <AuthGuard><HistoricoPage /></AuthGuard>
              } />
              <Route path="/ajuda" element={
                <AuthGuard><AjudaPage /></AuthGuard>
              } />
              <Route path="/plans" element={
                <AuthGuard><PlansPage /></AuthGuard>
              } />
              <Route path="/profile" element={
                <AuthGuard><ProfilePage /></AuthGuard>
              } />
              <Route path="/clients" element={
                <AuthGuard><ClientsPage /></AuthGuard>
              } />
              <Route path="/cancel" element={
                <AuthGuard><CancelPage /></AuthGuard>
              } />

              {/* Payment redirects */}
              <Route path="/success" element={
                <AuthGuard><SuccessPage /></AuthGuard>
              } />

              {/* Public legal & support */}
              <Route path="/privacidade" element={<PrivacidadePage />} />
              <Route path="/termos"      element={<TermosPage />} />
              <Route path="/contato"     element={<ContatoPage />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </React.Suspense>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
};

export default App;
