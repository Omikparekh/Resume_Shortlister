const prisma = require('../prisma/client');
const { secureTenantFilter } = require('../middleware/tenantIsolation');

const createJob = async (req, res) => {
  try {
    const { jobTitle, skills, experienceMin, keywords } = req.body;
    const { verifiedTenantId, userId } = req.user;

    const slugBase = jobTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const companySlug = `${slugBase}-${Date.now().toString().slice(-6)}`;

    const job = await prisma.jobCampaign.create({
      data: {
        companyId: userId,
        jobTitle,
        skills,
        experienceMin,
        keywords,
        companySlug
      }
    });

    res.status(201).json({ message: "Job created successfully", companySlug: job.companySlug });
  } catch (error) {
    console.error('[jobController:createJob]', error);
    res.status(500).json({ error: "Failed to create job campaign" });
  }
};

const closeJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { verifiedTenantId, userId } = req.user;

    const job = await prisma.jobCampaign.findFirst({
      where: { id, companyId: userId }
    });

    if (!job) {
      return res.status(404).json({ error: "Job not found or access denied" });
    }

    await prisma.jobCampaign.update({
      where: { id },
      data: { isValid: false }
    });

    res.status(200).json({ message: "Recruitment line terminated successfully" });
  } catch (error) {
    console.error('[jobController:closeJob]', error);
    res.status(500).json({ error: "Failed to close job" });
  }
};

const getJobs = async (req, res) => {
  try {
    const { verifiedTenantId, userId } = req.user;
    
    const jobsRaw = await prisma.jobCampaign.findMany({
      where: { companyId: userId }
    });
    
    const candidateCounts = await prisma.candidate.groupBy({
      by: ['jobId'],
      _count: { id: true },
      where: { companyId: userId }
    });
    
    const countMap = candidateCounts.reduce((acc, curr) => {
      acc[curr.jobId] = curr._count.id;
      return acc;
    }, {});

    const jobs = jobsRaw.map(job => ({ ...job, _count: { candidates: countMap[job.id] || 0 } }));
    res.status(200).json({ jobs });
  } catch (error) {
    console.error('[jobController:getJobs]', error);
    res.status(500).json({ error: "Failed to retrieve jobs", details: error.message });
  }
};

const getPublicJobConfig = async (req, res) => {
  try {
    const { companySlug } = req.params;
    
    const job = await prisma.jobCampaign.findUnique({
      where: { companySlug },
      include: {
        company: {
          select: { companyName: true, companyWebsite: true }
        }
      }
    });

    if (!job || !job.isValid) {
      return res.status(410).json({ error: "Recruitment Line Terminated - Campaign Dead" });
    }

    res.status(200).json({
      jobTitle: job.jobTitle,
      skills: job.skills,
      experienceMin: job.experienceMin,
      companyName: job.company.companyName,
      companyWebsite: job.company.companyWebsite
    });
  } catch (error) {
    console.error('[jobController:getPublicJobConfig]', error);
    res.status(500).json({ error: "Failed to fetch job configuration" });
  }
};
const deleteJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const job = await prisma.jobCampaign.findFirst({
      where: { id, companyId: userId }
    });

    if (!job) {
      return res.status(404).json({ error: "Job not found or access denied" });
    }

    // Delete associated candidates to prevent foreign key constraint failures
    await prisma.candidate.deleteMany({
      where: { jobId: id, companyId: userId }
    });

    await prisma.jobCampaign.delete({
      where: { id }
    });

    res.status(200).json({ message: "Job posting deleted successfully" });
  } catch (error) {
    console.error('[jobController:deleteJob]', error);
    res.status(500).json({ error: "Failed to delete job" });
  }
};

module.exports = { createJob, closeJob, getJobs, getPublicJobConfig, deleteJob };
