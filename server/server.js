require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');
const jobRoutes = require('./routes/jobRoutes');
const candidateRoutes = require('./routes/candidateRoutes');
const proctoringRoutes = require('./routes/proctoringRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const hrRoutes = require('./routes/hrRoutes');

const app = express();

// Global Security and Parsing Middlewares
app.use(helmet());
app.use(cors());

// Apply basic rate limiting for API routes (as per backend.md specification)
const rateLimit = require('express-rate-limit');
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5000, // Increased to 5000 to accommodate frequent polling (notifications, live tracking)
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routing Maps
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/candidate', candidateRoutes);
app.use('/api/proctoring', proctoringRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/hr', hrRoutes);

// Temporary route for testing
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
app.get('/api/debug-users', async (req, res) => {
  const users = await prisma.user.findMany({ include: { company: true } });
  res.json(users);
});

app.get('/api/debug-notifications', async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { companyId: '821a36fa-2a9c-4888-812a-1b121b134aaf' },
      orderBy: { createdAt: 'desc' }
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Global Error]', err.stack);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[SYSTEM] Resume Shortlister Backend initialized on port ${PORT}`);
});
