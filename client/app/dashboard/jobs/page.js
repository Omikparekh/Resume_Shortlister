'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import HrShell from '@/components/shells/HrShell';
import { getJobs, createJob, closeJob, deleteJob, editJob } from '@/lib/api';

const StatusBadge = ({ job }) => {
  if (!job.companySlug) return <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-slate-600"/>Draft</span>;
  if (job.isValid) return <span className="text-xs font-medium text-teal-400 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"/>Active</span>;
  return <span className="text-xs font-medium text-red-400 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-red-400"/>Terminated</span>;
};

export default function JobPostings() {
  const [jobs, setJobs] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editJobId, setEditJobId] = useState(null);
  const [form, setForm] = useState({ jobTitle: '', department: '', skillsRaw: '', experienceMin: 2, keywords: '' });
  const [loading, setLoading] = useState(false);

  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setInitialLoading(true);
    try {
      const res = await getJobs();
      setJobs(res.data.jobs);
    } catch (e) {
      console.error(e);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleCreateNew = () => {
    setEditJobId(null);
    setForm({ jobTitle: '', department: '', skillsRaw: '', experienceMin: 2, keywords: '' });
    setShowCreate(true);
  };

  const handleEditClick = (job) => {
    setEditJobId(job.id);
    setForm({
      jobTitle: job.jobTitle,
      department: job.department || '',
      skillsRaw: job.skills.join(', '),
      experienceMin: job.experienceMin,
      keywords: job.keywords.join(', ')
    });
    setShowCreate(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        jobTitle: form.jobTitle,
        skills: form.skillsRaw.split(',').map(s => s.trim()).filter(Boolean),
        experienceMin: Number(form.experienceMin),
        keywords: form.keywords.split(',').map(s => s.trim()).filter(Boolean)
      };
      if (editJobId) {
        await editJob(editJobId, payload);
      } else {
        await createJob(payload);
      }
      setShowCreate(false);
      setEditJobId(null);
      setForm({ jobTitle: '', department: '', skillsRaw: '', experienceMin: 2, keywords: '' });
      fetchJobs();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = async (id) => {
    try {
      await closeJob(id);
      fetchJobs();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to permanently delete this job posting and all associated candidates? This action cannot be undone.")) {
      try {
        await deleteJob(id);
        fetchJobs();
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <HrShell>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Job Postings</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage recruitment lines and track applicant funnels</p>
        </div>
        <button onClick={handleCreateNew} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-500 transition-all shadow-lg shadow-teal-900/20">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
          Create New Job
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden transition-colors duration-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-500 dark:text-slate-400">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-600 dark:text-slate-500 font-semibold tracking-wider">
              <tr>
                <th className="px-6 py-4 rounded-tl-2xl">Job Title</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-center">Applicants</th>
                <th className="px-6 py-4 text-right rounded-tr-2xl">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {initialLoading ? (
                <tr><td colSpan="4" className="text-center py-12">
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <div className="w-8 h-8 rounded-full border-4 border-indigo-500/30 border-t-indigo-500 animate-spin"></div>
                    <span className="text-sm font-medium text-slate-400">Loading your recruitment lines...</span>
                  </div>
                </td></tr>
              ) : jobs.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-12 text-slate-500">No job postings found. Create one to start recruiting.</td></tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-5">
                      <p className="font-semibold text-slate-900 dark:text-white">{job.jobTitle}</p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        {job.skills.map(s => <span key={s} className="rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">{s}</span>)}
                      </div>
                      {job.companySlug && (
                        <Link 
                          href={`/apply/${job.companySlug}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-[11px] text-indigo-400 mt-2 font-mono bg-indigo-500/10 hover:bg-indigo-500/20 px-2 py-1.5 rounded inline-flex items-center gap-1.5 transition-colors border border-indigo-500/20"
                        >
                          http://localhost:3000/apply/{job.companySlug}
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                        </Link>
                      )}
                    </td>
                    <td className="px-6 py-5"><StatusBadge job={job} /></td>
                    <td className="px-6 py-5">
                      <div className="flex justify-center items-end gap-1">
                        <span className="text-lg font-bold text-slate-900 dark:text-white">{job._count?.candidates || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right flex justify-end gap-3 items-center">
                      {job.isValid && (
                        <button onClick={() => handleClose(job.id)} className="text-xs font-semibold text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity">Close Line</button>
                      )}
                      <button onClick={() => handleEditClick(job)} className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 opacity-0 group-hover:opacity-100 transition-opacity">Edit</button>
                      <button onClick={() => handleDelete(job.id)} className="text-xs font-semibold text-slate-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">Delete</button>
                      <Link href="/dashboard/finalists" className="text-xs font-semibold text-teal-400 hover:text-teal-300">View Funnel</Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-[#0B132B]/90 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden transition-colors duration-200">
            <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-5 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{editJobId ? 'Edit Job Campaign' : 'Create Job Campaign'}</h3>
              <button onClick={() => { setShowCreate(false); setEditJobId(null); }} className="text-slate-500 hover:text-slate-900 dark:hover:text-white"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Job Title</label>
                <input required value={form.jobTitle} onChange={e => setForm({...form, jobTitle: e.target.value})} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 outline-none transition-colors" placeholder="e.g. Senior Frontend Engineer" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Department</label>
                  <input value={form.department} onChange={e => setForm({...form, department: e.target.value})} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 outline-none transition-colors" placeholder="e.g. Engineering" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Min Experience (Years)</label>
                  <input required type="number" min="0" value={form.experienceMin} onChange={e => setForm({...form, experienceMin: e.target.value})} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 outline-none transition-colors" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Required Skills (Comma separated)</label>
                <input required value={form.skillsRaw} onChange={e => setForm({...form, skillsRaw: e.target.value})} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 outline-none transition-colors" placeholder="React, Node.js, TypeScript" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">AI Keywords</label>
                <input value={form.keywords} onChange={e => setForm({...form, keywords: e.target.value})} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 outline-none transition-colors" placeholder="Microservices, AWS, System Design" />
              </div>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
                <button type="button" onClick={() => { setShowCreate(false); setEditJobId(null); }} className="rounded-xl px-5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">Cancel</button>
                <button type="submit" disabled={loading} className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-500 disabled:opacity-50">
                  {loading ? 'Saving...' : (editJobId ? 'Save Changes' : 'Launch Campaign')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </HrShell>
  );
}
