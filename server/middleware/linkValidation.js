const prisma = require('../prisma/client');

const evaluateCampaignValidity = async (req, res, next) => {
  try {
    const companySlug = req?.params?.companySlug || req?.body?.companySlug;
    if (!companySlug) {
      return res.status(400).json({ error: "Missing campaign token" });
    }

    const job = await prisma.jobCampaign.findUnique({
      where: { companySlug }
    });

    if (!job || job.isValid === false) {
      console.warn(`[TERMINATION EVENT] Blocked access to dead campaign: ${companySlug}`);
      return res.status(410).json({ error: "Recruitment Line Terminated - Campaign Dead" });
    }

    // Attach resolved job and tenant to request session for further use
    req.tenantSession = {
      verifiedTenantId: job.companyId,
      activeTargetJob: job.id
    };

    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Validity Verification Failed", details: error.message, stack: error.stack });
  }
};

module.exports = { evaluateCampaignValidity };
