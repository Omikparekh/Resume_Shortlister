'use client';
import { useState, useEffect } from 'react';
import { getCandidateStatus } from '@/lib/api';
import AssessmentSecurityEngine from '@/components/security/AssessmentSecurityEngine';

const STEPS = [
  'Parsing resume content & extracting entities',
  'Matching skills against job requirements',
  'Evaluating experience depth vs minimum criteria',
  'Running keyword density analysis',
  'Assessing project quality & technical depth',
  'Computing final AI match score & ranking',
];

export default function Phase3_AIScreening({ onPass, onFail }) {
  const [activeStep, setActiveStep] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let interval;
    const pollResult = async () => {
      try {
        const res = await getCandidateStatus();
        const candidate = res.data.candidate;
        
        // Simulate progressive AI steps visually
        interval = setInterval(() => {
          setActiveStep(prev => {
            if (prev >= STEPS.length - 1) {
              clearInterval(interval);
              setTimeout(() => {
                if (candidate.currentPhase !== 'CLOSED' && candidate.aiScore !== null) {
                  onPass();
                } else {
                  setFailed(true);
                  setTimeout(() => onFail(candidate), 3000); // Give user 3s to read the fail message
                }
              }, 1200);
              return prev;
            }
            return prev + 1;
          });
        }, 800);
      } catch (err) {
        console.error(err);
        setFailed(true);
        setTimeout(() => onFail({}), 3000);
      }
    };
    pollResult();
    
    return () => clearInterval(interval);
  }, [onPass, onFail]);

  if (failed) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 text-center animate-in fade-in zoom-in duration-500 transition-colors duration-200">
        <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-4">Threshold Not Met</h2>
        <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Based on the AI semantic analysis of your resume against the core requirements for this role, we will not be moving forward with your application at this time.
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-500 mt-6">Redirecting...</p>
      </div>
    );
  }

  return (
    <AssessmentSecurityEngine isActive={!failed} onPenaltyFired={() => {
      setFailed(true);
      setTimeout(onFail, 3000);
    }}>
      <div className="max-w-xl mx-auto py-8 animate-in fade-in slide-in-from-bottom-8 duration-700 transition-colors duration-200">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-teal-50 dark:bg-teal-500/20 mb-6 relative">
          <div className="absolute inset-0 rounded-full border-2 border-teal-200 dark:border-teal-500/30 border-t-teal-500 dark:border-t-teal-400 animate-spin"/>
          <svg className="w-8 h-8 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">AI Context Engine Processing</h2>
        <p className="text-slate-500 dark:text-slate-400">Please wait while our proprietary AI analyzes your credentials.</p>
      </div>

      <div className="space-y-4">
        {STEPS.map((step, i) => {
          const isActive = i === activeStep;
          const isDone = i < activeStep;
          return (
            <div key={i} className={`flex items-center gap-4 rounded-xl border p-4 transition-all duration-500
              ${isActive ? 'border-teal-300 dark:border-teal-500/50 bg-teal-50 dark:bg-teal-500/10 scale-105 shadow-lg shadow-teal-100 dark:shadow-teal-900/20' : 
                isDone ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 opacity-60' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] opacity-40'}`}>
              
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-colors
                ${isActive ? 'bg-teal-500 dark:bg-teal-500 text-white' : isDone ? 'bg-indigo-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>
                {isDone ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
                ) : (
                  <span className="text-xs font-bold">{i + 1}</span>
                )}
              </div>
              <p className={`text-sm font-medium ${isActive ? 'text-teal-700 dark:text-teal-300' : isDone ? 'text-slate-700 dark:text-slate-300' : 'text-slate-500 dark:text-slate-500'}`}>
                {step}
              </p>
              {isActive && (
                <div className="ml-auto w-4 h-4 border-2 border-teal-200 dark:border-teal-500/30 border-t-teal-500 dark:border-t-teal-400 rounded-full animate-spin"/>
              )}
            </div>
          );
        })}
        </div>
      </div>
    </AssessmentSecurityEngine>
  );
}
