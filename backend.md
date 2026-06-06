# Backend Architecture & System Specifications

## 1. System Overview & Architecture Topology

The **Resume Shortlister Platform** utilizes a highly decoupled, state-of-the-art backend architecture designed for the 2026–2030 enterprise SaaS landscape. It integrates a **Node.js/Express** routing core with a strictly isolated **PostgreSQL (Supabase)** data layer managed via **Prisma ORM**. The platform relies heavily on an asynchronous background job event router to offload heavy I/O tasks and interacts continuously with a specialized **AI Context Engine** for contextual parsing, scoring, and synthetic assessment generation.

### Operational Gatekeeper Matrix

| Stage | Data Visibility Tier | System Processing Component | Operational Gatekeeper |
| :--- | :--- | :--- | :--- |
| **Inbound Onboarding** | Public (Tenant Scoped) | Dynamic Scoping Protocol | White-Label Middleware |
| **Candidate Auth** | Zero-Trust | Payload Validator | JWT / OAuth Controller |
| **File Ingestion** | Encrypted Rest | Background Upload Hook | File Ingestion Gate (<5MB) |
| **Screening Loop** | Machine Only | AI Context Engine | Guard-Gate Router |
| **Aptitude Testing** | Candidate / Isolated | Browser Telemetry Listener | Proctoring Event Controller |
| **HR Unlock** | Authorized HR | Finalist Privacy Wall | Mathematical Handshake |

### File & Folder Structure

```text
/server
├── /config             # Environment configurations
├── /controllers        # Route handlers and business logic
│   ├── authController.js
│   ├── proctoringController.js
│   └── unlockController.js
├── /middleware         # Custom Express middleware
│   ├── dynamicScoping.js
│   ├── linkDeactivation.js
│   └── tenantIsolation.js
├── /prisma             # Prisma ORM Schema and configurations
│   ├── schema.prisma
│   └── client.js
├── /routes             # Express API route definitions
├── /services           # Background jobs and AI Context Engine integrations
├── /utils              # Helper functions and validators
├── .env                # Environment variables
├── package.json        # Dependencies and scripts
└── server.js           # Main application entry point
```

---

## 2. Strict Multi-Tenant Data Layer Isolation

Data boundaries are rigorously enforced across the ecosystem using a hard-locked tenant filter. Candidates and HR records are structurally segmented to prevent cross-tenant data leakage.

### Tenant Isolation Logic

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

### Explicit Prisma Schema (`schema.prisma`)

```prisma
// prisma/schema.prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL") // Supabase Connection String
  directUrl = env("DIRECT_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Company {
  id               String   @id @default(uuid())
  hrName           String
  companyName      String
  companyWebsite   String
  emailId          String   @unique
  password         String
  verifiedTenantId String   @unique @default(uuid())
  
  jobs             JobCampaign[]
  candidates       Candidate[]
  
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
}

model JobCampaign {
  id             String   @id @default(uuid())
  companyId      String
  jobTitle       String
  skills         String[]
  experienceMin  Int
  keywords       String[]
  isValid        Boolean  @default(true)
  companySlug    String   @unique
  
  company        Company  @relation(fields: [companyId], references: [id])
  candidates     Candidate[]

  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@index([companySlug])
  @@index([companyId])
}

model Candidate {
  id               String   @id @default(uuid())
  candidateName    String
  phoneNo          String   // Sanitized E.164 string
  gmailId          String   @unique // RFC 5322 primary key
  githubUsername   String?
  password         String
  currentPhase     Phase    @default(APPLIED)
  
  companyId        String
  jobId            String
  
  infractionCount  Int      @default(0)
  penaltyTriggered Boolean  @default(false)
  infractionLog    Json?    @default("[]")
  
  company          Company  @relation(fields: [companyId], references: [id])
  job              JobCampaign @relation(fields: [jobId], references: [id])

  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  @@index([companyId])
  @@index([jobId])
}

enum Phase {
  APPLIED
  SCREENING_CLEARED
  CLOSED
}
```

---

## 3. Core Middleware Engine & Gated Routing Policies

### Dynamic Company Scoping Middleware
This middleware intercepts public applications, resolving the unique `companySlug` to its exact multi-tenant configuration before routing.

```javascript
// middleware/dynamicScoping.js
const prisma = require('../prisma/client');

const dynamicCompanyScoping = async (req, res, next) => {
  try {
    const { companySlug } = req.params; // e.g., /apply/:companySlug
    
    if (!companySlug) {
      return res.status(400).json({ error: "Missing company tracking token." });
    }

    const targetCampaign = await prisma.jobCampaign.findUnique({
      where: { companySlug },
      select: { id: true, companyId: true, isValid: true }
    });
    
    if (!targetCampaign) {
      return res.status(404).json({ error: "Invalid recruitment campaign token." });
    }

    // Attach resolved tenant and job boundaries to request session
    req.tenantSession = {
      verifiedTenantId: targetCampaign.companyId,
      activeTargetJob: targetCampaign.id
    };

    next();
  } catch (error) {
    res.status(500).json({ error: "Internal Scoping Error" });
  }
};

module.exports = { dynamicCompanyScoping };
```

### Link Deactivation Engine Middleware
This functional middleware acts as the primary kill-switch for expired or closed recruitment drives.

```javascript
// middleware/linkDeactivation.js
const prisma = require('../prisma/client');

const evaluateCampaignValidity = async (req, res, next) => {
  try {
    const jobId = req.tenantSession?.activeTargetJob || req.params.jobId;
    const job = await prisma.jobCampaign.findUnique({ where: { id: jobId } });

    if (!job || job.isValid === false) {
      // Execute server-side termination string
      console.warn(`[TERMINATION EVENT] Blocked access to dead campaign: ${jobId}`);
      return res.status(410).json({ error: "Recruitment Line Terminated - Campaign Dead" });
    }

    next();
  } catch (error) {
    res.status(500).json({ error: "Validity Verification Failed" });
  }
};

module.exports = { evaluateCampaignValidity };
```

---

## 4. AI Context Engine & Parsing Pipelines

### Asynchronous Screening Loop
System mechanics process files and payload artifacts entirely in the background. The file ingestion hook offloads the parsed PDF/DOCX resume text strings, candidate GitHub metadata, and application payload to the **AI Context Engine** queue.
The asynchronous loop dynamically validates and vectorizes the skills against the masked job parameter keywords, generating the preliminary AI Alignment Score ($S_{ai}$).

### Structured Assessment Generator Schema
To enforce absolute system predictability, the dynamic aptitude question synthesis adheres to the following strict JSON validation format:

```json
{
  "questionId": "string (hashed alpha-numeric)",
  "questionText": "string (explicit technical scenario description)",
  "options": [
    "string",
    "string",
    "string",
    "string"
  ],
  "correctOptionIndex": "integer (0-3)"
}
```

---

## 5. State Machine Gating & Privacy Security Wall

### Proctoring Validation Logic
Monitors telemetry payload anomalies pushed via frontend active listeners during the aptitude evaluation.

```javascript
// controllers/proctoringController.js
const prisma = require('../prisma/client');

// Global infraction limit per tenant could be mapped, defaulting to 3
const MAX_INFRACTIONS = 3; 

const logTelemetryInfraction = async (req, res) => {
  try {
    const { candidateId } = req.user; 
    const { eventType, metricPayload } = req.body; 
    // eventType: 'BLUR' or 'VISIBILITY_CHANGE'

    const candidate = await prisma.candidate.findUnique({ where: { id: candidateId } });
    
    const newCount = candidate.infractionCount + 1;
    let logArr = candidate.infractionLog ? candidate.infractionLog : [];

    if (newCount >= MAX_INFRACTIONS) {
      logArr.push({ eventType, timestamp: Date.now(), penalty: true });
      
      // Execute automatic exam submission penalty database change
      await prisma.candidate.update({
        where: { id: candidateId },
        data: {
          currentPhase: 'CLOSED',
          penaltyTriggered: true,
          infractionCount: newCount,
          infractionLog: logArr
        }
      });

      return res.status(403).json({ 
        error: "Maximum proctoring infractions breached. Exam forcefully closed." 
      });
    }

    // Append standard telemetry infraction
    logArr.push({ eventType, metricPayload, timestamp: Date.now() });
    await prisma.candidate.update({
      where: { id: candidateId },
      data: {
        infractionCount: newCount,
        infractionLog: logArr
      }
    });

    res.status(200).json({ status: "Telemetry logged securely" });
  } catch (error) {
    res.status(500).json({ error: "Telemetry Sync Failure" });
  }
};

module.exports = { logTelemetryInfraction };
```

### Privacy Wall Drop Mechanism
Candidate data is fiercely protected and masked across the system. Recruiter dashboards receive no identifying variables until the candidate successfully bridges the **Mathematical Handshake**.

$$\text{Application Unlocked} \iff (S_{ai} \ge C_{ai}) \land (S_{apt} \ge C_{apt})$$

Where $S_{ai}$ is the AI resume alignment score, $C_{ai}$ is the minimum corporate requirement hurdle, $S_{apt}$ is the calculated aptitude test score, and $C_{apt}$ is the preset passing cutoff metric.

Upon crossing this threshold, the operational router actively unmasks and copies the document over to the HR visibility tier.

```javascript
// controllers/unlockController.js
const prisma = require('../prisma/client');

const evaluatePrivacyWallThreshold = async (req, res) => {
  try {
    const { candidateId, scorePayload } = req.body;
    const { s_ai, s_apt, c_ai, c_apt } = scorePayload;

    // Execute Mathematical Handshake Logic
    const applicationUnlocked = (s_ai >= c_ai) && (s_apt >= c_apt);

    if (!applicationUnlocked) {
      // Candidate failed. Remains strictly hidden and isolated.
      await prisma.candidate.update({
        where: { id: candidateId },
        data: { currentPhase: 'CLOSED' }
      });
      return res.status(403).json({ status: "Threshold failed. Privacy wall remains locked." });
    }

    // Threshold Met: Unmask profile by updating phase so it falls into HR query filters
    const clearedCandidate = await prisma.candidate.update({
      where: { id: candidateId },
      data: { currentPhase: 'SCREENING_CLEARED' }
    });

    res.status(200).json({ 
      status: "Privacy Wall Dropped. Profile securely transferred to HR Interface.",
      candidate: clearedCandidate
    });
  } catch (error) {
    res.status(500).json({ error: "Handshake Processing Error" });
  }
};

module.exports = { evaluatePrivacyWallThreshold };
```

---

## 6. Complete Production API Endpoint Map

| HTTP Method | Endpoint Route | Payload/Parameters Required | Applied Middleware | Database Core Mutation Action |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/b2b/register` | `hrName, companyName, emailId, password` | RateLimiter, SchemaValidator | Creates Company tenant & Master Admin profile |
| **POST** | `/api/hr/jobs/create` | `jobTitle, skills, experienceMin, keywords` | JWT Auth, HR Scoping | Inserts `JobCampaign` & issues `companySlug` |
| **GET** | `/apply/:companySlug` | `Params: companySlug` | Dynamic Scoping, Validity | Fetches white-label config |
| **POST** | `/api/candidate/onboard` | `candidateName, phoneNo, gmailId, pw` | Scoping, DataValidator | Instantiates `Candidate` profile record |
| **POST** | `/api/ingestion/upload` | `FormData: file (<5MB)` | JWT Auth, FileValidator | Uploads S3/BLOB, Triggers AI screening loop |
| **POST** | `/api/telemetry/infraction` | `eventType, metricPayload` | JWT Auth, ProctoringGate | Mutates `infractionCount`, applies UI penalty |
| **POST** | `/api/assessment/submit` | `responsesArray, scorePayload` | JWT Auth | Invokes Privacy Wall Drop mechanism controller |
| **GET** | `/api/hr/dashboard/live` | `Headers: Authorization` | JWT Auth, SecureTenant | Synchronizes unlocked profiles cross-tenant |
| **PUT** | `/api/hr/jobs/close/:id` | `Params: jobId` | JWT Auth, RoleGuard | Mutates `isValid: false`, activates 410 dead-link |
