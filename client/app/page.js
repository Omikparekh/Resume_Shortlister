'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';

export default function HomePage() {
  const { hrUser, candidateUser } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (hrUser) {
      router.replace('/dashboard');
    } else {
      router.replace('/auth');
    }
  }, [hrUser, router]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B132B] flex items-center justify-center">
      <div className="w-10 h-10 rounded-full border-2 border-teal-500 border-t-transparent spin-ring" />
    </div>
  );
}
