const prisma = require('../prisma/client');
const MAX_INFRACTIONS = 3;

const logTelemetry = async (req, res) => {
  try {
    const { candidateId } = req.user;
    const { eventType, metricPayload } = req.body;

    const candidate = await prisma.candidate.findUnique({ where: { id: candidateId } });
    if (!candidate) return res.status(404).json({ error: "Candidate not found" });

    const newCount = candidate.infractionCount + 1;
    let logArr = Array.isArray(candidate.infractionLog) ? candidate.infractionLog : [];

    if (newCount >= MAX_INFRACTIONS) {
      logArr.push({ eventType, timestamp: Date.now(), penalty: true, metricPayload });
      
      await prisma.candidate.update({
        where: { id: candidateId },
        data: {
          currentPhase: 'CLOSED',
          penaltyTriggered: true,
          infractionCount: newCount,
          infractionLog: logArr
        }
      });

      return res.status(403).json({ error: "Maximum proctoring infractions breached. Exam forcefully closed." });
    }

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
    console.error('[proctoringController:logTelemetry]', error);
    res.status(500).json({ error: "Telemetry Sync Failure" });
  }
};

module.exports = { logTelemetry };
