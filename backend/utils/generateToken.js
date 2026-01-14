const jwt = require('jsonwebtoken');

const generateToken = (userId, email, role, tenantId = null) => {
  return jwt.sign(
    { userId, email, role, tenantId },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
};

module.exports = generateToken;
