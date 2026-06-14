'use client';
import { useState, useEffect } from 'react';
import HrShell from '@/components/shells/HrShell';
import { getCriteria, saveCriteria } from '@/lib/api';

const defaultCriteria = { minAiScore: 75, minAptScore: 65, keywordDensity: 40, resumeWeight: 50, githubWeight: 20, keywordWeight: 20, experienceWeight: 10, aptitudeCutoff: 65, maxCandidates: 200 };

export default function AIScreeningCriteria() {
  const [form, setForm] = useState(defaultCriteria);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const fetchCriteria = async () => {
      try {
        const res = await getCriteria();
        if (res.data.criteria) {
          // ensure no nulls overwrite defaults
          const c = res.data.criteria;
          setForm({
            minAiScore: c.minAiScore ?? 75,
            minAptScore: c.minAptScore ?? 65,
            keywordDensity: c.keywordDensity ?? 40,
            resumeWeight: c.resumeWeight ?? 50,
            githubWeight: c.githubWeight ?? 20,
            keywordWeight: c.keywordWeight ?? 20,
            experienceWeight: c.experienceWeight ?? 10,
            aptitudeCutoff: c.aptitudeCutoff ?? 65,
            maxCandidates: c.maxCandidates ?? 200,
          });
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCriteria();
  }, []);

  const total = form.resumeWeight + form.githubWeight + form.keywordWeight + form.experienceWeight;

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveCriteria(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => setForm(defaultCriteria);
  const set = (k) => (e) => setForm(p => ({ ...p, [k]: Number(e.target.value) }));

  if (loading) return <HrShell><div className="text-slate-400">Loading criteria config...</div></HrShell>;

  return (
    <HrShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Screening Criteria</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Configure how the AI evaluates and ranks incoming resumes</p>
      </div>

      <div className="max-w-3xl space-y-6">
        {/* Privacy notice */}
        <div className="flex items-start gap-3 rounded-xl border border-indigo-800/30 bg-indigo-900/10 p-4">
          <svg className="w-5 h-5 text-indigo-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
          <p className="text-sm text-indigo-300">Criteria explicitly masked from candidate-facing portals to prevent heuristic gaming.</p>
        </div>

        {/* Score Thresholds */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
          <div className="flex items-center gap-2 mb-1">
            <svg className="w-5 h-5 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Score Thresholds</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-500 mb-6">Candidates scoring below these thresholds are automatically rejected</p>
          <div className="grid grid-cols-3 gap-5">
            {[
              { label: 'Min AI Resume Score', sub: 'Out of 100 — below this = rejected', key: 'minAiScore', suffix: '/100' },
              { label: 'Min Aptitude Score', sub: 'Out of 100 — below this = eliminated', key: 'minAptScore', suffix: '/100' },
              { label: 'Keyword Match Density', sub: 'Min % of target keywords present', key: 'keywordDensity', suffix: '%' },
            ].map(({ label, sub, key, suffix }) => (
              <div key={key}>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-600 mb-3">{sub}</p>
                <div className="relative flex items-center">
                  <input type="number" min="0" max="100" value={form[key]} onChange={set(key)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-lg font-bold text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 pr-14 transition-colors"/>
                  <span className="absolute right-4 text-slate-500 dark:text-slate-500 text-sm">{suffix}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Scoring Weights */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">AI Scoring Weights</h2>
          <p className="text-xs text-slate-500 dark:text-slate-500 mb-6">Total must equal 100% — determines how each dimension contributes to the AI score
            <span className={`ml-2 font-bold ${total === 100 ? 'text-teal-600 dark:text-teal-400' : 'text-red-500 dark:text-red-400'}`}>(Current: {total}%)</span>
          </p>
          <div className="grid grid-cols-2 gap-5">
            {[
              { label: 'Resume Content', sub: 'Skills, experience, projects', key: 'resumeWeight' },
              { label: 'GitHub Profile', sub: 'Repos, contributions, stars', key: 'githubWeight' },
              { label: 'Keyword Match', sub: 'Target keyword density', key: 'keywordWeight' },
              { label: 'Experience Years', sub: 'Years vs minimum required', key: 'experienceWeight' },
            ].map(({ label, sub, key }) => (
              <div key={key}>
                <div className="flex justify-between mb-1">
                  <div>
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-600">{sub}</p>
                  </div>
                </div>
                <div className="relative flex items-center mt-2">
                  <input type="number" min="0" max="100" value={form[key]} onChange={set(key)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-xl font-bold text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 pr-10 transition-colors"/>
                  <span className="absolute right-4 text-slate-500 dark:text-slate-500 text-sm">%</span>
                </div>
                <div className="mt-2 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${form[key]}%` }}/>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pipeline Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">Pipeline Controls</h2>
          <p className="text-xs text-slate-500 dark:text-slate-500 mb-6">Capacity and cutoff settings per job posting</p>
          <div className="grid grid-cols-2 gap-5">
            {[
              { label: 'Aptitude Passing Cutoff', sub: 'Minimum score to be forwarded to HR finalist pool', key: 'aptitudeCutoff', suffix: '/100' },
              { label: 'Max Candidates Per Job', sub: 'Cap on total applicants before pipeline pauses', key: 'maxCandidates', suffix: '' },
            ].map(({ label, sub, key, suffix }) => (
              <div key={key}>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-600 mb-3">{sub}</p>
                <div className="relative flex items-center">
                  <input type="number" value={form[key]} onChange={set(key)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-xl font-bold text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 pr-14 transition-colors"/>
                  {suffix && <span className="absolute right-4 text-slate-500 dark:text-slate-500 text-sm">{suffix}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <button onClick={handleReset} className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            Reset Defaults
          </button>
          <button onClick={handleSave} disabled={total !== 100 || saving}
            className={`flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition-all
              ${total === 100 ? 'bg-teal-600 hover:bg-teal-500' : 'bg-slate-300 dark:bg-slate-700 opacity-50 cursor-not-allowed'}`}>
            {saved ? (
              <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>Saved!</>
            ) : saving ? (
              'Saving...'
            ) : (
              <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>Save Criteria</>
            )}
          </button>
        </div>
      </div>
    </HrShell>
  );
}
