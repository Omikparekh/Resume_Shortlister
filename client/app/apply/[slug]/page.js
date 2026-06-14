'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { getPublicJobConfig } from '@/lib/api';
import CandidateAuthGate from '@/components/auth/CandidateAuthGate';
import SupportWidget from '@/components/shared/SupportWidget';

export default function ApplyPage({ params }) {
  const { slug } = params;
  const { setJobConfig } = useApp();
  const router = useRouter();
  const [jobData, setJobData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dead, setDead] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await getPublicJobConfig(slug);
        setJobData(res.data);
        setJobConfig(res.data);
      } catch (err) {
        if (err.response?.status === 410) {
          setDead(true);
        } else {
          setErrorMsg(err.response?.data?.error || "Service Unavailable. Please try again later.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, [slug, setJobConfig]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] flex items-center justify-center transition-colors duration-200">
        <div className="w-10 h-10 rounded-full border-2 border-teal-500 border-t-transparent spin-ring" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] flex flex-col items-center justify-center p-4 transition-colors duration-200">
        <div className="max-w-md w-full rounded-2xl border border-yellow-200 dark:border-yellow-900/50 bg-yellow-50 dark:bg-yellow-900/10 p-10 text-center mb-6">
          <div className="w-16 h-16 mx-auto rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-yellow-600 dark:text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M12 3a9 9 0 110 18A9 9 0 0112 3z"/>
            </svg>
          </div>
          <h2 className="text-xl font-bold text-yellow-700 dark:text-yellow-400 mb-3">Connection Error</h2>
          <p className="text-slate-600 dark:text-slate-400">{errorMsg}</p>
        </div>
        <SupportWidget />
      </div>
    );
  }

  if (dead) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] flex items-center justify-center p-4 transition-colors duration-200">
        <div className="max-w-md w-full rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/10 p-10 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-red-700 dark:text-red-400 mb-3">Recruitment Line Terminated</h2>
          <p className="text-slate-600 dark:text-slate-400">This job campaign is no longer active. The application link has expired.</p>
        </div>
        <SupportWidget />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] flex flex-col items-center justify-center p-4 transition-colors duration-200">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Candidate Application Portal</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2">Powered by ResumeShortlister</p>
      </div>
      <CandidateAuthGate companyData={jobData} companySlug={slug} />
      <SupportWidget />
    </div>
  );
}
