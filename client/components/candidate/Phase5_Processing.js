'use client';
import { useState, useEffect } from 'react';

const STEPS = [
  { label: 'Aptitude test graded', delay: 800 },
  { label: 'Resume score finalised', delay: 1800 },
  { label: 'GitHub metrics evaluated', delay: 3200 },
  { label: 'Final ranking computed', delay: 4600 },
];

const STATUS_MESSAGES = [
  'Synchronising score data…',
  'Running rule-matching alignment checks…',
  'Comparing against candidate pool…',
  'Finalising application evaluation…',
];

export default function Phase5_Processing() {
  const [completedSteps, setCompletedSteps] = useState([]);
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    STEPS.forEach(({ label, delay }) => {
      setTimeout(() => setCompletedSteps(p => [...p, label]), delay);
    });
    const interval = setInterval(() => {
      setMsgIndex(p => (p + 1) % STATUS_MESSAGES.length);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center text-center">
      {/* Ring spinner */}
      <div className="relative w-32 h-32 mb-10 transition-colors duration-200">
        <div className="absolute inset-0 rounded-full border-4 border-slate-200 dark:border-slate-800" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-indigo-600 dark:border-t-indigo-500 border-r-teal-500 spin-ring" />
        <div className="absolute inset-4 rounded-full border-4 border-slate-200 dark:border-slate-800" />
        <div className="absolute inset-4 rounded-full border-4 border-transparent border-b-indigo-500 dark:border-b-indigo-400 animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }} />
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-8 h-8 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/>
          </svg>
        </div>
      </div>

      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Processing Your Results</h2>
      <p className="text-teal-600 dark:text-teal-400 font-medium mb-2 h-5 transition-all">{STATUS_MESSAGES[msgIndex]}</p>
      <p className="text-slate-600 dark:text-slate-400 text-sm mb-8 max-w-md">
        Our AI is evaluating your complete application — resume score, GitHub profile, and aptitude performance. This typically takes under 60 seconds.
      </p>

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-500 mb-10">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        Please keep this window open
      </div>

      {/* Checklist */}
      <div className="w-full max-w-xs space-y-3 text-left">
        {STEPS.map(({ label }) => {
          const done = completedSteps.includes(label);
          return (
            <div key={label} className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-500
                ${done ? 'bg-teal-50 dark:bg-teal-500/20' : 'bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700'}`}>
                {done && (
                  <svg className="w-3 h-3 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/>
                  </svg>
                )}
              </div>
              <span className={`text-sm transition-colors ${done ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400 dark:text-slate-600'}`}>{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
