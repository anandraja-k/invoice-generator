/**
 * Kicks off startup and reports when the app is ready to render.
 *
 * The work and its result live in `useBootstrapStore`; this hook only starts it.
 * Starting is idempotent, so a remount of the root will not reload everything.
 */

import { useEffect } from 'react';
import { useBootstrapStore } from '@/store/bootstrapStore';

export interface BootstrapState {
  ready: boolean;
  error: string | null;
  reseed: () => Promise<void>;
  resetAll: () => Promise<void>;
}

export function useAppBootstrap(): BootstrapState {
  const ready = useBootstrapStore((state) => state.ready);
  const error = useBootstrapStore((state) => state.error);
  const reseed = useBootstrapStore((state) => state.reseed);
  const resetAll = useBootstrapStore((state) => state.resetAll);

  useEffect(() => {
    void useBootstrapStore.getState().run();
  }, []);

  return { ready, error, reseed, resetAll };
}
