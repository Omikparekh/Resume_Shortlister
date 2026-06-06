'use client';
import { useState, useEffect } from 'react';
import HrShell from '@/components/shells/HrShell';
import { getInterviews, scheduleInterview, deleteInterview, getLiveDashboard } from '@/lib/api';

const statusStyles = {
  Confirmed: { dot: 'bg-teal-400', badge: 'text-teal-400', bg: 'bg-teal-400/10 border-teal-800/30' },
  'Awaiting Confirmation': { dot: 'bg-yellow-400', badge: 'text-yellow-400', bg: 'bg-yellow-400/5 border-yellow-800/30' },
};

const initials = (name) => name?.split(' ').map(n => n[0]).join('') || '?';

export default function InterviewScheduler() {
  const [interviews, setInterviews] = useState([]);
  const [finalists, setFinalists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ candidateId: '', date: '', time: '', platform: '', notes: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [intRes, finRes] = await Promise.all([
        getInterviews(),
        getLiveDashboard() // To get candidate options for scheduling
      ]);
      setInterviews(intRes.data.interviews);
      setFinalists(finRes.data.profiles);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    try {
      await scheduleInterview(form);
      setForm({ candidateId: '', date: '', time: '', platform: '', notes: '' });
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleRemove = async (id) => {
    if (!confirm('Are you sure you want to remove this interview?')) return;
    try {
      await deleteInterview(id);
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <HrShell>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Interview Scheduler</h1>
        <p className="text-sm text-slate-400">Manage and confirm interview appointments</p>
      </div>

      <div className="mb-8">
        <h2 className="text-lg font-bold text-white mb-1">Scheduled Interviews</h2>
        <p className="text-sm text-slate-400 mb-6">Upcoming interview sessions — {interviews.length} scheduled</p>

        {loading ? (
          <div className="text-slate-400">Loading interviews...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {interviews.map((iv) => {
              const s = statusStyles[iv.status] || statusStyles['Confirmed'];
              const cName = iv.candidate?.candidateName || 'Unknown Candidate';
              const cRole = iv.candidate?.job?.jobTitle || 'Role';
              return (
                <div key={iv.id} className={`rounded-2xl border ${s.bg} bg-[#111827] p-6`}>
                  <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm">
                        {initials(cName)}
                      </div>
                      <div>
                        <p className="font-semibold text-white">{cName}</p>
                        <p className="text-xs text-slate-400">{cRole}</p>
                      </div>
                    </div>
                    <div className={`flex items-center gap-1.5 text-xs font-semibold ${s.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                      {iv.status}
                    </div>
                  </div>

                  <div className="space-y-2.5 mb-5">
                    {[
                      { path: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', label: iv.date },
                      { path: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', label: iv.time },
                      { path: 'M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z', label: iv.platform },
                    ].map(({ path, label }) => (
                      <div key={label} className="flex items-center gap-2.5 text-sm text-slate-300">
                        <svg className="w-4 h-4 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={path}/></svg>
                        {label}
                      </div>
                    ))}
                  </div>

                  {iv.notes && <p className="text-xs text-slate-500 mb-5 leading-relaxed border-t border-slate-800 pt-4">{iv.notes}</p>}

                  <div className="flex gap-3">
                    <button 
                      onClick={() => {
                        const link = iv.platform;
                        if (!link) return;
                        const url = link.startsWith('http') ? link : `https://${link}`;
                        window.open(url, '_blank');
                      }}
                      className="flex-1 text-center text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-colors bg-indigo-500/10 hover:bg-indigo-500/20 py-2 rounded-xl">
                      Join Meeting
                    </button>
                    <button 
                      onClick={() => handleRemove(iv.id)}
                      className="px-4 text-center text-sm font-semibold text-red-400 hover:text-red-300 transition-colors bg-red-500/10 hover:bg-red-500/20 py-2 rounded-xl">
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Schedule New */}
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">
        <h2 className="text-base font-bold text-white mb-5">Schedule New Interview</h2>
        <form onSubmit={handleSchedule}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Candidate Name</label>
              <select required value={form.candidateId} onChange={e => setForm({...form, candidateId: e.target.value})}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-teal-500">
                <option value="">Select from finalists...</option>
                {finalists.map(f => (
                  <option key={f.id} value={f.id}>{f.candidateName} - {f.jobId}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Platform</label>
              <input required value={form.platform} onChange={e => setForm({...form, platform: e.target.value})} type="text" placeholder="Google Meet / Zoom"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-500"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Interview Date</label>
              <input required value={form.date} onChange={e => setForm({...form, date: e.target.value})} type="date"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-500"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Time</label>
              <input required value={form.time} onChange={e => setForm({...form, time: e.target.value})} type="time"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-500"/>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Interview Notes</label>
              <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={3} placeholder="Topics to cover, review points…"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-teal-500 resize-none"/>
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <button type="submit" className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-500 transition-all">
              Send Interview Invite
            </button>
          </div>
        </form>
      </div>
    </HrShell>
  );
}
