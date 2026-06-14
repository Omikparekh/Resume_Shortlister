'use client';
import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import HrShell from '@/components/shells/HrShell';
import { getDashboardStats } from '@/lib/api';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Area, AreaChart } from 'recharts';

const KPI = ({ label, value, sub, subColor = 'text-teal-600 dark:text-teal-400', icon }) => (
  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
    <div className="flex items-start justify-between mb-4">
      <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-teal-600 dark:text-teal-400">{icon}</div>
    </div>
    <p className="text-xs uppercase tracking-widest text-slate-500 mb-1">{label}</p>
    <p className="text-3xl font-extrabold text-slate-900 dark:text-white mb-1">{value}</p>
    <p className={`text-xs font-medium ${subColor}`}>{sub}</p>
  </div>
);

// Dynamic chart data is now fetched from the backend

export default function OverviewDashboard() {
  const { hrUser, globalRefreshKey } = useApp();
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await getDashboardStats();
        setStats(res.data.funnel);
        if (res.data.timeline) setChartData(res.data.timeline);
      } catch (error) {
        // Suppress console.error to prevent Next.js Dev Overlay from blocking the screen during 401 redirects
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [globalRefreshKey]);

  if (loading) return <HrShell><div className="text-slate-400">Loading dashboard...</div></HrShell>;

  const f = stats || { totalApplied: 0, aiScreened: 0, aiShortlisted: 0, aptitudeTaken: 0, finalists: 0 };
  const total = f.totalApplied || 1; // Prevent division by zero

  const funnelData = [
    { label: 'Applied', count: f.totalApplied, pct: '100% of total', color: 'bg-indigo-500' },
    { label: 'AI Screened', count: f.aiScreened, pct: `${Math.round((f.aiScreened/total)*100)}% of total`, color: 'bg-indigo-400' },
    { label: 'AI Shortlisted', count: f.aiShortlisted, pct: `${Math.round((f.aiShortlisted/total)*100)}% of total`, color: 'bg-teal-500' },
    { label: 'Aptitude Taken', count: f.aptitudeTaken, pct: `${Math.round((f.aptitudeTaken/total)*100)}% of total`, color: 'bg-teal-400' },
    { label: 'Finalists', count: f.finalists, pct: `${Math.round((f.finalists/total)*100)}% of total`, color: 'bg-green-400' },
  ];
  const companyName = hrUser?.companyName || 'Company';

  return (
    <HrShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Recruitment Overview</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Live pipeline metrics for {companyName}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
        <KPI label="Total Applicants" value={f.totalApplied} sub="All time" icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>} />
        <KPI label="AI Shortlist Rate" value={`${Math.round((f.aiShortlisted / (f.aiScreened || 1)) * 100)}%`} sub="Of screened" icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>} />
        <KPI label="Aptitude Pass Rate" value={`${Math.round((f.finalists / (f.aptitudeTaken || 1)) * 100)}%`} sub="Of taken" subColor="text-teal-600 dark:text-teal-400" icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>} />
        <KPI label="Finalists Unlocked" value={f.finalists} sub="Ready for interview" icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"/></svg>} />
        <KPI label="Avg Time-to-Shortlist" value="Live" sub="Real-time pipeline" icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>} />
      </div>

      {/* Chart + Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pipeline Volume — Last 10 Days</h2>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-500 dark:bg-teal-400 animate-pulse" />
              <span className="text-xs text-slate-500 dark:text-slate-400">Live</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 mb-6">Daily candidate flow across all active job lines</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#14B8A6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: '8px', color: '#F1F5F9', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8', paddingTop: '16px' }} />
              <Area type="monotone" dataKey="Submitted" stroke="#6366f1" strokeWidth={2} fill="url(#grad1)" dot={false} />
              <Area type="monotone" dataKey="AI Shortlisted" stroke="#14B8A6" strokeWidth={2} fill="url(#grad2)" dot={false} />
              <Line type="monotone" dataKey="Aptitude Passed" stroke="#34d399" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Funnel */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Recruitment Funnel</h2>
          <p className="text-xs text-slate-500 mb-5">All active job lines — {companyName}</p>
          <div className="space-y-3">
            {funnelData.map(({ label, count, pct, color }) => (
              <div key={label}>
                <div className="flex justify-between mb-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{count}</span>
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${color}`} style={{ width: `${total > 0 ? (count / total) * 100 : 0}%` }} />
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-600 mt-0.5">{pct}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Pipeline Activity</h2>
          <span className="text-xs text-slate-500">Last 1 hour</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
          <div className="py-8 text-center text-sm text-slate-400 dark:text-slate-500">
            No recent activity. As candidates apply, events will appear here.
          </div>
        </div>
      </div>
    </HrShell>
  );
}
