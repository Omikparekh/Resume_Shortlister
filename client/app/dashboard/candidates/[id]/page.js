'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import HrShell from '@/components/shells/HrShell';
import { getCandidateDetails, scheduleInterview, getLiveDashboard } from '@/lib/api';

const scoreColor = (s) => !s ? 'text-slate-500' : s >= 75 ? 'text-teal-400' : s >= 55 ? 'text-yellow-400' : 'text-red-400';
const scoreRing = (s) => !s ? '#334155' : s >= 75 ? '#14b8a6' : s >= 55 ? '#eab308' : '#ef4444';
const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

function ScoreGauge({ score, label, color }) {
  const pct = score ?? 0;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-24 h-24">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 84 84">
          <circle cx="42" cy="42" r={r} fill="none" stroke="#1e293b" strokeWidth="8" />
          <circle cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="8"
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 1s ease' }} />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-extrabold text-white">{score ?? '—'}</span>
        </div>
      </div>
      <p className="text-xs text-slate-400 font-medium">{label}</p>
    </div>
  );
}

export default function CandidateDetailPage({ params }) {
  const { id } = params;
  const router = useRouter();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSchedule, setShowSchedule] = useState(false);
  const [schedForm, setSchedForm] = useState({ date: '', time: '', platform: '', notes: '' });
  const [scheduling, setScheduling] = useState(false);
  const [schedMsg, setSchedMsg] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getCandidateDetails(id);
        setCandidate(res.data.candidate || res.data);
      } catch (err) {
        console.error('[CandidateDetailPage]', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setScheduling(true);
    setSchedMsg('');
    try {
      await scheduleInterview({ applicationId: id, ...schedForm });
      setSchedMsg('✅ Interview scheduled successfully! Email sent to candidate.');
      setSchedForm({ date: '', time: '', platform: '', notes: '' });
      setShowSchedule(false);
    } catch {
      setSchedMsg('❌ Failed to schedule. Please try again.');
    } finally {
      setScheduling(false);
    }
  };

  if (loading) {
    return (
      <HrShell>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </HrShell>
    );
  }

  if (!candidate) {
    return (
      <HrShell>
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <p className="text-slate-400 mb-4">Candidate not found or access denied.</p>
          <button onClick={() => router.back()} className="text-teal-400 text-sm hover:underline">← Go Back</button>
        </div>
      </HrShell>
    );
  }

  const aiScore = candidate.aiScore;
  const aptScore = candidate.aptScore;
  const infractionLog = Array.isArray(candidate.infractionLog) ? candidate.infractionLog : [];

  return (
    <HrShell>
      {/* Back */}
      <button onClick={() => router.back()} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-6">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/>
        </svg>
        Back to Applications
      </button>

      {/* Profile header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 mb-6 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
            {initials(candidate.candidateName)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{candidate.candidateName}</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">{candidate.job?.jobTitle || 'Applied Role'}</p>
            <div className="flex flex-wrap gap-4 mt-2">
              {candidate.gmailId && (
                <a href={`mailto:${candidate.gmailId}`} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-teal-400 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                  {candidate.gmailId}
                </a>
              )}
              {candidate.phoneNo && (
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                  {candidate.phoneNo}
                </span>
              )}
              {candidate.githubUsername && (
                <a href={`https://github.com/${candidate.githubUsername}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-teal-400 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/></svg>
                  github.com/{candidate.githubUsername}
                </a>
              )}
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowSchedule(!showSchedule)}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 transition-all"
            >
              {showSchedule ? 'Cancel' : 'Schedule Interview'}
            </button>
          </div>
        </div>

        {/* Schedule form — inline */}
        {showSchedule && (
          <form onSubmit={handleSchedule} className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Schedule Interview</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Date</label>
                <input required type="date" value={schedForm.date} onChange={e => setSchedForm(p => ({...p, date: e.target.value}))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Time</label>
                <input required type="time" value={schedForm.time} onChange={e => setSchedForm(p => ({...p, time: e.target.value}))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Platform / Meeting Link</label>
                <input required type="text" placeholder="https://meet.google.com/…" value={schedForm.platform} onChange={e => setSchedForm(p => ({...p, platform: e.target.value}))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-teal-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Notes (optional)</label>
                <input type="text" value={schedForm.notes} onChange={e => setSchedForm(p => ({...p, notes: e.target.value}))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-teal-500 transition-colors" />
              </div>
            </div>
            <div className="flex items-center gap-3 mt-4">
              <button type="submit" disabled={scheduling}
                className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-500 disabled:opacity-60 transition-all">
                {scheduling ? 'Sending…' : 'Send Invite & Schedule'}
              </button>
              {schedMsg && <p className="text-sm text-slate-300">{schedMsg}</p>}
            </div>
          </form>
        )}
      </div>

      {/* Score Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col items-center gap-4 transition-colors">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Resume AI Score</p>
          <ScoreGauge score={aiScore} label="AI Match" color={scoreRing(aiScore)} />
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col items-center gap-4 transition-colors">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Aptitude Score</p>
          <ScoreGauge score={aptScore} label="Test Performance" color={scoreRing(aptScore)} />
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col items-center gap-4 transition-colors">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Proctoring</p>
          <div className="flex flex-col items-center gap-2">
            <div className={`text-4xl font-extrabold ${candidate.infractionCount > 0 ? 'text-yellow-400' : 'text-teal-400'}`}>
              {candidate.infractionCount ?? 0}
            </div>
            <p className="text-xs text-slate-400">{candidate.penaltyTriggered ? '⚠️ Penalty Triggered' : 'Infractions'}</p>
          </div>
        </div>
      </div>

      {/* AI Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-500 mb-4">Why This Candidate Matched</p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {candidate.whyMatched || 'AI analysis not yet available.'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-500 mb-4">Key Strengths</p>
          <ul className="space-y-2">
            {(candidate.strengths || []).length > 0 ? (candidate.strengths || []).map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                <svg className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                </svg>
                {s}
              </li>
            )) : <p className="text-sm text-slate-500">No strengths recorded yet.</p>}
          </ul>
        </div>

        {/* Red Flags */}
        {(candidate.redFlags || []).length > 0 && (
          <div className="rounded-2xl border border-red-900/30 bg-red-900/5 p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-red-400 mb-4">⚠️ Potential Concerns</p>
            <ul className="space-y-2">
              {candidate.redFlags.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-red-300">
                  <span className="w-1 h-1 rounded-full bg-red-400 mt-2 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* AI Interview Questions */}
        {(candidate.interviewQuestions || []).length > 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-500 dark:text-indigo-400 mb-4">AI-Suggested Interview Questions</p>
            <ol className="space-y-3">
              {candidate.interviewQuestions.map((q, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                  <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  {q}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Infraction Log */}
      {infractionLog.length > 0 && (
        <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/30 bg-white dark:bg-[#111827] p-6 mb-6 transition-colors">
          <p className="text-xs font-bold uppercase tracking-widest text-yellow-600 dark:text-yellow-400 mb-4">Proctoring Event Log</p>
          <div className="space-y-2">
            {infractionLog.map((log, i) => (
              <div key={i} className="flex items-center gap-3 text-sm border-b border-slate-800 pb-2 last:border-0">
                <span className="w-2 h-2 rounded-full bg-yellow-400 flex-shrink-0" />
                <span className="text-slate-300">{log.eventType || log.type || 'Event'}</span>
                {log.timestamp && (
                  <span className="ml-auto text-xs text-slate-500">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interview History */}
      {(candidate.interviews || []).length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-4">Interview History</p>
          <div className="space-y-3">
            {candidate.interviews.map((iv) => (
              <div key={iv.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{iv.date} at {iv.time}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{iv.platform}</p>
                </div>
                <span className="text-xs font-bold text-teal-400 bg-teal-400/10 px-3 py-1 rounded-full">{iv.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </HrShell>
  );
}
