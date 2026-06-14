'use client';
import { useState, useCallback } from 'react';
import { useProctoring } from '@/hooks/useProctoring';

export default function AssessmentSecurityEngine({ children, onPenaltyFired, isActive = true }) {
  const [penaltyLockout, setPenaltyLockout] = useState(false);

  const handlePenalty = useCallback(() => {
    setPenaltyLockout(true);
    if (onPenaltyFired) onPenaltyFired();
  }, [onPenaltyFired]);

  // Hook handles all proctoring event listeners and server sync
  const { infractions } = useProctoring({ onPenalty: isActive ? handlePenalty : () => {} });

  if (!isActive) return <>{children}</>;

  if (penaltyLockout) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-center p-6 animate-in fade-in zoom-in duration-500">
        <div className="max-w-md w-full rounded-2xl border border-red-900/50 bg-red-900/10 p-10 backdrop-blur-sm shadow-2xl shadow-red-900/20">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-900/30 flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-red-400 mb-3 tracking-tight">Security Lockout</h3>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Maximum proctoring infractions reached. Your session has been automatically locked and submitted due to policy violations.
          </p>
          <div className="rounded-lg bg-red-950/50 border border-red-900/30 p-3 flex flex-col items-start text-left">
            <span className="text-xs font-semibold text-red-400 mb-1">Violations Logged:</span>
            <ul className="text-xs text-red-300 space-y-1">
              <li>• Screen blur / Tab switching</li>
              <li>• Keyboard shortcuts / Copy-paste attempts</li>
              <li>• Fullscreen exit</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {infractions > 0 && (
        <div className="absolute -top-4 right-0 z-50 flex items-center gap-2 rounded-full bg-yellow-950/80 px-4 py-1.5 text-yellow-400 border border-yellow-700/50 shadow-lg animate-in slide-in-from-top-2 duration-300 backdrop-blur-md">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M12 3a9 9 0 110 18A9 9 0 0112 3z"/>
          </svg>
          <span className="text-xs font-bold uppercase tracking-wider">{infractions}/3 Security Warnings</span>
        </div>
      )}
      {children}
    </div>
  );
}
