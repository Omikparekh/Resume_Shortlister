'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import HrShell from '@/components/shells/HrShell';
import { getLiveDashboard } from '@/lib/api';

const initials = (name) => name?.split(' ').map(n => n[0]).join('') || '?';
const statusColor = { 'Interview Pending': 'text-yellow-400', 'Interview Scheduled': 'text-teal-400', 'Interview Completed': 'text-indigo-400' };

export default function ShortlistedFinalists() {
  const router = useRouter();
  const [expanded, setExpanded] = useState(null);
  const [finalists, setFinalists] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFinalists = async () => {
      try {
        const res = await getLiveDashboard();
        setFinalists(res.data.profiles);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchFinalists();
  }, []);

  return (
    <HrShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Shortlisted Finalists</h1>
        <div className="flex items-center gap-2 mt-1">
          <svg className="w-4 h-4 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
          <p className="text-sm text-slate-400">{finalists.length} candidates unlocked — cleared resume AI + aptitude threshold</p>
        </div>
      </div>

      {loading ? (
        <div className="text-slate-400">Loading finalists...</div>
      ) : (
        <div className="space-y-4">
          {finalists.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-800 bg-[#111827] overflow-hidden">
              {/* Row header */}
              <div className="flex items-center justify-between px-6 py-5 cursor-pointer hover:bg-slate-800/30 transition-colors"
                onClick={() => setExpanded(expanded === c.id ? null : c.id)}>
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {initials(c.candidateName)}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{c.candidateName}</p>
                    <p className="text-xs text-slate-400">{c.job?.jobTitle || 'Role'}</p>
                  </div>
                  <span className={`text-xs font-medium ${statusColor[c.status] || 'text-yellow-400'}`}>{c.status || 'Interview Pending'}</span>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">AI Score</p>
                    <p className="text-xl font-extrabold text-teal-400">{c.aiScore || '--'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Aptitude</p>
                    <p className="text-xl font-extrabold text-indigo-400">{c.aptScore || '--'}</p>
                  </div>
                  <button onClick={() => router.push('/dashboard/interviews')} className="rounded-xl bg-indigo-600/80 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-600 transition-all">
                    Schedule
                  </button>
                  <svg className={`w-5 h-5 text-slate-500 transition-transform ${expanded === c.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
                </div>
              </div>

            {/* Expanded detail */}
            {expanded === c.id && (
              <div className="border-t border-slate-800 px-6 py-6 space-y-6">
                {/* Contact row */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z', label: 'Gmail', value: c.gmailId },
                    { icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z', label: 'Phone', value: c.phoneNo },
                    { icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4', label: 'GitHub', value: `github.com/${c.githubUsername}` },
                  ].map(({ icon, label, value }) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl bg-slate-800/40 p-4">
                      <svg className="w-4 h-4 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon}/></svg>
                      <div>
                        <p className="text-xs text-slate-500">{label}</p>
                        <p className="text-sm text-white font-medium">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Analysis + strengths */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-500 mb-3">Why This Candidate Matched</p>
                    <p className="text-sm text-slate-300 leading-relaxed">{c.whyMatched || 'AI matching summary will appear here.'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-500 mb-3">Key Strengths</p>
                    <ul className="space-y-2">
                      {(c.strengths || []).map((s, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                          <svg className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg>
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* AI Interview Questions */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-500 mb-3">AI-Suggested Interview Questions</p>
                  <ol className="space-y-2">
                    {(c.interviewQuestions || []).map((q, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i+1}</span>
                        {q}
                      </li>
                    ))}
                  </ol>
                </div>
                <button className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                  Download Original Resume
                </button>
              </div>
            )}
          </div>
          ))}
        </div>
      )}
    </HrShell>
  );
}
