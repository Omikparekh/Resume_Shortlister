'use client';
import { useRouter, usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import SupportWidget from '@/components/shared/SupportWidget';
import TrackerBar from '@/components/candidate/TrackerBar';

const STAGES = ['Registered', 'Resume', 'AI Screen', 'Aptitude', 'Review', 'Outcome'];

const phaseToStage = {
  REGISTRATION: 0, RESUME: 1, AI_SCREENING: 2, APTITUDE: 3, REVIEW: 4, OUTCOME: 5
};

export default function CandidateShell({ children, companyBranding = {}, profileName = 'Alex Rivera', currentStage = 0, statusLabel = '' }) {
  const router = useRouter();
  const { logoutCandidate, theme, toggleTheme } = useApp();

  const pathname = usePathname();

  const handleExit = () => {
    logoutCandidate();
    // Extract slug from /apply/[slug]/portal if present
    const match = pathname.match(/^\/apply\/([^/]+)/);
    if (match) {
      router.push(`/apply/${match[1]}`);
    } else {
      router.push('/');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] text-slate-900 dark:text-slate-100 font-sans selection:bg-teal-500/30 transition-colors duration-200">
      {/* Header */}
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B132B]/90 px-6 backdrop-blur-md transition-colors duration-200">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
          </div>
          <span className="text-sm font-bold text-slate-900 dark:text-white">ResumeShortlister</span>
          <div className="hidden sm:flex items-center gap-3 ml-2">
            <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300 text-xs font-bold">
              {(companyBranding.companyName || 'T').charAt(0)}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">{companyBranding.companyName || 'TechCorp Inc.'}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{companyBranding.jobTitle || 'Senior Full Stack Developer'}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {statusLabel && (
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 px-3 py-1">
              <span className="w-2 h-2 rounded-full bg-teal-500 dark:bg-teal-400 animate-pulse" />
              <span className="text-xs text-slate-600 dark:text-slate-300">{statusLabel}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-teal-100 dark:bg-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400 font-bold text-xs">
              {profileName.split(' ').map(n => n[0]).join('')}
            </div>
            <span className="text-sm font-semibold text-slate-900 dark:text-white hidden sm:block">{profileName}</span>
          </div>
          <button onClick={toggleTheme} className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors" aria-label="Toggle Theme">
            {theme === 'dark' ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
            )}
          </button>
          <button onClick={handleExit} className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300 transition-colors">Exit</button>
        </div>
      </header>

      {/* Step Tracker */}
      <TrackerBar stages={STAGES} currentStage={currentStage} />

      {/* Content */}
      <main className="mx-auto max-w-4xl px-4 py-10">{children}</main>

      <SupportWidget />
    </div>
  );
}
