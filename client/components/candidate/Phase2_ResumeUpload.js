'use client';
import { useState, useCallback } from 'react';
import { uploadResume } from '@/lib/api';

export default function Phase2_ResumeUpload({ companyData, onUploaded }) {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const validateFile = (f) => {
    if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'].includes(f.type)) {
      return 'Only PDF, DOCX, or TXT files are accepted for testing.';
    }
    if (f.size > 5 * 1024 * 1024) return 'File must be under 5MB.';
    return null;
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (!f) return;
    const err = validateFile(f);
    if (err) { setError(err); return; }
    setError(''); setFile(f);
  }, []);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const err = validateFile(f);
    if (err) { setError(err); return; }
    setError(''); setFile(f);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await uploadResume(formData);
      onUploaded();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Try again.');
    } finally { setUploading(false); }
  };

  return (
    <div className="text-center">
      <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Submit Your Resume</h2>
      <p className="text-slate-600 dark:text-slate-400 mb-8">
        Applying for{' '}
        <span className="text-teal-600 dark:text-teal-400 font-semibold">{companyData?.jobTitle || 'the role'}</span>
        {' '}at{' '}
        <span className="text-teal-600 dark:text-teal-400 font-semibold">{companyData?.companyName || 'the company'}</span>.
      </p>

      {/* Guidelines */}
      <div className="mx-auto max-w-xl mb-8 rounded-xl border border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/30 p-5 text-left transition-colors duration-200">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-teal-600 dark:text-teal-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Before you submit</p>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
              <li>• Ensure your resume includes your latest skills, projects, and GitHub contributions</li>
              <li>• PDF or DOCX format only, maximum 5MB</li>
              <li>• Once submitted, AI screening begins automatically — no edits allowed</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Drop Zone or File Preview */}
      {!file ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onClick={() => document.getElementById('resume-input').click()}
          className={`mx-auto max-w-xl cursor-pointer rounded-2xl border-2 border-dashed p-16 transition-all
            ${dragging ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/10' : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/30'}`}
        >
          <input id="resume-input" type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleFileChange} />
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <svg className="w-7 h-7 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
              </svg>
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">Drag & drop your resume</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">or click to browse files</p>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-600">PDF or DOCX · Max 5MB</p>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 px-6 py-5 flex items-center justify-between transition-colors duration-200">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center">
              <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{file.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{(file.size / 1024).toFixed(0)} KB · {file.type.includes('pdf') ? 'PDF' : 'DOCX'}</p>
            </div>
          </div>
          <button onClick={() => setFile(null)} className="text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

      {file && (
        <button onClick={handleSubmit} disabled={uploading}
          className="mt-6 mx-auto block w-full max-w-xl rounded-2xl bg-gradient-to-r from-indigo-600 to-teal-600 py-4 text-sm font-bold text-white hover:from-indigo-500 hover:to-teal-500 transition-all disabled:opacity-60">
          {uploading ? (
            <span className="flex items-center justify-center gap-3">
              <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent spin-ring" />
              Uploading…
            </span>
          ) : 'Submit Resume for AI Screening'}
        </button>
      )}
    </div>
  );
}
