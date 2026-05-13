import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import LoginScreen from '../../components/LoginScreen';
import SplashScreen from '../../components/SplashScreen';

const LoginPage: React.FC = () => {
  const { user, isReady } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  // When a user logs in (email or Google OAuth), check if they need onboarding
  useEffect(() => {
    if (!user || checking) return;
    setChecking(true);

    const checkProfile = async () => {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .single();

        if (!data?.full_name) {
          navigate('/onboarding', { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      } catch {
        navigate('/dashboard', { replace: true });
      } finally {
        setChecking(false);
      }
    };

    checkProfile();
  }, [user, navigate, checking]);

  // Show loading while auth resolves or profile is being checked
  if (!isReady || (user && checking)) return <SplashScreen />;

  return <LoginScreen onLoginSuccess={() => {}} />;
};

export default LoginPage;
