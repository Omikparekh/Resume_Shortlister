'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { hrLogin, hrVerify2FALogin, hrRegister, candidateLogin, candidateRegister } from '@/lib/api';

// E.164 phone validation
const validateE164 = (phone) => /^\+[1-9]\d{1,14}$/.test(phone);

function InputField({ label, type = 'text', value, onChange, placeholder, pattern, error }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={isPassword && show ? 'text' : type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          pattern={pattern}
          className={`w-full rounded-xl border bg-white dark:bg-[#0B132B] px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-1 transition-all
            ${error ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 dark:border-slate-700 focus:border-teal-500 focus:ring-teal-500'}`}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors">
            {show
              ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
              : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            }
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}

export default function DualAuthGate({ companyData, companySlug }) {
  const [tab, setTab] = useState('HR');
  const [isRegister, setIsRegister] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [twoFactorForm, setTwoFactorForm] = useState({ token: '', companyId: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const { loginHr, loginCandidate } = useApp();
  const router = useRouter();

  const [hrForm, setHrForm] = useState({ emailId: '', password: '' });
  const [hrRegForm, setHrRegForm] = useState({ hrName: '', companyName: '', companyWebsite: '', emailId: '', password: '' });
  const [candLoginForm, setCandLoginForm] = useState({ gmailId: '', password: '' });
  const [candRegForm, setCandRegForm] = useState({ candidateName: '', phoneNo: '', gmailId: '', githubUsername: '', password: '' });

  const copyToClipboard = (text) => navigator.clipboard.writeText(text);

  const handleHrLogin = async (e) => {
    e.preventDefault();
    setApiError(''); setLoading(true);
    try {
      const res = await hrLogin(hrForm);
      if (res.data.requires2FA) {
        setRequires2FA(true);
        setTwoFactorForm(p => ({ ...p, companyId: res.data.companyId }));
      } else {
        loginHr(res.data.token, { hrName: res.data.user?.hrName, emailId: hrForm.emailId }, res.data.refreshToken);
        router.push('/dashboard');
      }
    } catch (err) {
      setApiError(err.response?.data?.error || 'Login failed');
    } finally { setLoading(false); }
  };

  const handleHrVerify2FA = async (e) => {
    e.preventDefault();
    setApiError(''); setLoading(true);
    try {
      const res = await hrVerify2FALogin(twoFactorForm);
      loginHr(res.data.token, { hrName: res.data.user?.hrName, emailId: hrForm.emailId }, res.data.refreshToken);
      router.push('/dashboard');
    } catch (err) {
      setApiError(err.response?.data?.error || '2FA verification failed');
    } finally { setLoading(false); }
  };

  const handleHrRegister = async (e) => {
    e.preventDefault();
    setApiError(''); setLoading(true);
    try {
      await hrRegister(hrRegForm);
      setIsRegister(false);
    } catch (err) {
      setApiError(err.response?.data?.error || 'Registration failed');
    } finally { setLoading(false); }
  };

  const handleCandLogin = async (e) => {
    e.preventDefault();
    setApiError(''); setLoading(true);
    try {
      const res = await candidateLogin({ ...candLoginForm, companySlug });
      loginCandidate(res.data.token, { candidateName: res.data.candidateName, gmailId: candLoginForm.gmailId });
      router.push(`/apply/${companySlug}/portal`);
    } catch (err) {
      setApiError(err.response?.data?.error || 'Login failed');
    } finally { setLoading(false); }
  };

  const handleCandRegister = async (e) => {
    e.preventDefault();
    setApiError('');
    const errs = {};
    if (!validateE164(candRegForm.phoneNo)) errs.phoneNo = 'Must be E.164 format e.g. +12345678901';
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const res = await candidateRegister({ ...candRegForm, companySlug });
      loginCandidate(res.data.token, { candidateName: candRegForm.candidateName, gmailId: candRegForm.gmailId, candidateId: res.data.candidateId });
      router.push(`/apply/${companySlug}/portal`);
    } catch (err) {
      if (err.response?.status === 409) {
        setApiError('Account already exists. Please login.');
        setIsRegister(false); // Toggle to login tab
        setCandLoginForm(p => ({ ...p, gmailId: candRegForm.gmailId })); // Pre-fill email
      } else {
        setApiError(err.response?.data?.error || 'Registration failed');
      }
    } finally { setLoading(false); }
  };

  return (
    <div className="w-full max-w-md">
      {/* Tab toggle */}
      <div className="flex rounded-full bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-1 mb-6">
        {['HR', 'CANDIDATE'].map((t) => (
          <button key={t} onClick={() => { setTab(t); setApiError(''); setIsRegister(false); setRequires2FA(false); }}
            className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-all duration-300
              ${tab === t
                ? t === 'HR' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-teal-500 text-white shadow-lg'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
            {t === 'HR' ? 'HR Recruiter' : 'Candidate'}
          </button>
        ))}
      </div>

      {/* Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#111827]/90 p-8 shadow-2xl backdrop-blur transition-colors duration-200">
        {/* HR Forms */}
        {tab === 'HR' && !isRegister && !requires2FA && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">HR Recruiter Login</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Access your company recruitment dashboard</p>
              </div>
            </div>
            {apiError && <div className="mb-4 rounded-lg bg-red-900/20 border border-red-800 px-4 py-3 text-sm text-red-400">{apiError}</div>}
            <form onSubmit={handleHrLogin} className="space-y-4">
              <InputField label="Corporate Email" type="email" placeholder="you@company.com"
                value={hrForm.emailId} onChange={e => setHrForm(p => ({ ...p, emailId: e.target.value }))} />
              <InputField label="Password" type="password" placeholder="Your secure password"
                value={hrForm.password} onChange={e => setHrForm(p => ({ ...p, password: e.target.value }))} />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-slate-400">
                  <input type="checkbox" className="rounded border-slate-700" /> Remember me
                </label>
                <button type="button" className="text-xs text-indigo-400 hover:text-indigo-300">Forgot password?</button>
              </div>
              <button disabled={loading} className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-500 transition-all disabled:opacity-60 mt-2">
                {loading ? 'Signing in…' : 'Sign In to Dashboard'}
              </button>
            </form>
            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              New company?{' '}
              <button onClick={() => setIsRegister(true)} className="text-indigo-400 hover:text-indigo-300">Register your company</button>
            </p>
          </>
        )}

        {tab === 'HR' && requires2FA && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Two-Factor Authentication</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Enter the 6-digit code from your authenticator app.</p>
              </div>
            </div>
            {apiError && <div className="mb-4 rounded-lg bg-red-900/20 border border-red-800 px-4 py-3 text-sm text-red-400">{apiError}</div>}
            <form onSubmit={handleHrVerify2FA} className="space-y-4">
              <InputField label="Authentication Code" type="text" placeholder="123456"
                value={twoFactorForm.token} onChange={e => setTwoFactorForm(p => ({ ...p, token: e.target.value.replace(/\s+/g, '') }))} />
              
              <button disabled={loading} className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-500 transition-all disabled:opacity-60 mt-2">
                {loading ? 'Verifying…' : 'Verify & Sign In'}
              </button>
            </form>
            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              <button onClick={() => setRequires2FA(false)} className="text-indigo-400 hover:text-indigo-300">Back to Login</button>
            </p>
          </>
        )}

        {tab === 'HR' && isRegister && (
          <>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Register Company</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">Create your tenant workspace</p>
            {apiError && <div className="mb-4 rounded-lg bg-red-900/20 border border-red-800 px-4 py-3 text-sm text-red-400">{apiError}</div>}
            <form onSubmit={handleHrRegister} className="space-y-4">
              <InputField label="Your Name" placeholder="Sarah Chen" value={hrRegForm.hrName} onChange={e => setHrRegForm(p => ({ ...p, hrName: e.target.value }))} />
              <InputField label="Company Name" placeholder="TechCorp Inc." value={hrRegForm.companyName} onChange={e => setHrRegForm(p => ({ ...p, companyName: e.target.value }))} />
              <InputField label="Company Website" placeholder="https://techcorp.io" value={hrRegForm.companyWebsite} onChange={e => setHrRegForm(p => ({ ...p, companyWebsite: e.target.value }))} />
              <InputField label="Corporate Email" type="email" placeholder="you@company.com" value={hrRegForm.emailId} onChange={e => setHrRegForm(p => ({ ...p, emailId: e.target.value }))} />
              <InputField label="Password" type="password" placeholder="Create password" value={hrRegForm.password} onChange={e => setHrRegForm(p => ({ ...p, password: e.target.value }))} />
              <button disabled={loading} className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-500 transition-all disabled:opacity-60">
                {loading ? 'Creating account…' : 'Create Tenant Account'}
              </button>
            </form>
            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              Already registered? <button onClick={() => setIsRegister(false)} className="text-indigo-400">Sign in</button>
            </p>
          </>
        )}

        {/* Candidate Forms */}
        {tab === 'CANDIDATE' && !isRegister && (
          <>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Candidate Login</h2>
                {companyData && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="w-2 h-2 rounded-full bg-teal-400" />
                    <span className="text-xs text-teal-400">Applying to: {companyData.companyName} — {companyData.jobTitle}</span>
                  </div>
                )}
              </div>
            </div>
            {apiError && <div className="mb-4 rounded-lg bg-red-900/20 border border-red-800 px-4 py-3 text-sm text-red-400">{apiError}</div>}
            <form onSubmit={handleCandLogin} className="space-y-4">
              <InputField label="Gmail Address" type="email" placeholder="your.name@gmail.com"
                value={candLoginForm.gmailId} onChange={e => setCandLoginForm(p => ({ ...p, gmailId: e.target.value }))} />
              <InputField label="Password" type="password" placeholder="Your password"
                value={candLoginForm.password} onChange={e => setCandLoginForm(p => ({ ...p, password: e.target.value }))} />
              <button disabled={loading} className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-500 transition-all disabled:opacity-60">
                {loading ? 'Accessing…' : 'Access My Application'}
              </button>
            </form>
            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              First time applying?{' '}
              <button onClick={() => setIsRegister(true)} className="text-teal-400 hover:text-teal-300">Create account</button>
            </p>
          </>
        )}

        {tab === 'CANDIDATE' && isRegister && (
          <>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Create Application Account</h2>
            {companyData && <p className="text-xs text-teal-600 dark:text-teal-400 mb-5">Applying for: {companyData.jobTitle} at {companyData.companyName}</p>}
            {apiError && <div className="mb-4 rounded-lg bg-red-900/20 border border-red-800 px-4 py-3 text-sm text-red-400">{apiError}</div>}
            <form onSubmit={handleCandRegister} className="space-y-4">
              <InputField label="Full Legal Name" placeholder="Alex Rivera" value={candRegForm.candidateName} onChange={e => setCandRegForm(p => ({ ...p, candidateName: e.target.value }))} />
              <InputField label="Phone Number (E.164)" placeholder="+12345678901" value={candRegForm.phoneNo}
                onChange={e => { setCandRegForm(p => ({ ...p, phoneNo: e.target.value })); setErrors(p => ({ ...p, phoneNo: '' })); }}
                error={errors.phoneNo} />
              <InputField label="Gmail Address" type="email" placeholder="your.name@gmail.com" value={candRegForm.gmailId} onChange={e => setCandRegForm(p => ({ ...p, gmailId: e.target.value }))} />
              <InputField label="GitHub Username" placeholder="your-github-handle" value={candRegForm.githubUsername} onChange={e => setCandRegForm(p => ({ ...p, githubUsername: e.target.value }))} />
              <InputField label="Password" type="password" placeholder="Create password" value={candRegForm.password} onChange={e => setCandRegForm(p => ({ ...p, password: e.target.value }))} />
              <button disabled={loading} className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-500 transition-all disabled:opacity-60">
                {loading ? 'Creating account…' : 'Begin Application'}
              </button>
            </form>
            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              Already applied? <button onClick={() => setIsRegister(false)} className="text-teal-400">Sign in</button>
            </p>
          </>
        )}
      </div>

      {/* Demo Credentials */}
      <div className="mt-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 p-4 transition-colors duration-200">
        <p className="text-center text-xs font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase mb-3">Demo Credentials</p>
        <div className="space-y-2">
          {tab === 'HR' ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 w-16">Email</span>
                <span className="text-xs text-slate-700 dark:text-slate-300 font-mono">sarah.chen@techcorp.io</span>
                <button onClick={() => copyToClipboard('sarah.chen@techcorp.io')} className="text-xs text-indigo-500 dark:text-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300">Copy</button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 w-16">Password</span>
                <span className="text-xs text-slate-700 dark:text-slate-300 font-mono">Admin2026!</span>
                <button onClick={() => copyToClipboard('Admin2026!')} className="text-xs text-indigo-500 dark:text-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300">Copy</button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 w-16">Gmail</span>
                <span className="text-xs text-slate-700 dark:text-slate-300 font-mono">alex.rivera@gmail.com</span>
                <button onClick={() => copyToClipboard('alex.rivera@gmail.com')} className="text-xs text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300">Copy</button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 w-16">Password</span>
                <span className="text-xs text-slate-700 dark:text-slate-300 font-mono">Candidate2026</span>
                <button onClick={() => copyToClipboard('Candidate2026')} className="text-xs text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300">Copy</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
