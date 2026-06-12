const jwt = require('jsonwebtoken');

/**
 * Middleware to verify JSON Web Token from Authorization header
 */
const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access Denied: Authorization token required' 
      });
    }

    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access Denied: Bearer token is empty' 
      });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'kidzee_hochar_ranchi_jwt_token_secret_key_2026', (error, decoded) => {
      if (error) {
        return res.status(403).json({ 
          success: false, 
          message: 'Access Denied: Invalid or expired token' 
        });
      }
      
      // Sanitized admin info attached to request object
      req.admin = {
        id: decoded.id,
        email: decoded.email
      };
      
      next();
    });
  } catch (error) {
    console.error(`Auth Middleware error: ${error.message}`);
    return res.status(500).json({ 
      success: false, 
      message: 'Internal server error in verification' 
    });
  }
};

module.exports = verifyToken;
