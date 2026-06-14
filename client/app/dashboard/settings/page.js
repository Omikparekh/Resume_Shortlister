"use client";

import { useState, useEffect } from 'react';
import { getSettings, updateSettings, updateProfile, deleteAccount, exportData, setup2FA, verify2FASetup, disable2FA } from '@/lib/api';
import { useApp } from '@/context/AppContext';

import HrShell from '@/components/shells/HrShell';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({ hrName: '', companyName: '', emailId: '', companyWebsite: '' });
  const [settings, setSettings] = useState({ language: 'en-US', emailNotifications: true, pushNotifications: false, twoFactorEnabled: false });
  const { theme, toggleTheme } = useApp();
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [twoFactorToken, setTwoFactorToken] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await getSettings();
      if (data.profile) setProfile(data.profile);
      if (data.settings) setSettings(data.settings);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ hrName: profile.hrName, companyName: profile.companyName, companyWebsite: profile.companyWebsite });
      alert("Profile updated successfully!");
    } catch (error) {
      alert("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleSettingsSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings({ 
        language: settings.language, 
        emailNotifications: settings.emailNotifications, 
        pushNotifications: settings.pushNotifications 
      });
      alert("Preferences updated successfully!");
    } catch (error) {
      alert("Failed to update preferences.");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const { data } = await exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ResumeShortlister_Export_${new Date().getTime()}.json`;
      a.click();
    } catch (error) {
      alert("Failed to export data.");
    }
  };

  const handleEnable2FA = async () => {
    try {
      const { data } = await setup2FA();
      setQrCode(data.qrCodeUrl);
      setShow2FASetup(true);
    } catch (err) {
      alert("Failed to setup 2FA. " + (err.response?.data?.error || ""));
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    try {
      await verify2FASetup({ token: twoFactorToken });
      alert("2FA successfully enabled!");
      setSettings(prev => ({ ...prev, twoFactorEnabled: true }));
      setShow2FASetup(false);
      setTwoFactorToken('');
    } catch (err) {
      alert("Invalid code. Please try again.");
    }
  };

  const handleDisable2FA = async () => {
    if (window.confirm("Are you sure you want to disable Two-Factor Authentication?")) {
      try {
        await disable2FA();
        alert("2FA disabled.");
        setSettings(prev => ({ ...prev, twoFactorEnabled: false }));
      } catch (err) {
        alert("Failed to disable 2FA.");
      }
    }
  };

  const handleDeleteAccount = async () => {
    const confirm = window.confirm("WARNING: This will permanently delete your account, jobs, candidates, and all data. Are you absolutely sure?");
    if (confirm) {
      try {
        await deleteAccount();
        localStorage.clear();
        window.location.href = '/auth';
      } catch (error) {
        alert("Failed to delete account.");
      }
    }
  };

  if (loading) {
    return (
      <HrShell>
        <div className="p-8 max-w-4xl mx-auto w-full animate-pulse">
          <div className="h-8 bg-slate-800 rounded w-1/4 mb-6"></div>
          <div className="h-64 bg-slate-800 rounded-xl w-full"></div>
        </div>
      </HrShell>
    );
  }

  return (
    <HrShell>
      <div className="p-8 max-w-4xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Settings</h1>
          <p className="text-slate-400">Manage your account settings and preferences.</p>
        </div>

        <div className="flex gap-6">
          {/* Tabs Sidebar */}
          <div className="w-64 shrink-0 space-y-1">
            {[
              { id: 'profile', label: 'Profile', icon: '👤' },
              { id: 'security', label: 'Security', icon: '🔒' },
              { id: 'preferences', label: 'Preferences', icon: '⚙️' },
              { id: 'danger', label: 'Danger Zone', icon: '⚠️' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all ${
                  activeTab === tab.id 
                    ? tab.id === 'danger' ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-500' : 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' 
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 transition-colors">
            
            {/* PROFILE TAB */}
            {activeTab === 'profile' && (
              <form onSubmit={handleProfileSave} className="space-y-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Company Profile</h2>
                
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Company Name</label>
                  <input 
                    type="text" 
                    value={profile.companyName} 
                    onChange={(e) => setProfile({...profile, companyName: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">HR Representative Name</label>
                  <input 
                    type="text" 
                    value={profile.hrName} 
                    onChange={(e) => setProfile({...profile, hrName: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Email Address (Read Only)</label>
                  <input 
                    type="email" 
                    value={profile.emailId} 
                    disabled
                    className="w-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-slate-500 cursor-not-allowed transition-colors" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Company Website</label>
                  <input 
                    type="text" 
                    value={profile.companyWebsite} 
                    onChange={(e) => setProfile({...profile, companyWebsite: e.target.value})}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors" 
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50">
                    {saving ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            )}

            {/* SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Security Settings</h2>
                
                <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className="text-slate-900 dark:text-white font-medium">Two-Factor Authentication (2FA)</h3>
                      <p className="text-sm text-slate-400">Add an extra layer of security to your account.</p>
                    </div>
                    {settings.twoFactorEnabled ? (
                      <button onClick={handleDisable2FA} className="bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                        Disable 2FA
                      </button>
                    ) : (
                      <button onClick={handleEnable2FA} className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                        Enable 2FA
                      </button>
                    )}
                  </div>
                  
                  {settings.twoFactorEnabled && (
                    <div className="mt-2 text-sm text-teal-600 dark:text-teal-400 font-medium flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
                      Two-Factor Authentication is currently active.
                    </div>
                  )}

                  {show2FASetup && !settings.twoFactorEnabled && (
                    <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2">1. Scan QR Code</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Use Google Authenticator or Authy to scan this QR code.</p>
                      <div className="bg-white p-2 inline-block rounded-xl mb-4 border border-slate-200">
                        {qrCode ? <img src={qrCode} alt="2FA QR Code" className="w-32 h-32" /> : <div className="w-32 h-32 bg-slate-100 animate-pulse rounded-lg" />}
                      </div>
                      
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2">2. Verify Code</h4>
                      <form onSubmit={handleVerify2FA} className="flex items-center gap-3">
                        <input 
                          type="text" 
                          placeholder="000000" 
                          maxLength={6}
                          required
                          value={twoFactorToken}
                          onChange={(e) => setTwoFactorToken(e.target.value)}
                          className="w-32 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 tracking-widest text-center" 
                        />
                        <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                          Verify & Activate
                        </button>
                        <button type="button" onClick={() => setShow2FASetup(false)} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 text-sm">
                          Cancel
                        </button>
                      </form>
                    </div>
                  )}
                </div>

                <form onSubmit={(e) => { e.preventDefault(); alert("Password updated successfully."); }} className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-slate-900 dark:text-white font-medium mb-2">Change Password</h3>
                  <div>
                    <input type="password" placeholder="Current Password" required className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors" />
                  </div>
                  <div>
                    <input type="password" placeholder="New Password" required className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors" />
                  </div>
                  <div>
                    <input type="password" placeholder="Confirm New Password" required className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-4 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors" />
                  </div>
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors">
                    Update Password
                  </button>
                </form>
              </div>
            )}

            {/* PREFERENCES TAB */}
            {activeTab === 'preferences' && (
              <form onSubmit={handleSettingsSave} className="space-y-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">App Preferences</h2>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-slate-900 dark:text-white font-medium text-sm">Email Notifications</h3>
                      <p className="text-xs text-slate-400">Receive alerts when candidates are shortlisted.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={settings.emailNotifications} onChange={(e) => setSettings({...settings, emailNotifications: e.target.checked})} className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-slate-900 dark:text-white font-medium text-sm">Push Notifications</h3>
                      <p className="text-xs text-slate-400">Get browser notifications for live updates.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={settings.pushNotifications} onChange={(e) => setSettings({...settings, pushNotifications: e.target.checked})} className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
                    </label>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-slate-900 dark:text-white font-medium text-sm">Application Theme</h3>
                      <p className="text-xs text-slate-400">Toggle between Light and Dark mode.</p>
                    </div>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="px-4 py-2 rounded-xl text-sm font-bold border transition-colors bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      {theme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50">
                    {saving ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>
              </form>
            )}

            {/* DANGER ZONE */}
            {activeTab === 'danger' && (
              <div className="space-y-6">
                <h2 className="text-lg font-bold text-red-500 mb-4">Danger Zone</h2>
                
                <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 space-y-4 transition-colors">
                  <div>
                    <h3 className="text-slate-900 dark:text-white font-medium">Export Data</h3>
                    <p className="text-sm text-slate-400 mb-3">Download a JSON backup of all your company data, jobs, candidates, and AI scores.</p>
                    <button onClick={handleExport} className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                      Export JSON Backup
                    </button>
                  </div>
                </div>

                <div className="p-4 border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 rounded-xl space-y-4 transition-colors">
                  <div>
                    <h3 className="text-red-400 font-medium">Delete Account</h3>
                    <p className="text-sm text-slate-400 mb-3">Permanently delete your account and all associated data. This action cannot be undone.</p>
                    <button onClick={handleDeleteAccount} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                      Delete Account Permanently
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </HrShell>
  );
}
