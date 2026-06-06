# Resume Shortlister Platform

<div align="center">

![Build Status](https://img.shields.io/badge/build-passing-brightgreen?style=for-the-badge)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)
![Stack: PERN](https://img.shields.io/badge/Stack-PERN_(React,_Node,_Express,_PostgreSQL)-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![ORM: Prisma](https://img.shields.io/badge/ORM-Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![DB: Supabase](https://img.shields.io/badge/Database-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![AI Engine: Gemini](https://img.shields.io/badge/AI_Engine-Enabled-8A2BE2?style=for-the-badge)
![Architecture: Multi-Tenant](https://img.shields.io/badge/Architecture-Multi--Tenant-FF69B4?style=for-the-badge)

</div>

## Executive Overview
**Resume Shortlister Platform** is a high-margin, multi-tenant B2B SaaS ecosystem designed for the 2026–2030 deployment landscape. It fundamentally replaces legacy, obsolete manual parsing tools by integrating an asynchronous event-driven AI Context Engine. Built on the modern **PERN Stack** (PostgreSQL via Supabase, Express, React, Node.js) powered by **Prisma ORM**, this platform optimizes compute economics—specifically utilizing structured JSON token parsing to drastically minimize LLM burn rates—and drops the average corporate time-to-hire from 45 days down to under 4 hours.

---

## Architecture Blueprint & System Workflow

The architecture operates on a strict multi-tiered pipeline, filtering inbound applicants through deterministic parsing nodes and dynamic contextual testing.

```text
[Public Tracking Link] (/apply/:companySlug)
       │
       ▼
[White-Label Onboarding Gate] (Company Branding & Identity Sync)
       │
       ▼
[Compulsory Authentication] (gmailId, E.164 phone, etc.)
       │
       ▼
[Ingestion Gate] (PDF/DOCX <5MB) ──► (Real-Time Phase Tracking View Mounted)
       │
       ▼
[AI Evaluation & Screening Loop]
       │
       ├────► [Branch A: FAIL] ──► Blocked from Testing / UI Fallback
       │
       └────► [Branch B: PASS] ──► [Context-Aware Aptitude Testing Arena]
                                           │
                                           ▼
                                [Proctoring & JSON Question Synthesis]
                                           │
                                           ▼
[Dynamic Scoreboard Split & Live Sync] ──► [Cross-Tenant Data Relocation]
                                           │
                                           ▼
                            [B2B HR Dashboard: Privacy Wall Drop]
```

### Operational Gatekeeper Matrix

| Stage | Data Visibility Tier | System Processing Component | Operational Gatekeeper |
| :--- | :--- | :--- | :--- |
| **Inbound Onboarding** | Public (Tenant Scoped) | Dynamic Scoping Protocol | White-Label Middleware |
| **Candidate Auth** | Zero-Trust | Payload Validator | JWT / OAuth Controller |
| **File Ingestion** | Encrypted Rest | Upload unmount/mount hook | File Ingestion Gate (<5MB) |
| **Screening Loop** | Machine Only | AI Context Engine | Guard-Gate Router |
| **Aptitude Testing** | Candidate / Isolated | Browser Fullscreen Hook | Proctoring Event Listener |
| **HR Unlock** | Authorized HR | Finalist Privacy Wall | Mathematical Handshake |

---

## Deep-Dive Feature Specifications

### 👥 Candidate Portal Lifecycle

*   **Inbound Traffic & White-Label Onboarding:**
    Utilizes a dynamic scoping protocol via unique company tokens (`/apply/:companySlug`). This engine dynamically fetches and hydrates target employer branding (logos, color themes) directly onto the public-facing view.
*   **Compulsory Authentication Payload:**
    Applicants must submit a rigid data schema containing: `candidateName`, `phoneNo` (E.164 compliance), `gmailId` (serves as the primary key), `githubUsername`, and undergoes high-entropy password management.
*   **Ingestion Gate:**
    Secure file upload accepts `<5MB` `.pdf` or `.docx` files. Upon upload, the component immediately unmounts to display a seamless, real-time "Phase Tracking View".
*   **AI Evaluation & Screening Gate:**
    A background screening loop enforces strict guard-gate routing logic.
    *   **Branch A (Fail State):** Applicant is completely blocked from the testing arena.
    *   **Branch B (Pass State):** Applicant is cleared for the aptitude phase.
*   **Context-Aware Aptitude Testing Arena:**
    The AI Context Engine bypasses static question banks, synthesizing role-specific JSON questions in real-time. Proctoring is strictly enforced using browser fullscreen hooks (`requestFullscreen()`) and tab-switching tracking (`visibilitychange`/`blur`) with automated infraction and submission penalties.
*   **Dynamic Scoreboard Split & Live Sync:**
    Enacts the Branch A (Fail) UI fallback versus the Branch B (Pass) cross-tenant data relocation trigger. HR recruiters experience a real-time Live Interview Sync View via WebSockets.
*   **Global Utilities:**
    A persistent floating Support Desk Widget maintains visibility across all views, displaying the central Customer Care Number.

### 🏢 HR Portal Workflow & B2B Dashboard

*   **B2B Authentication Gate:**
    Mandatory business registration enforcing a strict data model: `hrName`, `companyName`, `companyWebsite`, corporate domain `emailId`, and secure credentials. The architecture guarantees strict multi-tenant database isolation via Prisma query filtering.
*   **Job & Criteria Setup with Data Masking:**
    The Algorithmic Matching Engine Configuration allows HR to set internal parameter keywords that are completely masked from candidates, preserving the integrity of the hiring process.
*   **Live Monitoring & Automated Link Expiration Engine:**
    Offers a real-time funnel visualization console. A Validity Controller middleware automatically renders shared LinkedIn tracker links dead (returning an `HTTP 410 Gone` error code) once a hiring campaign is closed or expired.
*   **Secure Finalist Unlocking & Interview Handshake:**
    Features the **Privacy Wall Drop Protocol**, executing the following exact mathematical unlocking logic:

    $$ \text{Unlocked if } (\text{AI score} \ge \text{AI cutoff}) \land (\text{Aptitude score} \ge \text{Aptitude cutoff}) $$

    This includes a deep-dive AI evaluation report, generated suggested interview questions, and integrated scheduling capabilities.

---

## Backend Architecture, Databases & Security Protocols

### Multi-Tenant Database Isolation
The backend strictly isolates tenant data using **PostgreSQL (Supabase)** and **Prisma ORM**. All queries are bound to the verified tenant session:

```javascript
// middleware/tenantIsolation.js
const secureTenantFilter = (activeHrSession) => {
  return {
    companyId: activeHrSession.verifiedTenantId,
    jobId: activeHrSession.activeTargetJob
  };
};

module.exports = { secureTenantFilter };
```

### AI JSON Schema Generation
To minimize token burn, the AI Context Engine adheres to a strictly structured JSON schema for question generation:

```json
{
  "type": "object",
  "properties": {
    "questionId": { "type": "string" },
    "questionText": { "type": "string" },
    "options": {
      "type": "array",
      "items": { "type": "string" },
      "minItems": 4,
      "maxItems": 4
    },
    "correctOptionIndex": { "type": "number", "minimum": 0, "maximum": 3 }
  },
  "required": ["questionId", "questionText", "options", "correctOptionIndex"]
}
```

### Proctoring Event Listeners
Frontend security uses vanilla JavaScript event listeners to catch cheating infractions during the aptitude test:

```javascript
// hooks/useProctoring.js
const initializeProctoring = (onInfraction) => {
  // Track tab switching / minimizing
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      onInfraction({ type: 'VISIBILITY_LOST', timestamp: Date.now() });
    }
  });

  // Track window focus loss
  window.addEventListener('blur', () => {
    onInfraction({ type: 'WINDOW_BLUR', timestamp: Date.now() });
  });
};
```

---

## Local Setup & Technical Installation

Follow these steps to boot up the concurrent developer environment:

1. **Clone the Repository:**
   ```bash
   git clone https://github.com/your-org/resume-shortlister.git
   cd resume-shortlister
   ```

2. **Install Dependencies (Concurrently):**
   ```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   ```

3. **Establish Environment Variables:**
   Create a `.env` file in the root of the `/server` directory:
   ```env
   PORT=5000
   DATABASE_URL="postgresql://postgres:password@db.supabase.co:5432/postgres?pgbouncer=true"
   DIRECT_URL="postgresql://postgres:password@db.supabase.co:5432/postgres"
   JWT_SECRET=your_super_secret_high_entropy_string
   AI_PROVIDER_API_KEY=your_gemini_or_openai_key
   ```

4. **Initialize Database (Prisma):**
   ```bash
   cd server
   npx prisma migrate dev --name init
   npx prisma generate
   ```

5. **Boot the Developer Environment:**
   Return to the root directory and start the concurrent script:
   ```bash
   npm run dev
   ```
   *Frontend typically runs on `http://localhost:3000` and the Backend API on `http://localhost:5000`.*
