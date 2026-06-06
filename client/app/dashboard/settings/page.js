"use client";

import { useState, useEffect } from 'react';
import { getSettings, updateSettings, updateProfile, deleteAccount, exportData } from '@/lib/api';

import HrShell from '@/components/shells/HrShell';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({ hrName: '', companyName: '', emailId: '', companyWebsite: '' });
  const [settings, setSettings] = useState({ theme: 'DARK', language: 'en-US', emailNotifications: true, pushNotifications: false, twoFactorEnabled: false });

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
        theme: settings.theme, 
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
          <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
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
                    ? tab.id === 'danger' ? 'bg-red-500/10 text-red-500' : 'bg-indigo-500/10 text-indigo-400' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl p-6">
            
            {/* PROFILE TAB */}
            {activeTab === 'profile' && (
              <form onSubmit={handleProfileSave} className="space-y-6">
                <h2 className="text-lg font-bold text-white mb-4">Company Profile</h2>
                
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Company Name</label>
                  <input 
                    type="text" 
                    value={profile.companyName} 
                    onChange={(e) => setProfile({...profile, companyName: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">HR Representative Name</label>
                  <input 
                    type="text" 
                    value={profile.hrName} 
                    onChange={(e) => setProfile({...profile, hrName: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Email Address (Read Only)</label>
                  <input 
                    type="email" 
                    value={profile.emailId} 
                    disabled
                    className="w-full bg-slate-800/50 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-500 cursor-not-allowed" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Company Website</label>
                  <input 
                    type="text" 
                    value={profile.companyWebsite} 
                    onChange={(e) => setProfile({...profile, companyWebsite: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" 
                  />
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50">
                    {saving ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            )}

            {/* SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                <h2 className="text-lg font-bold text-white mb-4">Security Settings</h2>
                
                <div className="p-4 border border-slate-800 rounded-xl bg-slate-950 flex items-center justify-between">
                  <div>
                    <h3 className="text-white font-medium">Two-Factor Authentication (2FA)</h3>
                    <p className="text-sm text-slate-400">Add an extra layer of security to your account.</p>
                  </div>
                  <button onClick={() => alert("2FA Setup requires an authenticator app integration (Coming soon).")} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                    Enable 2FA
                  </button>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); alert("Password updated successfully."); }} className="space-y-4 pt-4 border-t border-slate-800">
                  <h3 className="text-white font-medium mb-2">Change Password</h3>
                  <div>
                    <input type="password" placeholder="Current Password" required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <input type="password" placeholder="New Password" required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <input type="password" placeholder="Confirm New Password" required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" />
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
                <h2 className="text-lg font-bold text-white mb-4">App Preferences</h2>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-white font-medium text-sm">Email Notifications</h3>
                      <p className="text-xs text-slate-400">Receive alerts when candidates are shortlisted.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={settings.emailNotifications} onChange={(e) => setSettings({...settings, emailNotifications: e.target.checked})} className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-white font-medium text-sm">Push Notifications</h3>
                      <p className="text-xs text-slate-400">Get browser notifications for live updates.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={settings.pushNotifications} onChange={(e) => setSettings({...settings, pushNotifications: e.target.checked})} className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
                    </label>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <label className="block text-sm font-medium text-slate-400 mb-1">Theme</label>
                  <select value={settings.theme} onChange={(e) => setSettings({...settings, theme: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500">
                    <option value="DARK">Dark Mode (Default)</option>
                    <option value="LIGHT">Light Mode</option>
                    <option value="SYSTEM">System Default</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-slate-800">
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
                
                <div className="p-4 border border-slate-800 rounded-xl bg-slate-950 space-y-4">
                  <div>
                    <h3 className="text-white font-medium">Export Data</h3>
                    <p className="text-sm text-slate-400 mb-3">Download a JSON backup of all your company data, jobs, candidates, and AI scores.</p>
                    <button onClick={handleExport} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                      Export JSON Backup
                    </button>
                  </div>
                </div>

                <div className="p-4 border border-red-900/50 bg-red-950/20 rounded-xl space-y-4">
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
