'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useProctoring } from '@/hooks/useProctoring';

const TOTAL_TIME = 20 * 60; // 20 minutes in seconds

export default function Phase4_AptitudeArena({ questions, onStartTest, onSubmit }) {
  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [penaltyLockout, setPenaltyLockout] = useState(false);
  const timerRef = useRef(null);

  const handlePenalty = useCallback(() => {
    setPenaltyLockout(true);
    clearInterval(timerRef.current);
    // Auto-submit with empty answers
    onSubmit([], { aiScore: 50, aptScore: 0 });
  }, [onSubmit]);

  const { infractions } = useProctoring({ onPenalty: handlePenalty });

  const handleStart = async () => {
    await onStartTest();
    setStarted(true);
  };

  // Timer countdown
  useEffect(() => {
    if (!started) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [started]);

  const handleAutoSubmit = () => {
    const responses = Object.entries(answers).map(([qi, ai]) => ({ questionIndex: qi, answerIndex: ai }));
    const score = questions.length > 0
      ? Math.round((responses.filter(r => r.answerIndex === questions[r.questionIndex]?.correctOptionIndex).length / questions.length) * 100)
      : 0;
    clearInterval(timerRef.current);
    onSubmit(responses, { aiScore: 75, aptScore: score });
  };

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const progressPct = questions.length > 0 ? ((currentQ) / questions.length) * 100 : 0;

  // Pre-test view
  if (!started) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full border-2 border-teal-500/30 flex items-center justify-center mb-8">
          <svg className="w-10 h-10 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">Aptitude Testing Arena</h2>
        <p className="text-slate-400 mb-8">AI-generated questions tailored to your role</p>

        <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-800/40 p-6 mb-6 text-left">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Test Guidelines</h3>
          <div className="grid grid-cols-2 gap-4 text-sm mb-5">
            <div className="flex justify-between border-b border-slate-700/50 pb-3">
              <span className="text-slate-500">Questions</span>
              <span className="text-white font-semibold">10 multiple choice</span>
            </div>
            <div className="flex justify-between border-b border-slate-700/50 pb-3">
              <span className="text-slate-500">Duration</span>
              <span className="text-white font-semibold">20 minutes</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Passing Score</span>
              <span className="text-white font-semibold">65 / 100</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Auto-Submit</span>
              <span className="text-white font-semibold">On timer expiry</span>
            </div>
          </div>
          <div className="rounded-xl bg-yellow-900/10 border border-yellow-800/30 p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M12 3a9 9 0 110 18A9 9 0 0112 3z"/>
              </svg>
              <div>
                <p className="text-sm font-semibold text-yellow-400 mb-2">Anti-Cheat Proctoring Active</p>
                <ul className="space-y-1 text-xs text-slate-400">
                  <li>• Tab switching triggers a warning (3 warnings = auto-submit)</li>
                  <li>• Fullscreen mode is enforced during the test</li>
                  <li>• Timer continues if you navigate away</li>
                  <li>• Do not refresh the page — your session will be lost</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <button onClick={handleStart}
          className="w-full max-w-xl rounded-2xl bg-gradient-to-r from-indigo-700 to-teal-700 py-4 text-sm font-bold text-white hover:from-indigo-600 hover:to-teal-600 transition-all flex items-center justify-center gap-3">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/>
          </svg>
          Start Test — Enter Fullscreen
        </button>
      </div>
    );
  }

  // Penalty lockout
  if (penaltyLockout) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-center">
        <div className="max-w-md rounded-2xl border border-red-900/50 bg-red-900/10 p-10">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-900/30 flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
          </div>
          <h3 className="text-xl font-bold text-red-400 mb-3">Exam Terminated</h3>
          <p className="text-slate-400 text-sm">Maximum proctoring infractions reached. Your exam has been automatically submitted.</p>
        </div>
      </div>
    );
  }

  const q = questions[currentQ];
  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="min-h-[500px] relative">
      {/* Meta bar */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <span className="text-slate-500 text-sm">Question</span>
          <span className="text-2xl font-bold text-white">{currentQ + 1}</span>
          <span className="text-slate-500 text-sm">/{questions.length || 10}</span>
          {/* Progress bar */}
          <div className="w-24 h-1.5 bg-slate-800 rounded-full ml-2">
            <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-6">
          {/* Timer */}
          <div className={`flex items-center gap-2 ${timeLeft < 120 ? 'text-red-400' : 'text-slate-300'}`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <span className="font-mono font-bold text-lg">{formatTime(timeLeft)}</span>
          </div>
          {/* Infraction counter */}
          {infractions > 0 && (
            <div className="flex items-center gap-2 text-yellow-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M12 3a9 9 0 110 18A9 9 0 0112 3z"/>
              </svg>
              <span className="text-sm font-semibold">{infractions}/3 Warnings</span>
            </div>
          )}
        </div>
      </div>

      {/* Question card */}
      {q ? (
        <div>
          <div className="mb-6">
            <p className="text-xs font-bold tracking-widest text-teal-500 mb-3">TECHNICAL QUESTION {currentQ + 1}</p>
            <p className="text-lg font-medium text-white leading-relaxed">{q.questionText}</p>
          </div>
          <div className="space-y-3">
            {q.options?.map((opt, oi) => (
              <button key={oi} onClick={() => setAnswers(p => ({ ...p, [currentQ]: oi }))}
                className={`w-full rounded-xl border px-5 py-4 text-left text-sm font-medium transition-all
                  ${answers[currentQ] === oi
                    ? 'border-indigo-500 bg-indigo-500/20 text-white'
                    : 'border-slate-700 bg-slate-800/30 text-slate-300 hover:border-slate-500 hover:bg-slate-800/60'}`}>
                <span className={`inline-flex mr-3 w-6 h-6 rounded-full items-center justify-center text-xs font-bold
                  ${answers[currentQ] === oi ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-400'}`}>
                  {letters[oi]}
                </span>
                {opt}
              </button>
            ))}
          </div>

          {/* Navigation */}
          <div className="mt-8 flex items-center justify-between">
            <button onClick={() => setCurrentQ(p => Math.max(0, p - 1))} disabled={currentQ === 0}
              className="px-5 py-2.5 rounded-xl border border-slate-700 text-sm font-medium text-slate-400 hover:bg-slate-800 disabled:opacity-30 transition-all">
              Previous
            </button>
            {currentQ < (questions.length || 1) - 1 ? (
              <button onClick={() => setCurrentQ(p => p + 1)} disabled={answers[currentQ] === undefined}
                className="px-5 py-2.5 rounded-xl bg-teal-600 text-sm font-bold text-white hover:bg-teal-500 disabled:opacity-50 transition-all">
                Next Question
              </button>
            ) : (
              <button onClick={handleAutoSubmit}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 text-sm font-bold text-white hover:from-indigo-500 hover:to-teal-500 transition-all">
                Submit Test
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="w-10 h-10 rounded-full border-2 border-teal-500 border-t-transparent spin-ring mb-4" />
          <p className="text-slate-400">Loading questions…</p>
        </div>
      )}
    </div>
  );
}
