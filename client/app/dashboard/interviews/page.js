'use client';
import { useState, useEffect } from 'react';
import HrShell from '@/components/shells/HrShell';
import { getInterviews, scheduleInterview, deleteInterview, editInterview, getLiveDashboard } from '@/lib/api';

import { useApp } from '@/context/AppContext';

const statusStyles = {
  Confirmed: { dot: 'bg-teal-500 dark:bg-teal-400', badge: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-400/10 border-teal-200 dark:border-teal-800/30' },
  'Awaiting Confirmation': { dot: 'bg-yellow-500 dark:bg-yellow-400', badge: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-50 dark:bg-yellow-400/5 border-yellow-200 dark:border-yellow-800/30' },
};

const initials = (name) => name?.split(' ').map(n => n[0]).join('') || '?';

export default function InterviewScheduler() {
  const { globalRefreshKey } = useApp();
  const [interviews, setInterviews] = useState([]);
  const [finalists, setFinalists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ applicationId: '', date: '', time: '', platform: '', notes: '' });
  
  // Edit State
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ date: '', time: '', platform: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [globalRefreshKey]);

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
    setSubmitting(true);
    try {
      await scheduleInterview(form);
      setForm({ applicationId: '', date: '', time: '', platform: '', notes: '' });
      fetchData();
    } catch (error) {
      console.error(error);
    } finally {
      setSubmitting(false);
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

  const startEdit = (iv) => {
    setEditingId(iv.id);
    setEditForm({ date: iv.date, time: iv.time, platform: iv.platform, notes: iv.notes });
  };

  const handleEditSave = async (id) => {
    try {
      await editInterview(id, editForm);
      setEditingId(null);
      fetchData();
    } catch (error) {
      console.error("Failed to edit interview:", error);
    }
  };

  return (
    <HrShell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Interview Scheduler</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage technical and cultural rounds for shortlisted candidates</p>
      </div>

      <div className="mb-8">
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4">Upcoming Sessions</h2>

        {loading ? (
          <div className="text-slate-500 dark:text-slate-400 text-sm">Loading interviews...</div>
        ) : interviews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center transition-colors duration-200">
            <p className="text-slate-400 dark:text-slate-500 text-sm">No interviews scheduled.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {interviews.map((iv) => {
              const cName = iv.application?.candidate?.candidateName || 'Candidate';
              const cRole = iv.application?.job?.jobTitle || 'Role';
              const s = statusStyles[iv.status] || statusStyles['Confirmed'];
              const isEditing = editingId === iv.id;

              if (isEditing) {
                return (
                  <div key={iv.id} className="rounded-2xl border border-teal-500/30 bg-teal-50 dark:bg-teal-500/5 p-6 transition-colors duration-200">
                    <h3 className="text-sm font-bold text-teal-600 dark:text-teal-400 mb-4">Editing Interview</h3>
                    <div className="space-y-3 mb-5">
                      <input type="date" value={editForm.date} onChange={e => setEditForm({ ...editForm, date: e.target.value })} className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 transition-colors" />
                      <input type="time" value={editForm.time} onChange={e => setEditForm({ ...editForm, time: e.target.value })} className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 transition-colors" />
                      <input type="text" placeholder="Platform / Link" value={editForm.platform} onChange={e => setEditForm({ ...editForm, platform: e.target.value })} className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 transition-colors" />
                      <textarea placeholder="Notes (optional)" value={editForm.notes} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 transition-colors" rows="2" />
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => handleEditSave(iv.id)} className="flex-1 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-500 transition-colors">Save</button>
                      <button onClick={() => setEditingId(null)} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">Cancel</button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={iv.id} className={`rounded-2xl border ${s.bg} transition-colors duration-200 p-6`}>
                  <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm">
                        {initials(cName)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{cName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{cRole}</p>
                      </div>
                    </div>
                    <div className={`flex items-center gap-1.5 text-xs font-semibold ${s.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                      {iv.status}
                    </div>
                  </div>

                  <div className="space-y-2.5 mb-5">
                    {[
                      { id: 'date',     path: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', label: iv.date },
                      { id: 'time',     path: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', label: iv.time },
                      { id: 'platform', path: 'M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z', label: iv.platform },
                    ].map(({ id, path, label }) => (
                      <div key={id} className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                        <svg className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={path}/></svg>
                        <span className={label ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400 dark:text-slate-600 italic'}>{label || '—'}</span>
                      </div>
                    ))}
                  </div>

                  {iv.notes && <p className="text-xs text-slate-500 dark:text-slate-500 mb-5 leading-relaxed border-t border-slate-200 dark:border-slate-800 pt-4">{iv.notes}</p>}

                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        const link = iv.platform?.trim();
                        if (!link) return;
                        if (!link.includes(' ') && (link.includes('.') || link.startsWith('http'))) {
                          const url = link.startsWith('http') ? link : `https://${link}`;
                          window.open(url, '_blank');
                        }
                      }}
                      className="flex-1 text-center text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors bg-indigo-500/10 hover:bg-indigo-500/20 py-2 rounded-xl">
                      Join
                    </button>
                    <button 
                      onClick={() => startEdit(iv)}
                      className="px-3 text-center text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors bg-teal-500/10 hover:bg-teal-500/20 py-2 rounded-xl">
                      Edit
                    </button>
                    <button 
                      onClick={() => handleRemove(iv.id)}
                      className="px-3 text-center text-xs font-semibold text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors bg-red-500/10 hover:bg-red-500/20 py-2 rounded-xl">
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
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 transition-colors duration-200">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-5">Schedule New Interview</h2>
        <form onSubmit={handleSchedule}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Candidate Name</label>
              <select required value={form.applicationId} onChange={e => setForm({...form, applicationId: e.target.value})}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors">
                <option value="">Select from finalists...</option>
                {finalists.map(f => (
                  <option key={f.id} value={f.id}>{f.candidateName} - {f.job?.jobTitle}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Platform</label>
              <input required value={form.platform} onChange={e => setForm({...form, platform: e.target.value})} type="text" placeholder="Google Meet / Zoom"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-teal-500 transition-colors"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Interview Date</label>
              <input required value={form.date} onChange={e => setForm({...form, date: e.target.value})} type="date"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-teal-500 transition-colors"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Time</label>
              <input required value={form.time} onChange={e => setForm({...form, time: e.target.value})} type="time"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-teal-500 transition-colors"/>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Interview Notes</label>
              <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={3} placeholder="Topics to cover, review points…"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-teal-500 resize-none transition-colors"/>
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <button disabled={submitting} type="submit" className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-500 transition-all disabled:opacity-50">
              {submitting ? 'Sending Invite...' : 'Send Interview Invite'}
            </button>
          </div>
        </form>
      </div>
    </HrShell>
  );
}
