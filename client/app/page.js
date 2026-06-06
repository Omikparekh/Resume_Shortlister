'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';

export default function HomePage() {
  const { hrUser, candidateUser } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (hrUser) router.replace('/dashboard');
    // Candidates are routed via /apply/[slug]
  }, [hrUser, router]);

  return (
    <div className="min-h-screen bg-[#0B132B] flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-teal-500 to-indigo-600 flex items-center justify-center mb-6">
          <svg className="w-9 h-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
        </div>
        <h1 className="text-3xl font-bold text-white mb-2">Resume Shortlister</h1>
        <p className="text-slate-400 mb-8">Enterprise B2B Hiring Platform</p>
        <div className="flex gap-4 justify-center">
          <a href="/auth" className="px-6 py-3 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-500 transition-colors">
            HR Login
          </a>
          <a href="/apply/demo-slug" className="px-6 py-3 rounded-xl border border-slate-700 text-slate-300 font-semibold hover:bg-slate-800 transition-colors">
            Candidate Portal
          </a>
        </div>
      </div>
    </div>
  );
}
