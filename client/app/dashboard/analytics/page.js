'use client';
import { useState, useEffect, useCallback } from 'react';
import HrShell from '@/components/shells/HrShell';
import { getAnalytics, getApplications } from '@/lib/api';
import dynamic from 'next/dynamic';

const FunnelChart = dynamic(() => import('@/components/analytics/LazyCharts').then(mod => mod.FunnelChart), { ssr: false, loading: () => <div className="h-48 flex items-center justify-center text-slate-500 text-sm">Loading Chart...</div> });
const PhasePieChart = dynamic(() => import('@/components/analytics/LazyCharts').then(mod => mod.PhasePieChart), { ssr: false, loading: () => <div className="h-48 flex items-center justify-center text-slate-500 text-sm">Loading Chart...</div> });
const TimelineAreaChart = dynamic(() => import('@/components/analytics/LazyCharts').then(mod => mod.TimelineAreaChart), { ssr: false, loading: () => <div className="h-48 flex items-center justify-center text-slate-500 text-sm">Loading Chart...</div> });

// ── Reusable sub-components ─────────────────────────────────────────────────
const Card = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200 ${className}`}>
    {children}
  </div>
);

const SectionTitle = ({ title, sub }) => (
  <div className="mb-5">
    <h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
    {sub && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{sub}</p>}
  </div>
);

const TOOLTIP_STYLE = {
  contentStyle: {
    background: '#1E293B',
    border: '1px solid #334155',
    borderRadius: '10px',
    color: '#F1F5F9',
    fontSize: '12px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
  },
  labelStyle: { color: '#94A3B8', fontWeight: 600 },
};

const FUNNEL_COLORS = ['#6366f1', '#818cf8', '#14b8a6', '#2dd4bf', '#34d399', '#94a3b8'];
const PIE_COLORS = ['#6366f1', '#14b8a6', '#f59e0b', '#ef4444', '#8b5cf6'];

// ── CSV Export helper ────────────────────────────────────────────────────────
const downloadCSV = (rows, filename) => {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map(row =>
      headers.map(h => {
        const val = row[h] ?? '';
        return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
      }).join(',')
    ),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

// ── Conversion Rate Bar ──────────────────────────────────────────────────────
const ConversionRow = ({ label, value, color = 'bg-teal-500' }) => (
  <div className="flex items-center gap-3">
    <span className="text-xs text-slate-500 dark:text-slate-400 w-36 flex-shrink-0">{label}</span>
    <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${value}%` }} />
    </div>
    <span className="text-xs font-bold text-slate-900 dark:text-white w-10 text-right">{value}%</span>
  </div>
);

import { useApp } from '@/context/AppContext';

// ── Main Page ────────────────────────────────────────────────────────────────
export default function AnalyticsDashboard() {
  const { globalRefreshKey } = useApp();
  const [data, setData] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsRes, appsRes] = await Promise.all([
        getAnalytics(),
        getApplications(),
      ]);
      setData(analyticsRes.data);
      setApplications(appsRes.data.applications || []);
    } catch (err) {
      console.error('[AnalyticsDashboard]', err);
    } finally {
      setLoading(false);
    }
  }, [globalRefreshKey]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleExportCSV = () => {
    setExporting(true);
    const rows = applications.map(app => ({
      Candidate: app.candidate?.candidateName || '',
      Email: app.candidate?.gmailId || '',
      Phone: app.candidate?.phoneNo || '',
      GitHub: app.candidate?.githubUsername || '',
      Role: app.job?.jobTitle || '',
      Phase: app.currentPhase || '',
      'AI Score': app.aiScore ?? '',
      'Apt Score': app.aptScore ?? '',
      Infractions: app.infractionCount ?? 0,
      'Penalty Triggered': app.penaltyTriggered ? 'Yes' : 'No',
      'Why Matched': app.whyMatched || '',
      'Applied On': new Date(app.createdAt).toLocaleDateString('en-IN'),
    }));
    downloadCSV(rows, `candidates_export_${new Date().toISOString().slice(0,10)}.csv`);
    setExporting(false);
  };

  const handleExportAnalyticsCSV = () => {
    if (!data?.perJob) return;
    const rows = data.perJob.map(j => ({
      'Job Title': j.jobTitle,
      'Total Applications': j.applications,
      'Avg AI Score': j.avgAiScore,
      'Avg Apt Score': j.avgAptScore,
    }));
    downloadCSV(rows, `analytics_per_job_${new Date().toISOString().slice(0,10)}.csv`);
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

  const f = data?.funnel || {};
  const rates = data?.conversionRates || {};
  const avgs = data?.averages || {};
  const perJob = data?.perJob || [];
  const timeline = data?.timeline || [];

  // Funnel bar data
  const funnelChartData = [
    { name: 'Applied', value: f.total || 0 },
    { name: 'AI Scored', value: f.aiScored || 0 },
    { name: 'AI Passed', value: f.aiPassed || 0 },
    { name: 'Apt Taken', value: f.aptTaken || 0 },
    { name: 'Cleared', value: f.cleared || 0 },
    { name: 'Closed', value: f.closed || 0 },
  ];

  // Phase distribution pie
  const phaseData = [
    { name: 'Applied', value: (f.total || 0) - (f.cleared || 0) - (f.closed || 0) },
    { name: 'Shortlisted', value: f.cleared || 0 },
    { name: 'Closed', value: f.closed || 0 },
  ].filter(d => d.value > 0);

  return (
    <HrShell>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Hiring metrics, conversion rates & pipeline insights</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleExportCSV}
            disabled={exporting || applications.length === 0}
            className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Export Candidates CSV
          </button>
          <button
            onClick={handleExportAnalyticsCSV}
            disabled={perJob.length === 0}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-40 transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
            </svg>
            Export Analytics CSV
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {funnelChartData.map((item, i) => (
          <Card key={item.name} className="text-center p-4">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">{item.name}</p>
            <p className="text-3xl font-extrabold" style={{ color: FUNNEL_COLORS[i] }}>
              {item.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Score Averages */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card>
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Avg AI Score</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-extrabold text-teal-600 dark:text-teal-400">{avgs.aiScore || 0}</span>
            <span className="text-slate-500 dark:text-slate-500 text-sm mb-1">/100</span>
          </div>
          <div className="mt-3 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-teal-500 to-teal-400 dark:from-teal-600 dark:to-teal-400 rounded-full" style={{ width: `${avgs.aiScore || 0}%` }} />
          </div>
        </Card>
        <Card>
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Avg Aptitude Score</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-extrabold text-indigo-600 dark:text-indigo-400">{avgs.aptScore || 0}</span>
            <span className="text-slate-500 dark:text-slate-500 text-sm mb-1">/100</span>
          </div>
          <div className="mt-3 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 dark:from-indigo-600 dark:to-indigo-400 rounded-full" style={{ width: `${avgs.aptScore || 0}%` }} />
          </div>
        </Card>
      </div>

      {/* Funnel + Pie Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Funnel Bar Chart */}
        <Card className="lg:col-span-2">
          <SectionTitle title="Hiring Funnel" sub="Candidate drop-off at each stage" />
          <FunnelChart data={funnelChartData} colors={FUNNEL_COLORS} tooltipStyle={TOOLTIP_STYLE} />
        </Card>

        {/* Phase Pie */}
        <Card>
          <SectionTitle title="Phase Distribution" sub="Current pipeline breakdown" />
          {phaseData.length > 0 ? (
            <PhasePieChart data={phaseData} colors={PIE_COLORS} tooltipStyle={TOOLTIP_STYLE} />
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-slate-500 text-sm">No data yet</p>
            </div>
          )}
        </Card>
      </div>

      {/* Conversion Rates + Timeline Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Conversion Rates */}
        <Card>
          <SectionTitle title="Conversion Rates" sub="Stage-by-stage pass-through %" />
          <div className="space-y-4">
            <ConversionRow label="Apply → AI Scored" value={rates.applyToAiScore || 0} color="bg-indigo-500" />
            <ConversionRow label="AI Scored → Passed" value={rates.aiScoreToPass || 0} color="bg-indigo-400" />
            <ConversionRow label="AI Pass → Apt Taken" value={rates.aiPassToApt || 0} color="bg-teal-500" />
            <ConversionRow label="Apt → Cleared" value={rates.aptToCleared || 0} color="bg-teal-400" />
            <ConversionRow label="Infraction Rate" value={rates.infractions || 0} color="bg-yellow-500" />
          </div>
        </Card>

        {/* Applications Over Time */}
        <Card>
          <SectionTitle title="Applications Over Time" sub="Last 30 days" />
          {timeline.length > 0 ? (
            <TimelineAreaChart data={timeline} tooltipStyle={TOOLTIP_STYLE} />
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-slate-500 text-sm">No applications in the last 30 days</p>
            </div>
          )}
        </Card>
      </div>

      {/* Per-Job Breakdown */}
      {perJob.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-5">
            <SectionTitle title="Per-Job Breakdown" sub="Applications and scores by role" />
            <button onClick={handleExportAnalyticsCSV} className="text-xs text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors">
              Export CSV ↓
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="pb-3 text-left text-xs font-bold uppercase tracking-widest text-slate-500">Role</th>
                  <th className="pb-3 text-right text-xs font-bold uppercase tracking-widest text-slate-500">Applications</th>
                  <th className="pb-3 text-right text-xs font-bold uppercase tracking-widest text-slate-500">Avg AI Score</th>
                  <th className="pb-3 text-right text-xs font-bold uppercase tracking-widest text-slate-500">Avg Apt Score</th>
                  <th className="pb-3 text-right text-xs font-bold uppercase tracking-widest text-slate-500">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {perJob.map(job => {
                  const quality = Math.round((job.avgAiScore + job.avgAptScore) / 2);
                  return (
                    <tr key={job.jobId} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 font-medium text-slate-900 dark:text-white">{job.jobTitle}</td>
                      <td className="py-3 text-right text-slate-600 dark:text-slate-300">{job.applications}</td>
                      <td className={`py-3 text-right font-bold ${job.avgAiScore >= 75 ? 'text-teal-600 dark:text-teal-400' : job.avgAiScore >= 55 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-500 dark:text-red-400'}`}>
                        {job.avgAiScore}
                      </td>
                      <td className={`py-3 text-right font-bold ${job.avgAptScore >= 65 ? 'text-indigo-600 dark:text-indigo-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
                        {job.avgAptScore}
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-indigo-500 to-teal-400 dark:from-indigo-500 dark:to-teal-400 rounded-full"
                              style={{ width: `${quality}%` }} />
                          </div>
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 w-6">{quality}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Empty state */}
      {f.total === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
            </svg>
          </div>
          <p className="text-slate-400 text-sm font-medium">No data yet</p>
          <p className="text-slate-600 text-xs mt-1">Analytics will populate once candidates start applying</p>
        </div>
      )}
    </HrShell>
  );
}
