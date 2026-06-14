const prisma = require('../prisma/client');
const MAX_INFRACTIONS = 3;

const logTelemetry = async (req, res) => {
  try {
    const { applicationId } = req.user;
    const { eventType, metricPayload } = req.body;

    const application = await prisma.application.findUnique({ where: { id: applicationId } });
    if (!application) return res.status(404).json({ error: "Application not found" });

    if (application.currentPhase === 'CLOSED') {
      return res.status(200).json({ status: "Application already closed, telemetry ignored" });
    }

    const newCount = application.infractionCount + 1;
    let logArr = Array.isArray(application.infractionLog) ? application.infractionLog : [];

    if (newCount >= MAX_INFRACTIONS) {
      logArr.push({ eventType, timestamp: Date.now(), penalty: true, metricPayload });
      
      await prisma.application.update({
        where: { id: applicationId },
        data: {
          currentPhase: 'CLOSED',
          penaltyTriggered: true,
          infractionCount: newCount,
          infractionLog: logArr
        }
      });

      return res.status(423).json({ error: "Maximum proctoring infractions breached. Exam forcefully closed." });
    }

    logArr.push({ eventType, metricPayload, timestamp: Date.now() });
    await prisma.application.update({
      where: { id: applicationId },
      data: {
        infractionCount: newCount,
        infractionLog: logArr
      }
    });

    res.status(200).json({ status: "Telemetry logged securely" });
  } catch (error) {
    console.error('[proctoringController:logTelemetry]', error);
    res.status(500).json({ error: "Telemetry Sync Failure" });
  }
};

module.exports = { logTelemetry };
