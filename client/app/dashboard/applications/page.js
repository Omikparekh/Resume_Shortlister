'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import HrShell from '@/components/shells/HrShell';
import { getApplications } from '@/lib/api';

import { useApp } from '@/context/AppContext';

// ── CSV Export ──────────────────────────────────────────────────────────────
const downloadCSV = (rows, filename) => {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map(row =>
      headers.map(h => {
        const val = row[h] ?? '';
        return typeof val === 'string' && (val.includes(',') || val.includes('"'))
          ? `"${val.replace(/"/g, '""')}"`
          : val;
      }).join(','))
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const phaseConfig = {
  APPLIED: {
    label: 'Applied',
    badge: 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30',
    dot: 'bg-blue-500 dark:bg-blue-400',
    col: 'border-t-blue-500',
  },
  SCREENING_CLEARED: {
    label: 'Shortlisted',
    badge: 'bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-500/30',
    dot: 'bg-teal-500 dark:bg-teal-400',
    col: 'border-t-teal-500',
  },
  CLOSED: {
    label: 'Closed',
    badge: 'bg-slate-100 dark:bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-500/30',
    dot: 'bg-slate-400 dark:bg-slate-500',
    col: 'border-t-slate-300 dark:border-t-slate-600',
  },
};

const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
const scoreColor = (s) => !s ? 'text-slate-500' : s >= 75 ? 'text-teal-600 dark:text-teal-400' : s >= 55 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-500 dark:text-red-400';

export default function ApplicationsDashboard() {
  const router = useRouter();
  const { globalRefreshKey } = useApp();
  const [applications, setApplications] = useState({ APPLIED: [], SCREENING_CLEARED: [], CLOSED: [] });
  const [allApps, setAllApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activePhase, setActivePhase] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    const fetchApps = async () => {
      setLoading(true);
      try {
        const res = await getApplications(
          activePhase === 'ALL' ? undefined : activePhase,
          search || undefined
        );
        setApplications(res.data.grouped);
        setAllApps(res.data.applications || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchApps();
  }, [activePhase, search, globalRefreshKey]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handleExportCSV = () => {
    const rows = allApps.map(app => ({
      Candidate: app.candidate?.candidateName || '',
      Email: app.candidate?.gmailId || '',
      Phone: app.candidate?.phoneNo || '',
      Role: app.job?.jobTitle || '',
      Phase: app.currentPhase || '',
      'AI Score': app.aiScore ?? '',
      'Apt Score': app.aptScore ?? '',
      Infractions: app.infractionCount ?? 0,
      'Applied On': new Date(app.createdAt).toLocaleDateString('en-IN'),
    }));
    downloadCSV(rows, `applications_${new Date().toISOString().slice(0,10)}.csv`);
  };

  const phases = activePhase === 'ALL'
    ? ['APPLIED', 'SCREENING_CLEARED', 'CLOSED']
    : [activePhase];

  const totalCount = Object.values(applications).reduce((s, a) => s + a.length, 0);

  return (
    <HrShell>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Applications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{totalCount} total candidates across all stages</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportCSV}
            disabled={allApps.length === 0}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Export CSV
          </button>
          <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Search candidates…"
              className="pl-9 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-500 w-52 transition-colors"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 text-sm font-semibold text-white hover:bg-teal-500 transition-all">
            Search
          </button>
          </form>
        </div>
      </div>

      {/* Phase filter tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['ALL', 'APPLIED', 'SCREENING_CLEARED', 'CLOSED'].map(p => (
          <button
            key={p}
            onClick={() => setActivePhase(p)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
              activePhase === p
                ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/40'
                : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {p === 'ALL' ? 'All Stages' : phaseConfig[p].label}
            {p !== 'ALL' && (
              <span className="ml-2 text-xs opacity-70">{applications[p]?.length || 0}</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className={`grid gap-6 ${activePhase === 'ALL' ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {phases.map(phase => (
            <div key={phase}>
              {/* Column header */}
              <div className={`flex items-center gap-2 mb-4 pb-3 border-b-2 ${phaseConfig[phase].col} border-slate-200 dark:border-slate-800`}>
                <span className={`w-2 h-2 rounded-full ${phaseConfig[phase].dot}`} />
                <h2 className="font-semibold text-slate-900 dark:text-white text-sm">{phaseConfig[phase].label}</h2>
                <span className="ml-auto text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                  {applications[phase]?.length || 0}
                </span>
              </div>

              {/* Cards */}
              <div className="space-y-3">
                {(applications[phase] || []).length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center transition-colors duration-200">
                    <p className="text-slate-400 dark:text-slate-500 text-sm">No candidates in this stage</p>
                  </div>
                ) : (
                  (applications[phase] || []).map(app => (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-all cursor-pointer group"
                      onClick={() => router.push(`/dashboard/candidates/${app.id}`)}
                    >
                      {/* Candidate header */}
                      <div className="flex items-start gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {initials(app.candidate?.candidateName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white text-sm truncate group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                            {app.candidate?.candidateName || 'Unknown'}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{app.job?.jobTitle || 'Role'}</p>
                        </div>
                        <svg className="w-4 h-4 text-slate-400 dark:text-slate-600 group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                        </svg>
                      </div>

                      {/* Score row */}
                      <div className="flex items-center gap-4 mb-3">
                        <div className="flex-1">
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">AI Score</p>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-teal-500 to-teal-400 dark:from-teal-600 dark:to-teal-400 rounded-full transition-all"
                                style={{ width: `${app.aiScore || 0}%` }}
                              />
                            </div>
                            <span className={`text-sm font-bold w-7 text-right ${scoreColor(app.aiScore)}`}>
                              {app.aiScore ?? '—'}
                            </span>
                          </div>
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Aptitude</p>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 dark:from-indigo-600 dark:to-indigo-400 rounded-full transition-all"
                                style={{ width: `${app.aptScore || 0}%` }}
                              />
                            </div>
                            <span className={`text-sm font-bold w-7 text-right ${scoreColor(app.aptScore)}`}>
                              {app.aptScore ?? '—'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-xs text-slate-500">
                          {new Date(app.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </span>
                        {app.infractionCount > 0 && (
                          <span className="flex items-center gap-1 text-xs text-yellow-400">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M12 3a9 9 0 110 18A9 9 0 0112 3z"/>
                            </svg>
                            {app.infractionCount} flag{app.infractionCount > 1 ? 's' : ''}
                          </span>
                        )}
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${phaseConfig[phase].badge}`}>
                          {phaseConfig[phase].label}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </HrShell>
  );
}
