import User from '../models/User.js';
import Student from '../models/Student.js';
import Professor from '../models/Professor.js';
import Batch from '../models/Batch.js';
import { signToken } from '../middleware/auth.js';

async function getProfileForUser(user) {
  if (user.role === 'professor') {
    return Professor.findOne({ user: user._id }).populate('subjects batches');
  }
  return Student.findOne({ user: user._id }).populate('batch');
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role, phone, department, batchId, rollNo, employeeId, designation } = req.body;

    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 6 characters) are required.' });
    }
    const cleanPhone = phone ? String(phone).trim() : '';
    if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (!['professor', 'student'].includes(role)) {
      return res.status(400).json({ error: 'Role must be either professor or student.' });
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      phone: cleanPhone,
      department: department?.trim() || 'Computer Science',
    });

    if (role === 'student') {
      let targetBatch = batchId ? await Batch.findById(batchId) : null;
      if (!targetBatch) {
        targetBatch = await Batch.findOne();
      }
      const generatedRoll = rollNo?.trim() || `CS${Math.floor(1000 + Math.random() * 9000)}`;
      await Student.create({
        user: user._id,
        rollNo: generatedRoll,
        batch: targetBatch._id,
        department: user.department,
        semester: targetBatch.semester || 5,
        phone: user.phone,
      });
    } else {
      const empId = employeeId?.trim() || `PROF-${Math.floor(200 + Math.random() * 799)}`;
      const batches = await Batch.find();
      await Professor.create({
        user: user._id,
        employeeId: empId,
        department: user.department,
        designation: designation?.trim() || 'Assistant Professor',
        phone: user.phone,
        batches: batches.map((b) => b._id),
      });
    }

    const profile = await getProfileForUser(user);
    const token = signToken(user._id, user.role);
    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(201).json({ token, user: safeUser, profile });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const profile = await getProfileForUser(user);
    const token = signToken(user._id, user.role);
    const safeUser = user.toObject();
    delete safeUser.password;

    res.json({ token, user: safeUser, profile });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const profile = await getProfileForUser(req.user);
    res.json({ user: req.user, profile });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, phone, department, designation, office, registrationNo } = req.body;
    if (name?.trim()) req.user.name = name.trim();
    if (phone !== undefined) req.user.phone = phone.trim();
    if (department?.trim()) req.user.department = department.trim();
    await req.user.save();

    if (req.user.role === 'professor' && req.professor) {
      if (phone !== undefined) req.professor.phone = phone.trim();
      if (department?.trim()) req.professor.department = department.trim();
      if (designation?.trim()) req.professor.designation = designation.trim();
      if (office?.trim()) req.professor.office = office.trim();
      await req.professor.save();
    } else if (req.user.role === 'student' && req.student) {
      if (phone !== undefined) req.student.phone = phone.trim();
      if (department?.trim()) req.student.department = department.trim();
      if (registrationNo !== undefined) req.student.registrationNo = registrationNo.trim();
      await req.student.save();
    }

    const profile = await getProfileForUser(req.user);
    res.json({ user: req.user, profile });
  } catch (err) {
    next(err);
  }
}
