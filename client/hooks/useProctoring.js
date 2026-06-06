'use client';
import { useEffect, useRef, useState } from 'react';
import { logInfraction } from '@/lib/api';

export function useProctoring({ candidateId, onPenalty }) {
  const [infractions, setInfractions] = useState(0);
  const penaltyFired = useRef(false);

  useEffect(() => {
    const sendInfraction = async (eventType) => {
      try {
        const res = await logInfraction({ eventType, metricPayload: { timestamp: Date.now() } });
        if (res.status === 403) {
          if (!penaltyFired.current) {
            penaltyFired.current = true;
            onPenalty();
          }
        }
      } catch (e) {
        console.error('[Proctoring] Infraction sync failed', e);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setInfractions((p) => p + 1);
        sendInfraction('VISIBILITY_CHANGE');
      }
    };

    const handleBlur = () => {
      setInfractions((p) => p + 1);
      sendInfraction('BLUR');
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);

    // Enforce fullscreen on mount
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    };
  }, [onPenalty]);

  return { infractions };
}
