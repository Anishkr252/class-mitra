import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Professor from '../models/Professor.js';
import Student from '../models/Student.js';

const JWT_SECRET = process.env.JWT_SECRET || 'smart_academic_dev_secret_change_in_prod';

export function signToken(userId, role) {
  return jwt.sign({ id: userId, role }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    req.user = user;
    if (user.role === 'professor') {
      req.professor = await Professor.findOne({ user: user._id });
    } else if (user.role === 'student') {
      req.student = await Student.findOne({ user: user._id });
    }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied: insufficient role permissions.' });
    }
    next();
  };
}
