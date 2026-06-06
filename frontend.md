# Frontend Architecture & UX Specifications

## 1. Visual Branding System, Layouts, & Global Shells

The client-side interface is engineered using **Next.js / React** with **Tailwind CSS**. It employs a high-end corporate enterprise dark mode theme.

### Theme Definition
- **Background Tones:** Deep Navy (`#0B132B` / `#111827`)
- **Accent Highlights:** Teal (`#14B8A6`) for progress indicators and action links.
- **Text Tones:** Slate (`#94A3B8` for secondary, `#F1F5F9` for primary).

### File & Folder Structure

```text
/client
├── /app                  # Next.js App Router (Pages & Layouts)
│   ├── /apply/[slug]     # Candidate Entry Gate
│   ├── /dashboard        # HR Recruiter Dashboard
│   └── layout.jsx        # Root Layout
├── /components           # Reusable UI Components
│   ├── /auth             # Login and Onboarding gates
│   ├── /candidate        # Tracking, testing arena, outcomes
│   ├── /hr               # Charts, data tables, criteria
│   ├── /shared           # Support widget, loaders, errors
│   └── /shells           # CandidateShell, HrShell
├── /hooks                # Custom React Hooks
│   ├── useProctoring.js  
│   └── useWebSocketRecovery.js
├── /public               # Static assets, fallback logos
├── /styles               # Tailwind directives and globals.css
├── tailwind.config.js    # Tailwind theme and breakpoint configuration
└── package.json          # Dependencies and scripts
```

### Core Platform Shells

#### Candidate Master Workspace Shell
```jsx
// components/shells/CandidateShell.jsx
export default function CandidateShell({ children, companyBranding, profileName }) {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-teal-500/30">
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-900/80 px-6 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <img src={companyBranding.logoUrl} alt="Company Logo" className="h-8 w-auto" />
          <div className="h-4 w-px bg-slate-700"></div>
          <span className="text-sm font-medium text-slate-300">{companyBranding.jobTitle}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-teal-400">{profileName}</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6">{children}</main>
      {/* Persistent Support Desk Widget rendered via global layout */}
    </div>
  );
}
```

#### HR Recruiter Master Layout Shell
```jsx
// components/shells/HrShell.jsx
export default function HrShell({ children, profileName }) {
  return (
    <div className="flex min-h-screen bg-[#0B132B] text-slate-100">
      <aside className="w-64 flex-shrink-0 border-r border-slate-800 bg-[#111827]">
        {/* Navigation Rail Content */}
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-end border-b border-slate-800 bg-[#111827] px-6">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-teal-500/20 flex items-center justify-center text-teal-400 font-bold">
              {profileName.charAt(0)}
            </div>
            <span className="text-sm font-medium">{profileName}</span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  );
}
```

---

## 2. Entry Gate: Inbound Traffic & Dual-Authentication Architecture

### Inbound Domain Router Routing
External traffic lands on dynamic Next.js routes (e.g., `/apply/[companySlug]`). The `getServerSideProps` or Next.js App Router server component intercepts the `companySlug` parameter, fetches the tenant's white-label asset configuration from the API, and hydrates the client before the view mounts.

### The Dual Tab Switch Gate Component
```jsx
// components/auth/DualAuthGate.jsx
export default function DualAuthGate({ companyData }) {
  const [activeTab, setActiveTab] = useState('CANDIDATE'); // 'CANDIDATE' | 'HR'

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border border-slate-800 bg-[#111827] p-8 shadow-2xl">
      <div className="mb-8 flex rounded-lg bg-slate-800 p-1">
        <button 
          onClick={() => setActiveTab('HR')}
          className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${activeTab === 'HR' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
        >
          HR Recruiter Login
        </button>
        <button 
          onClick={() => setActiveTab('CANDIDATE')}
          className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${activeTab === 'CANDIDATE' ? 'bg-teal-500/20 text-teal-400' : 'text-slate-400'}`}
        >
          Candidate Login
        </button>
      </div>

      {activeTab === 'HR' && (
        <form className="space-y-4">
          <input type="email" placeholder="Corporate Email" className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500" required />
          <input type="password" placeholder="Password" className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500" required />
          <button className="w-full rounded-lg bg-teal-600 py-3 font-semibold text-white hover:bg-teal-500 transition-colors">Enter Dashboard</button>
        </form>
      )}

      {activeTab === 'CANDIDATE' && (
        <form className="space-y-4">
          <input type="text" placeholder="Full Name" className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white" required />
          <input type="tel" placeholder="Phone Number (e.g., +1234567890)" pattern="^\+[1-9]\d{1,14}$" className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white" required />
          <input type="email" placeholder="Primary Gmail ID" className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white" required />
          <input type="text" placeholder="GitHub Username" className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white" required />
          <button className="w-full rounded-lg bg-teal-600 py-3 font-semibold text-white hover:bg-teal-500 transition-colors">Begin Application</button>
        </form>
      )}

      {/* Explicit DEMO CREDENTIALS UI Wrapper */}
      <div className="mt-8 rounded-lg border border-dashed border-slate-700 bg-slate-800/50 p-4 text-center">
        <span className="text-xs font-bold tracking-wider text-slate-400">DEMO CREDENTIALS</span>
        <div className="mt-2 text-sm text-slate-300">
          <p>HR: admin@corp.com / admin123</p>
          <p>Candidate: test@gmail.com / +10000000000</p>
        </div>
      </div>
    </div>
  );
}
```

---

## 3. Complete HR Recruiter Dashboard Module

### Navigation Item 1: Overview Dashboard (`Recruitment Overview`)
- **KPI Metrics Layout Grid:** Cards displaying `Pipeline Volume`, real-time AI shortlisting percentages, and efficiency scores (`4.2h` time-to-hire velocity tracking).
- **Interactive Charts:** Integrated library (e.g., Recharts) for line charts tracking timeline trends over trailing 10-day cycles.
- **Recent Pipeline Activity:** A vertical chronological feed list tracking live backend events.

### Navigation Item 2: Job Postings Control Room (`Job Postings`)
- **Tab Views:** "Active Lines" vs "Legacy/Closed".
- **Data Table Layout:** Tracking job profiles, candidate queue counts running inside automated processing queues, and a toggle to close the line (triggers the `HTTP 410` Validity Controller).

### Navigation Item 3: Algorithmic Matching Profiler (`AI Screening Criteria`)
- **Inputs:** Dynamic arrays for technical skill matrices, weight adjustments, and minimum experience thresholds.
- **Explicit Layout Rule:** UI strictly states: *"Criteria explicitly masked from candidate-facing portals to prevent heuristic gaming."*

### Navigation Item 4: Secure Shortlisted Matrix (`Shortlisted Finalists`)
- **Table Grid:** Renders ONLY candidates who passed the mathematical handshake. Displays AI and Aptitude metrics.
- **Action Mechanisms:** Clicking a row opens a comprehensive breakdown layout providing deep-dive AI analytical reporting (strengths, resume anomalies, custom interview scripts).

### Navigation Item 5: Automated Handshake Portal (`Interview Scheduler`)
- **Split-View Calendar Layout:** Left pane: Date picker. Right pane: Time slots and scheduled targets.
- **Cards:** Renders profile targets, confirmation loops, and direct action triggers to link live virtual credentials to the candidate panel.

---

## 4. The 6-Stage Gated Candidate Lifecycle Workflow

### Master Horizontal Multi-Stage Step Indicator
```jsx
// components/candidate/TrackerBar.jsx
const stages = ['Registration', 'Resume', 'AI Screen', 'Aptitude', 'Review', 'Outcome'];
// Renders a flex row of elements. Active state highlights teal; completed state shows a checkmark; locked state remains slate-800.
```

### Stage 1: Registration Gate
Capture of compulsory payloads mapping to the `Candidate` schema, establishing session isolation configuration.

### Stage 2: Submission Gate (`Submit Your Resume`)
- **Interactivity Box:** Secure drag-and-drop file upload container supporting `.pdf`/`.docx` constraints under `<5MB`.
- **UI Transition:** Immediately unmounts from the DOM and initializes the "Phase Tracking View" upon upload fire.

### Stage 3: Automated Vetting Sandbox (`AI Resume Screening`)
- **Loading View:** Skeleton loaders and pulsing progress bars indicating text parsing and validation checks.
- **Conditional Render Guard:** If backend returns a fail state, blocks access, disables navigation, and mounts explicit fallback:
  ```jsx
  <div className="rounded-lg border border-red-900 bg-red-900/20 p-6 text-center">
    <h3 className="text-xl font-bold text-red-500">Your resume has been rejected.</h3>
  </div>
  ```
  If passed, the step status advances to unlocked.

### Stage 4: Secured Testing Sandbox (`Aptitude Testing Arena`)

#### Automated Anti-Cheat Screen Lock Proctoring Wrapper
```jsx
// components/candidate/ProctoringWrapper.jsx
import { useEffect, useState } from 'react';

export default function ProctoringWrapper({ children, onPenaltySubmission }) {
  const [infractions, setInfractions] = useState(0);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setInfractions(prev => prev + 1);
      }
    };

    const handleBlur = () => {
      setInfractions(prev => prev + 1);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    // Enforce Fullscreen on mount
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(e => console.error(e));
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  if (infractions >= 3) {
    onPenaltySubmission(); // Local lockout block & auto-submission
  }

  return (
    <div className="relative proctoring-arena min-h-[600px] w-full">
      {infractions > 0 && (
        <div className="absolute top-0 right-0 m-4 rounded bg-red-900/50 px-3 py-1 text-sm font-bold text-red-400 shadow-md">
          Infractions: {infractions}/3
        </div>
      )}
      {children}
    </div>
  );
}
```
- **Testing Interface:** A split viewport displaying the server countdown clock, progress indicator, and customized JSON-synthesized multiple-choice technical scenarios with radio inputs.

### Stage 5: Live Pipeline Ingestion Engine (`Processing Your Results`)
High-engagement structural loader view featuring animated ring spinners and status messaging confirming text score synchronization, rule-matching alignment checks, and cross-tenant relocation operations.

### Stage 6: Target Dynamic Outcome Matrix (`Outcome`)
- **Branch A (Negative Outcome):** 
  Render a performance scoreboard alongside a static fallback alert layout: *"You are rejected."* All navigation buttons and sidebars are permanently locked.
- **Branch B (Positive Outcome):** 
  Render a celebratory layout banner: *"Congratulations! You are selected."* Drops the privacy wall UI state, revealing an active "Live Interview Sync View" grid block containing assigned date parameters, timeline blocks, and meeting video link credentials.

---

## 5. Persistent Utilities, Error Handling & Breakpoints

### Global Support Desk Widget
```jsx
// components/shared/SupportWidget.jsx
export default function SupportWidget() {
  return (
    <a href="tel:+18005550199" className="fixed bottom-6 right-6 z-[999] flex h-14 w-14 items-center justify-center rounded-full bg-teal-600 text-white shadow-[0_0_15px_rgba(20,184,166,0.4)] hover:bg-teal-500 hover:scale-110 transition-all duration-300">
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
      </svg>
    </a>
  );
}
```

### Responsive Layout Execution Breakpoints
Explicit layout adaptations driven by Tailwind classes:
- **Mobile (`<768px`, default):** HR dashboard sidebar collapses behind a hamburger trigger (`hidden md:block`). Candidate tabular forms stack vertically. Split-pane testing sandboxes render as full-width block elements.
- **Tablet (`768px–1024px`, `md:`):** Dual Tab Auth gate constrained to `max-w-lg`. HR Sidebar shifts to a mini icon-only rail width.
- **Desktop (`1024px+`, `lg:`):** HR layouts expand into CSS Grid (`grid-cols-[250px_1fr]`). Candidate testing interface achieves the split-pane desktop configuration (left: technical scenario text, right: sticky metadata and clock).

### Form Validation & Edge Case Architecture
- **Input Masks:** The Phone number field regex dynamically reformats payload into E.164 compliance onChange.
- **Error States:** Invalid fields trigger localized Tailwind overrides (`border-red-500 focus:ring-red-500`) and reveal absolute positioned red tooltips detailing mismatched passwords.
- **File Constraints:** `react-dropzone` triggers a `Z-Index` React Modal overlay notifying users of file rejections if the payload exceeds 5MB or invalid mime types.
- **State Recovery:** Exam socket interruptions employ an exponential backoff reconnect hook (`useWebSocketRecovery()`). It masks the UI with an *"Establishing Secure Connection..."* loader overlay to guarantee proctoring state integrity during dropouts.
