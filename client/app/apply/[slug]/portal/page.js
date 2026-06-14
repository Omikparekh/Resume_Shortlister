'use client';
import { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/context/AppContext';
import { getCandidateStatus, uploadResume, generateQuestions, submitAnswers, getPublicJobConfig } from '@/lib/api';
import CandidateShell from '@/components/shells/CandidateShell';
import Phase2_ResumeUpload from '@/components/candidate/Phase2_ResumeUpload';
import Phase3_AIScreening from '@/components/candidate/Phase3_AIScreening';
import Phase4_AptitudeArena from '@/components/candidate/Phase4_AptitudeArena';
import Phase5_Processing from '@/components/candidate/Phase5_Processing';
import Phase6_Outcome from '@/components/candidate/Phase6_Outcome';

const STAGE_MAP = { APPLIED: 1, SCREENING_CLEARED: 5, CLOSED: 5 };

export default function CandidatePortalPage({ params }) {
  const { slug } = params;
  const { candidateUser, jobConfig, setJobConfig } = useApp();
  const [phase, setPhase] = useState('RESUME'); // RESUME | AI_SCREENING | APTITUDE | PROCESSING | OUTCOME
  const [candidateStatus, setCandidateStatus] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [outcomeData, setOutcomeData] = useState(null);

  useEffect(() => {
    let intervalId;

    const loadData = async () => {
      try {
        // Fetch latest job config to ensure real-time UI updates if HR edits the job
        const configRes = await getPublicJobConfig(slug);
        setJobConfig(configRes.data);

        const res = await getCandidateStatus();
        setCandidateStatus(res.data.candidate);
        
        // Only override phase if it's materially different to avoid interrupting tests
        if (res.data.candidate.currentPhase === 'CLOSED') {
          setPhase('OUTCOME');
          setOutcomeData({ passed: false, ...res.data.candidate });
        } else if (res.data.candidate.currentPhase === 'SCREENING_CLEARED') {
          setPhase('OUTCOME');
          setOutcomeData({ passed: true, ...res.data.candidate });
        }
      } catch (err) {
        console.error(err);
        if (err.response && err.response.status === 410) {
          setPhase('OUTCOME');
          setOutcomeData({ passed: false, message: "This recruitment line has been closed or terminated by the employer." });
        }
      }
    };
    
    // Initial load
    loadData();

    // Poll for live updates every 10 seconds
    intervalId = setInterval(loadData, 10000);

    return () => clearInterval(intervalId);
  }, [slug, setJobConfig]);

  const handleResumeUploaded = () => setPhase('AI_SCREENING');
  const handleScreeningPassed = () => setPhase('APTITUDE');
  const handleScreeningFailed = (data) => { setPhase('OUTCOME'); setOutcomeData({ passed: false, ...data }); };

  const handleTestStart = async () => {
    try {
      const res = await generateQuestions();
      setQuestions(res.data.questions);
    } catch { setQuestions([]); }
  };

  const handleTestSubmit = async (answers) => {
    setPhase('PROCESSING');
    try {
      const res = await submitAnswers(answers);
      const { passed, aptScore, aiScore } = res.data;
      setTimeout(() => {
        setPhase('OUTCOME');
        setOutcomeData({ passed, aptScore, aiScore });
      }, 4000);
    } catch (err) {
      setTimeout(() => {
        setPhase('OUTCOME');
        setOutcomeData({ passed: false, message: "Aptitude testing failed or encountered an error." });
      }, 4000);
    }
  };

  const stageIndex = { RESUME: 1, AI_SCREENING: 2, APTITUDE: 3, PROCESSING: 4, OUTCOME: 5 }[phase] || 1;
  const statusLabels = { RESUME: 'Resume Submission', AI_SCREENING: 'AI Screening in Progress', APTITUDE: 'Aptitude Testing Arena', PROCESSING: 'Processing Results', OUTCOME: 'Application Complete' };

  return (
    <CandidateShell
      companyBranding={jobConfig || {}}
      profileName={candidateUser?.candidateName || 'Alex Rivera'}
      currentStage={stageIndex}
      statusLabel={statusLabels[phase]}
    >
      {phase === 'RESUME' && <Phase2_ResumeUpload companyData={jobConfig} onUploaded={handleResumeUploaded} />}
      {phase === 'AI_SCREENING' && <Phase3_AIScreening onPass={handleScreeningPassed} onFail={handleScreeningFailed} />}
      {phase === 'APTITUDE' && (
        <Phase4_AptitudeArena questions={questions} onStartTest={handleTestStart} onSubmit={handleTestSubmit} />
      )}
      {phase === 'PROCESSING' && <Phase5_Processing />}
      {phase === 'OUTCOME' && <Phase6_Outcome data={outcomeData} />}
    </CandidateShell>
  );
}
