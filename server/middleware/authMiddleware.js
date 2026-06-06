const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Bind the decoded user context to the request object
    req.user = decoded; 
    
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
};

const hrAuthMiddleware = (req, res, next) => {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'HR') {
      return res.status(403).json({ error: 'Forbidden: HR access required' });
    }
    next();
  });
};

const candidateAuthMiddleware = (req, res, next) => {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'CANDIDATE') {
      return res.status(403).json({ error: 'Forbidden: Candidate access required' });
    }
    next();
  });
};

module.exports = { authMiddleware, hrAuthMiddleware, candidateAuthMiddleware };
