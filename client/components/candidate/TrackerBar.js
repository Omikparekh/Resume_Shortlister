'use client';

export default function TrackerBar({ stages = [], currentStage = 0 }) {
  return (
    <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B132B] px-6 py-4 transition-colors duration-200">
      <div className="mx-auto max-w-4xl flex items-center justify-between">
        {stages.map((stage, idx) => {
          const completed = idx < currentStage;
          const active = idx === currentStage;

          return (
            <div key={stage} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-1">
                {/* Circle */}
                <div className={`relative w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-500
                  ${completed ? 'bg-teal-500 border-teal-500' : active ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20' : 'border-slate-300 dark:border-slate-700 bg-transparent'}`}>
                  {completed ? (
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/>
                    </svg>
                  ) : active ? (
                    <div className="w-3 h-3 rounded-full border-2 border-indigo-600 dark:border-indigo-400 border-t-transparent spin-ring" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700" />
                  )}
                </div>
                <span className={`text-xs font-medium whitespace-nowrap ${completed ? 'text-teal-600 dark:text-teal-400' : active ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}`}>
                  {stage}
                </span>
              </div>
              {/* Connector line */}
              {idx < stages.length - 1 && (
                <div className="flex-1 mx-2 h-px bg-slate-200 dark:bg-slate-800 relative overflow-hidden -mt-5">
                  {completed && <div className="absolute inset-0 bg-teal-500 step-line-fill" />}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
