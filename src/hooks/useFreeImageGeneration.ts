import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlanLimits } from './usePlanLimits';

export const FREE_IMAGE_LIMIT = 2;

const getStorageKey = (userId: string) => {
  const now = new Date();
  return `img_gen_${userId}_${now.getFullYear()}_${now.getMonth()}`;
};

export interface FreeImageGeneration {
  usedCount: number;
  remaining: number;
  canGenerate: boolean;
  isSubscribed: boolean;
  recordGeneration: () => void;
}

export function useFreeImageGeneration(): FreeImageGeneration {
  const { user } = useAuth();
  const { plan, status } = usePlanLimits();
  const isSubscribed = plan !== 'free' && status === 'active';
  const [usedCount, setUsedCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const key = getStorageKey(user.id);
    const stored = localStorage.getItem(key);
    setUsedCount(stored ? parseInt(stored, 10) : 0);
  }, [user]);

  const recordGeneration = useCallback(() => {
    if (!user || isSubscribed) return;
    const key = getStorageKey(user.id);
    const newCount = usedCount + 1;
    localStorage.setItem(key, String(newCount));
    setUsedCount(newCount);
  }, [user, isSubscribed, usedCount]);

  const remaining = isSubscribed ? Infinity : Math.max(0, FREE_IMAGE_LIMIT - usedCount);
  const canGenerate = isSubscribed || usedCount < FREE_IMAGE_LIMIT;

  return { usedCount, remaining, canGenerate, isSubscribed, recordGeneration };
}
