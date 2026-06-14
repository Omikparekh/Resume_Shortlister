'use client';

export default function Phase6_Outcome({ data = {} }) {
  const { passed, aiScore, aptScore, message } = data;

  if (!passed) {
    const scores = [];
    if (aiScore !== undefined && aiScore !== null) {
      scores.push({ label: 'AI Resume Score', score: aiScore, threshold: 75 });
    }
    if (aptScore !== undefined && aptScore !== null) {
      scores.push({ label: 'Aptitude Score', score: aptScore, threshold: 65 });
    }

    return (
      <div className="flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-900/50 flex items-center justify-center mb-8 transition-colors duration-200">
          <svg className="w-10 h-10 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-red-700 dark:text-red-400 mb-3">Application Unsuccessful</h2>
        <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-md">
          {message || "Thank you for applying. Unfortunately, your application did not meet the minimum threshold requirements."}
        </p>

        {scores.length > 0 && (
          <div className="rounded-2xl border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10 p-8 w-full max-w-md mb-6 transition-colors duration-200">
            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-700 dark:text-slate-500 mb-5">Your Performance</h3>
            <div className="space-y-4">
              {scores.map(({ label, score, threshold }) => (
                <div key={label}>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-sm text-slate-600 dark:text-slate-400">{label}</span>
                    <span className={`text-sm font-bold ${score >= threshold ? 'text-teal-600 dark:text-teal-400' : 'text-red-600 dark:text-red-400'}`}>
                      {score} / 100
                      <span className="text-slate-500 dark:text-slate-500 font-normal ml-2 text-xs">(min: {threshold})</span>
                    </span>
                  </div>
                  <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${score >= threshold ? 'bg-teal-500' : 'bg-red-500'}`} style={{ width: `${score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-100 dark:bg-red-900/20 p-6 w-full max-w-md transition-colors duration-200">
          <p className="text-red-700 dark:text-red-400 font-bold text-lg">You are rejected.</p>
          <p className="text-slate-600 dark:text-slate-500 text-sm mt-2">All navigation and application controls are permanently locked.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center text-center">
      {/* Celebration */}
      <div className="w-24 h-24 rounded-full bg-teal-50 dark:bg-teal-500/20 border-2 border-teal-200 dark:border-teal-500/40 flex items-center justify-center mb-8 proctoring-ring transition-colors duration-200">
        <svg className="w-12 h-12 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
      </div>
      <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-indigo-500 dark:from-teal-400 dark:to-indigo-400 mb-3">
        Congratulations!
      </h2>
      <p className="text-2xl font-bold text-slate-900 dark:text-white mb-2">You are selected.</p>
      <p className="text-slate-600 dark:text-slate-400 mb-10 max-w-md">Your application cleared all screening stages. You have been added to the shortlisted finalists pool.</p>

      {/* Scores */}
      <div className="w-full max-w-md rounded-2xl border border-teal-200 dark:border-teal-500/20 bg-teal-50 dark:bg-teal-500/5 p-6 mb-8 transition-colors duration-200">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-700 dark:text-slate-500 mb-5">Final Scores</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <p className="text-4xl font-extrabold text-teal-600 dark:text-teal-400">{aiScore}</p>
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">AI Resume Score</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-extrabold text-indigo-600 dark:text-indigo-400">{aptScore}</p>
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">Aptitude Score</p>
          </div>
        </div>
      </div>

      {/* Interview Sync View */}
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 p-6 text-left transition-colors duration-200">
        <div className="flex items-center gap-2 mb-5">
          <span className="w-2 h-2 rounded-full bg-teal-500 dark:bg-teal-400 animate-pulse" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Live Interview Sync View</h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-start gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 transition-colors duration-200">
            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-sm flex-shrink-0">HR</div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white mb-1">Technical Interview Round</p>
              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  {data?.interviews?.[0] ? `${data.interviews[0].date} at ${data.interviews[0].time}` : 'To be scheduled by HR team'}
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
                  {data?.interviews?.[0] ? `Platform: ${data.interviews[0].platform}` : 'Video link will be sent to your Gmail'}
                </div>
              </div>
            </div>
            {data?.interviews?.[0] ? (
              <span className="text-xs font-medium text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-400/10 border border-teal-200 dark:border-teal-800/30 rounded-full px-2 py-1">Scheduled</span>
            ) : (
              <span className="text-xs font-medium text-yellow-700 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-400/10 rounded-full px-2 py-1">Pending</span>
            )}
          </div>
          <button 
            disabled={!data?.interviews?.[0]}
            onClick={() => {
              const link = data?.interviews?.[0]?.platform?.trim();
              if (!link) return;
              try {
                // Check if it looks like a URL (has no spaces, or starts with http)
                if (!link.includes(' ') && (link.includes('.') || link.startsWith('http'))) {
                  const url = link.startsWith('http') ? link : `https://${link}`;
                  window.open(url, '_blank');
                } else {
                  // If it's just text like "Google Meet", alert the candidate
                  alert(`Interview Platform: ${link}\n\nPlease wait for the HR team to send you the exact meeting link.`);
                }
              } catch (err) {
                console.error("Invalid URL:", err);
                alert("The meeting link provided by HR is invalid. Please contact the HR team.");
              }
            }}
            className={`w-full text-center text-sm font-bold py-2.5 rounded-xl transition-colors border ${
              data?.interviews?.[0]
                ? 'text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 bg-teal-50 dark:bg-teal-400/10 hover:bg-teal-100 dark:hover:bg-teal-400/20 border-teal-200 dark:border-teal-800/30 cursor-pointer'
                : 'text-slate-500 bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50 cursor-not-allowed opacity-50'
            }`}>
            Join Meeting
          </button>
          <p className="text-xs text-slate-500 text-center">
            {data?.interviews?.[0] 
              ? 'Your interview has been locked in. Make sure to join 5 minutes early!' 
              : 'You will receive an email at your registered Gmail ID with the interview details once scheduled by the HR team.'}
          </p>
        </div>
      </div>
    </div>
  );
}
