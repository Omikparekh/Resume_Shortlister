const secureTenantFilter = (activeHrSession) => {
  return {
    companyId: activeHrSession.userId,
    ...(activeHrSession.activeTargetJob && { jobId: activeHrSession.activeTargetJob })
  };
};

module.exports = { secureTenantFilter };
