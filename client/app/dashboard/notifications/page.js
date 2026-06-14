"use client";

import { useState, useEffect } from 'react';
import { getNotifications, markNotificationRead, deleteNotification } from '@/lib/api';

import HrShell from '@/components/shells/HrShell';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL'); // ALL, UNREAD, SYSTEM, INTERVIEW
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data } = await getNotifications();
      if (data.notifications) setNotifications(data.notifications);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationRead(id);
      if (id === 'all') {
        setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      } else {
        setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
      }
    } catch (error) {
      alert("Failed to mark as read");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id);
      if (id === 'all') {
        setNotifications([]);
      } else {
        setNotifications(notifications.filter(n => n.id !== id));
      }
    } catch (error) {
      alert("Failed to delete notification");
    }
  };

  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'URGENT': return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'HIGH': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'MEDIUM': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'LOW': default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === 'UNREAD' && n.isRead) return false;
    if (activeFilter === 'SYSTEM' && n.type !== 'SYSTEM') return false;
    if (activeFilter === 'INTERVIEW' && n.type !== 'INTERVIEW') return false;
    if (searchQuery && !n.title.toLowerCase().includes(searchQuery.toLowerCase()) && !n.message.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  if (loading) {
    return (
      <HrShell>
        <div className="p-8 max-w-4xl mx-auto w-full animate-pulse">
          <div className="h-8 bg-slate-800 rounded w-1/4 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-slate-800 rounded-xl w-full"></div>
            ))}
          </div>
        </div>
      </HrShell>
    );
  }

  return (
    <HrShell>
      <div className="p-8 max-w-4xl mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Notifications</h1>
            <p className="text-slate-500 dark:text-slate-400">Stay updated on your hiring pipelines.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => handleMarkAsRead('all')} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-white rounded-lg text-sm font-medium transition-colors">
              Mark all read
            </button>
            <button onClick={() => { if(window.confirm('Clear all notifications?')) handleDelete('all') }} className="px-4 py-2 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 text-red-600 dark:text-red-500 rounded-lg text-sm font-medium transition-colors">
              Clear all
            </button>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
            {['ALL', 'UNREAD', 'SYSTEM', 'INTERVIEW'].map(filter => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                  activeFilter === filter ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
          <div className="flex-1">
            <input 
              type="text" 
              placeholder="Search notifications..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>
        </div>

        <div className="space-y-4">
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-16 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 border-dashed">
              <span className="text-4xl block mb-4">📭</span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">No notifications</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm">You are all caught up!</p>
            </div>
          ) : (
            filteredNotifications.map(notification => (
              <div key={notification.id} className={`p-4 rounded-xl border transition-all ${notification.isRead ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800' : 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-500/30 shadow-lg dark:shadow-[0_0_15px_rgba(99,102,241,0.1)]'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1">
                    {!notification.isRead && (
                      <div className="w-2 h-2 rounded-full bg-indigo-500 mt-2 shrink-0 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>
                    )}
                    <div className={`flex-1 ${notification.isRead ? 'opacity-70' : ''}`}>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{notification.title}</h3>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border uppercase tracking-wide ${getPriorityColor(notification.priority)}`}>
                          {notification.priority}
                        </span>
                        <span className="text-xs text-slate-500 ml-auto">
                          {new Date(notification.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{notification.message}</p>
                      {notification.link && (
                        <a href={notification.link} className="inline-block mt-3 text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-medium">
                          View Details &rarr;
                        </a>
                      )}
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex flex-col gap-2 shrink-0">
                    {!notification.isRead && (
                      <button onClick={() => handleMarkAsRead(notification.id)} className="text-xs font-medium text-indigo-400 hover:text-indigo-300 p-1">
                        Mark Read
                      </button>
                    )}
                    <button onClick={() => handleDelete(notification.id)} className="text-xs font-medium text-slate-500 hover:text-red-400 p-1">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </HrShell>
  );
}
