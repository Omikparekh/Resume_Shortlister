'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { hrLogin, hrRegister, hrVerify2FALogin } from '@/lib/api';

export default function AuthPage() {
  const router = useRouter();
  const { loginHr } = useApp();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ 
    emailId: '', 
    password: '', 
    hrName: '',
    companyName: '', 
    companyWebsite: '' 
  });
  const [requires2FA, setRequires2FA] = useState(false);
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [companyId, setCompanyId] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (requires2FA) {
        const res = await hrVerify2FALogin({ token: twoFactorToken.replace(/\s+/g, ''), companyId });
        loginHr(res.data.token, res.data.user, res.data.refreshToken);
        router.push('/dashboard');
      } else if (isLogin) {
        const res = await hrLogin({ emailId: form.emailId, password: form.password });
        if (res.data.requires2FA) {
          setRequires2FA(true);
          setCompanyId(res.data.companyId);
        } else {
          loginHr(res.data.token, res.data.user, res.data.refreshToken);
          router.push('/dashboard');
        }
      } else {
        const res = await hrRegister({ ...form });
        loginHr(res.data.token, res.data.user);
        router.push('/dashboard');
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] flex items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden p-8 transition-colors duration-200">
        <div className="text-center mb-8">
          <div className="w-12 h-12 mx-auto rounded-xl bg-gradient-to-br from-teal-500 to-indigo-600 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"/></svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {requires2FA ? 'Two-Factor Auth' : isLogin ? 'HR Login' : 'Register Company'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
            {requires2FA ? 'Enter the 6-digit code from your authenticator app' : isLogin ? 'Welcome back to Resume Shortlister' : 'Create your B2B hiring portal'}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/50 p-3 text-sm text-red-400 text-center">
            {error}
          </div>
        )}

        {requires2FA ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Authentication Code</label>
              <input required value={twoFactorToken} onChange={e => setTwoFactorToken(e.target.value)} type="text" placeholder="123456" className="w-full tracking-widest text-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-lg text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white hover:bg-teal-500 disabled:opacity-50 mt-2">
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setRequires2FA(false)} className="text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                Back to Login
              </button>
            </div>
          </form>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Your Full Name</label>
                    <input required value={form.hrName} onChange={e => setForm({...form, hrName: e.target.value})} type="text" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Company Name</label>
                    <input required value={form.companyName} onChange={e => setForm({...form, companyName: e.target.value})} type="text" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Company Website</label>
                    <input required value={form.companyWebsite} onChange={e => setForm({...form, companyWebsite: e.target.value})} type="url" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Work Email</label>
                <input required value={form.emailId} onChange={e => setForm({...form, emailId: e.target.value})} type="email" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Password</label>
                <input required value={form.password} onChange={e => setForm({...form, password: e.target.value})} type="password" minLength={6} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 transition-colors" />
              </div>

              <button type="submit" disabled={loading} className="w-full rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white hover:bg-teal-500 disabled:opacity-50 mt-2">
                {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                {isLogin ? "Don't have an account? Register" : 'Already have an account? Sign In'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
