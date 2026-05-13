import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { usePlanLimits } from './usePlanLimits';

// Limite gratuito de 5 diagnósticos por mês (definido no banco de dados)
export const FREE_GENERATION_LIMIT = 5;

export interface FreeUsage {
  usedCount: number;
  remaining: number;
  canGenerate: boolean;
  isSubscribed: boolean;
  isLoading: boolean;
}

export function useFreeUsage(): FreeUsage {
  const { user } = useAuth();
  const { plan, status, isLoading: planLoading } = usePlanLimits();
  const [usedCount, setUsedCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const isSubscribed = plan !== 'free' && status === 'active';

  useEffect(() => {
    if (!user || planLoading) return;

    if (isSubscribed) {
      setIsLoading(false);
      return;
    }

    // Conta diagnósticos do mês atual para usuários free
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    supabase
      .from('diagnoses')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', startOfMonth.toISOString())
      .then(({ count }) => {
        setUsedCount(count ?? 0);
        setIsLoading(false);
      });
  }, [user, isSubscribed, planLoading]);

  const remaining = isSubscribed
    ? Infinity
    : Math.max(0, FREE_GENERATION_LIMIT - usedCount);

  const canGenerate = isSubscribed || usedCount < FREE_GENERATION_LIMIT;

  return { usedCount, remaining, canGenerate, isSubscribed, isLoading };
}
