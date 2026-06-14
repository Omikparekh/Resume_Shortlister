'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import SupportWidget from '@/components/shared/SupportWidget';

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1" strokeWidth="2"/><rect x="14" y="3" width="7" height="7" rx="1" strokeWidth="2"/><rect x="3" y="14" width="7" height="7" rx="1" strokeWidth="2"/><rect x="14" y="14" width="7" height="7" rx="1" strokeWidth="2"/></svg>
  )},
  { label: 'Job Postings', href: '/dashboard/jobs', icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zm-9-4h2a2 2 0 012 2v2H7V5a2 2 0 012-2z"/></svg>
  )},
  { label: 'Applications', href: '/dashboard/applications', icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
  )},
  { label: 'Finalists', href: '/dashboard/finalists', icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
  )},
  { label: 'AI Criteria', href: '/dashboard/criteria', icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
  )},
  { label: 'Interviews', href: '/dashboard/interviews', icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
  )},
  { label: 'Analytics', href: '/dashboard/analytics', icon: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
  )},
];

/** Decode JWT expiry without a library */
function getTokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000; // convert to ms
  } catch {
    return null;
  }
}

export default function HrShell({ children }) {
  const { hrUser, logoutHr, globalRefreshKey, triggerRefresh } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const profileName = hrUser?.hrName || 'HR Manager';
  const companyName = hrUser?.companyName || 'Company Name';
  const userEmail = hrUser?.emailId || 'user@company.com';
  const [unreadCount, setUnreadCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionWarning, setSessionWarning] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // ── 1. Auth guard: redirect if no token ───────────────────────────────────
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('hr_token') : null;
    if (!token) {
      router.replace('/auth');
      return;
    }

    // ── 2. JWT expiry detection ─────────────────────────────────────────────
    const expiry = getTokenExpiry(token);
    if (expiry) {
      const now = Date.now();
      if (expiry <= now) {
        // Already expired — boot immediately
        logoutHr();
        router.replace('/auth');
        return;
      }

      const thirtyMin = 30 * 60 * 1000;
      const timeUntilExpiry = expiry - now;

      // Show warning if < 30 min left
      if (timeUntilExpiry < thirtyMin) {
        setSessionWarning(true);
      } else {
        // Schedule the warning
        const warnTimer = setTimeout(() => setSessionWarning(true), timeUntilExpiry - thirtyMin);
        // Auto-logout on expiry
        const logoutTimer = setTimeout(() => {
          logoutHr();
          router.replace('/auth');
        }, timeUntilExpiry);
        setAuthChecked(true);
        return () => {
          clearTimeout(warnTimer);
          clearTimeout(logoutTimer);
        };
      }
    }

    setAuthChecked(true);
  }, [router, logoutHr]);

  // ── 3. Notifications ───────────────────────────────────────────────────────
  useEffect(() => {
    if (hrUser) {
      import('@/lib/api').then(({ getNotifications }) => {
        getNotifications().then(res => {
          if (res.data?.notifications) {
            setUnreadCount(res.data.notifications.filter(n => !n.isRead).length);
          }
        }).catch(err => console.error(err));
      });
    }
  }, [hrUser, globalRefreshKey]);

  const handleLogout = useCallback(() => { logoutHr(); router.push('/'); }, [logoutHr, router]);

  // Close mobile sidebar on navigation
  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  // Don't render dashboard until auth is confirmed (prevents flash)
  if (!authChecked) {
    return (
      <div className="flex min-h-screen bg-slate-50 dark:bg-[#0B132B] items-center justify-center">
        <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-200 dark:border-slate-800">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-indigo-600 flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">ResumeShortlister</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">HR Portal</p>
        </div>
      </div>

      {/* Company badge */}
      <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 px-4 py-3 border border-slate-200 dark:border-transparent">
        <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-500 dark:text-indigo-400 font-bold text-sm">
          {companyName.charAt(0).toUpperCase()}
        </div>
        <div className="overflow-hidden">
          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{companyName}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{userEmail}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 mt-6 px-3 space-y-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Recruitment</p>
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all
                ${active ? 'bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'}`}>
              {item.icon}
              {item.label}
            </Link>
          );
        })}

        <p className="px-3 pt-4 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">System</p>
        <Link
          href="/dashboard/notifications"
          className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
            pathname === '/dashboard/notifications' ? 'bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}>
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
            Notifications
          </div>
          {unreadCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(99,102,241,0.5)]">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>
        <Link
          href="/dashboard/settings"
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
            pathname === '/dashboard/settings' ? 'bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3" strokeWidth="2"/></svg>
          Settings
        </Link>
      </nav>

      {/* Sign out */}
      <div className="border-t border-slate-200 dark:border-slate-800 px-3 py-4">
        <button onClick={handleLogout} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400 transition-all w-full">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#0B132B] text-slate-900 dark:text-slate-100 transition-colors duration-200">

      {/* ── Session expiry warning banner ─────────────────────────────────── */}
      {sessionWarning && (
        <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between bg-amber-500/95 backdrop-blur-sm px-4 py-2.5 text-sm text-amber-950 shadow-lg">
          <span className="font-medium">⚠️ Your session is expiring soon. Save your work and re-login to continue.</span>
          <div className="flex gap-3">
            <button onClick={() => setSessionWarning(false)} className="text-xs underline opacity-70 hover:opacity-100">Dismiss</button>
            <button onClick={handleLogout} className="rounded-md bg-amber-900/20 px-3 py-1 text-xs font-bold hover:bg-amber-900/40 transition-colors">Re-login</button>
          </div>
        </div>
      )}

      {/* ── Mobile sidebar overlay ─────────────────────────────────────────── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setSidebarOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <aside className="absolute left-0 top-0 bottom-0 w-72 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] z-50" onClick={e => e.stopPropagation()}>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* ── Desktop sidebar ────────────────────────────────────────────────── */}
      <aside className="hidden md:flex w-64 flex-shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
        <SidebarContent />
      </aside>

      {/* ── Main content ───────────────────────────────────────────────────── */}
      <div className={`flex flex-1 flex-col min-w-0 ${sessionWarning ? 'pt-10' : ''}`}>
        {/* Header */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 md:px-6 sticky top-0 z-30 transition-colors duration-200">
          <div className="flex items-center gap-3">
            {/* Hamburger — mobile only */}
            <button
              className="md:hidden p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
            <div className="text-slate-500 dark:text-slate-400 text-sm hidden md:block font-medium">
              {navItems.find(n => n.href === pathname)?.label || 'Dashboard'}
            </div>
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            <div className="relative hidden sm:block">
              <input placeholder="Search candidates, jobs…" className="w-40 md:w-56 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-teal-500 transition-colors"/>
            </div>
            <div className="flex items-center gap-2 md:gap-3">
              <button 
                onClick={() => {
                  triggerRefresh();
                  // Visual feedback
                  const btn = document.getElementById('refresh-btn-icon');
                  if(btn) { btn.classList.add('animate-spin'); setTimeout(() => btn.classList.remove('animate-spin'), 700); }
                }} 
                title="Refresh Data"
                className="p-2 mr-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              >
                <svg id="refresh-btn-icon" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
              <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {profileName.charAt(0)}
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{profileName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Senior Recruiter</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50 dark:bg-[#0B132B] transition-colors duration-200">{children}</main>
      </div>

      <SupportWidget />
    </div>
  );
}
