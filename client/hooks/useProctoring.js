'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { logInfraction } from '@/lib/api';

export function useProctoring({ onPenalty }) {
  const [infractions, setInfractions] = useState(0);
  const penaltyFired = useRef(false);
  // Store the latest onPenalty in a ref so the effect never needs to re-run
  const onPenaltyRef = useRef(onPenalty);
  useEffect(() => { onPenaltyRef.current = onPenalty; }, [onPenalty]);

  useEffect(() => {
    const firePenalty = () => {
      if (!penaltyFired.current) {
        penaltyFired.current = true;
        onPenaltyRef.current?.();
      }
    };

    const sendInfraction = async (eventType) => {
      try {
        const res = await logInfraction({ eventType, metricPayload: { timestamp: Date.now() } });
        // Axios returns status in res.status (2xx responses reach here only)
        // 423 comes back as a rejected promise, handled in catch below
        if (res?.status === 423) firePenalty();
      } catch (e) {
        // Axios error: status in e.response.status
        if (e?.response?.status === 423) {
          firePenalty();
        } else {
          console.error('[Proctoring] Infraction sync failed', e);
        }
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

    const handleContextMenu = (e) => e.preventDefault();

    const handleCopyPaste = (e) => {
      e.preventDefault();
      setInfractions((p) => p + 1);
      sendInfraction('COPY_PASTE_ATTEMPT');
    };

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'p', 'f', 'r'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        setInfractions((p) => p + 1);
        sendInfraction('SHORTCUT_ATTEMPT');
      }
    };

    // Prevent right-click context menu
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('keydown', handleKeyDown);

    // Enforce fullscreen on mount
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('keydown', handleKeyDown);
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    };
  }, []); // Empty deps — uses ref for callback, so this runs exactly once

  return { infractions };
}

