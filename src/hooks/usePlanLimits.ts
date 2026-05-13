import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export type PlanName = 'free' | 'pro' | 'enterprise';

export interface PlanLimits {
  plan: PlanName;
  status: string;
  diagnoses_per_month: number;
  content_per_month: number;
  clients: number;
  history_days: number;
  isLoading: boolean;
}

const DEFAULT_FREE: Omit<PlanLimits, 'isLoading'> = {
  plan: 'free',
  status: 'active',
  diagnoses_per_month: 5,
  content_per_month: 10,
  clients: 3,
  history_days: 30,
};

export function usePlanLimits(): PlanLimits {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['plan-limits', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_plan_limits', { p_user_id: user!.id });
      if (error || !data) return DEFAULT_FREE;
      return {
        plan:                (data.plan               ?? 'free')   as PlanName,
        status:              (data.status             ?? 'active') as string,
        diagnoses_per_month: (data.diagnoses_per_month ?? 5)       as number,
        content_per_month:   (data.content_per_month   ?? 10)      as number,
        clients:             (data.clients              ?? 3)       as number,
        history_days:        (data.history_days         ?? 30)      as number,
      };
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,   // 5 min — plano raramente muda durante a sessão
    gcTime:    10 * 60 * 1000,  // 10 min cache
    placeholderData: DEFAULT_FREE,
  });

  if (!user) {
    return { ...DEFAULT_FREE, isLoading: false };
  }

  return { ...(data ?? DEFAULT_FREE), isLoading };
}
