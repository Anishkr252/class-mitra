import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Professor from '../models/Professor.js';
import Batch from '../models/Batch.js';
import { signToken } from '../middleware/auth.js';
import { sendEmailOtp, sendSmsOtp } from '../utils/otpSender.js';
import { syncAcademicClassForBatch, syncClassEnrollmentForStudent } from '../utils/academicSync.js';

function getGoogleClientId() {
  return process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '';
}

async function findOrCreateClassBatch(department, academicYear, semester) {
  const dept = department?.trim() || 'B.Tech CSE (Computer Science)';
  const yr = academicYear?.trim() || '2026-2027';
  const sem = Number(semester) || 1;
  let matched = await Batch.findOne({ department: dept, semester: sem, academicYear: yr });
  if (!matched) {
    const shortDept = dept.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'CLS';
    const code = `${shortDept}${sem}-${Date.now().toString().slice(-4)}`;
    matched = await Batch.create({
      name: `${dept} - Sem ${sem} (${yr})`,
      code,
      department: dept,
      semester: sem,
      academicYear: yr,
    });
  }
  await syncAcademicClassForBatch(matched);
  return matched;
}

async function getProfileForUser(user) {
  if (user.roleConfirmed === false) return null;
  if (user.role === 'professor') {
    return Professor.findOne({ user: user._id }).populate('subjects batches');
  }
  return Student.findOne({ user: user._id }).populate('batch');
}

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      department,
      batchId,
      semester,
      session,
      rollNo,
      registrationNo,
      employeeId,
      designation,
    } = req.body;

    const cleanEmail = email ? String(email).trim().toLowerCase() : '';
    if (!name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !password || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email address, and password (min 6 characters) are required.' });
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

    let cleanRollNo = '';
    let cleanRegNo = '';
    if (role === 'student') {
      cleanRollNo = rollNo ? String(rollNo).trim() : '';
      if (!/^\d{5}$/.test(cleanRollNo) || /^0{5}$/.test(cleanRollNo)) {
        return res.status(400).json({ error: 'Please enter a valid 5-digit roll number.' });
      }
      cleanRegNo = registrationNo ? String(registrationNo).trim() : '';
      if (!/^\d{11}$/.test(cleanRegNo) || /^0{11}$/.test(cleanRegNo)) {
        return res.status(400).json({ error: 'Please enter a valid 11-digit registration number.' });
      }
      const existingRoll = await Student.findOne({ rollNo: cleanRollNo });
      if (existingRoll) {
        return res.status(409).json({ error: 'A student with this roll number already exists.' });
      }
    }

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      phone: cleanPhone,
      department: department?.trim() || 'Computer Science',
    });

    try {
      if (role === 'student') {
        let targetBatch = batchId ? await Batch.findById(batchId) : null;
        if (!targetBatch) {
          targetBatch = await Batch.findOne();
        }
        const parsedSemester = Number(semester);
        const validSemester =
          Number.isInteger(parsedSemester) && parsedSemester >= 1 && parsedSemester <= 8 ? parsedSemester : 1;
        const cleanSession = session ? String(session).trim() : '';
        await Student.create({
          user: user._id,
          rollNo: cleanRollNo,
          registrationNo: cleanRegNo,
          batch: targetBatch._id,
          department: user.department,
          semester: validSemester,
          session: cleanSession,
          academicBatch: computeAcademicBatchForSemester(cleanSession, validSemester),
          phone: user.phone,
        });
      } else {
        const empId =
          employeeId?.trim() ||
          `PROF-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
        await Professor.create({
          user: user._id,
          employeeId: empId,
          department: user.department,
          designation: designation?.trim() || 'Assistant Professor',
          phone: user.phone,
          batches: [],
        });
      }
    } catch (profileErr) {
      await User.findByIdAndDelete(user._id);
      throw profileErr;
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
    const {
      name,
      phone,
      department,
      designation,
      office,
      semester,
      session,
      rollNo,
      registrationNo,
      teachingSemester,
      academicBatch,
    } = req.body;

    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      }
    }

    if (req.user.role === 'student' && req.student) {
      if (rollNo !== undefined) {
        const cleanRollNo = String(rollNo).trim();
        if (!/^\d{5}$/.test(cleanRollNo) || /^0{5}$/.test(cleanRollNo)) {
          return res.status(400).json({ error: 'Please enter a valid 5-digit roll number.' });
        }
        const existingRoll = await Student.findOne({ rollNo: cleanRollNo, _id: { $ne: req.student._id } });
        if (existingRoll) {
          return res.status(409).json({ error: 'A student with this roll number already exists.' });
        }
      }
      if (registrationNo !== undefined) {
        const cleanRegNo = String(registrationNo).trim();
        if (!/^\d{11}$/.test(cleanRegNo) || /^0{11}$/.test(cleanRegNo)) {
          return res.status(400).json({ error: 'Please enter a valid 11-digit registration number.' });
        }
      }
      if (semester !== undefined) {
        const parsedSemester = Number(semester);
        if (!Number.isInteger(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
          return res.status(400).json({ error: 'Please select a valid semester (1-8).' });
        }
      }
      if (academicBatch !== undefined && !String(academicBatch).trim()) {
        return res.status(400).json({ error: 'Please select a valid academic batch.' });
      }
    } else if (req.user.role === 'professor' && req.professor) {
      if (teachingSemester !== undefined) {
        const parsedSem = Number(teachingSemester);
        if (!Number.isInteger(parsedSem) || parsedSem < 1 || parsedSem > 8) {
          return res.status(400).json({ error: 'Please select a valid teaching semester (1-8).' });
        }
      }
      if (academicBatch !== undefined && !String(academicBatch).trim()) {
        return res.status(400).json({ error: 'Please select a valid academic batch.' });
      }
    }

    if (name?.trim()) req.user.name = name.trim();
    if (phone !== undefined) req.user.phone = String(phone).trim();
    if (department?.trim()) req.user.department = department.trim();
    await req.user.save();

    if (req.user.role === 'professor' && req.professor) {
      if (phone !== undefined) req.professor.phone = String(phone).trim();
      if (department?.trim()) req.professor.department = department.trim();
      if (designation?.trim()) req.professor.designation = designation.trim();
      if (office?.trim()) req.professor.office = office.trim();
      if (teachingSemester !== undefined) req.professor.teachingSemester = Number(teachingSemester);
      if (academicBatch !== undefined) req.professor.academicBatch = String(academicBatch).trim();
      if (teachingSemester !== undefined || academicBatch !== undefined) {
        req.professor.hasSelectedClass = true;
        if (!req.professor.batches || req.professor.batches.length === 0) {
          const dept = req.professor.department || 'B.Tech CSE (Computer Science)';
          const sem = req.professor.teachingSemester || 1;
          const yr = req.professor.academicBatch || '2026-2027';
          let matchedBatch = await Batch.findOne({ department: dept, semester: sem, academicYear: yr });
          if (!matchedBatch) {
            const shortDept = dept.replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'CLS';
            const code = `${shortDept}${sem}-${Date.now().toString().slice(-4)}`;
            matchedBatch = await Batch.create({
              name: `${dept} - Sem ${sem} (${yr})`,
              code,
              department: dept,
              semester: sem,
              academicYear: yr,
            });
          }
          req.professor.batches.addToSet(matchedBatch._id);
        }
      }
      await req.professor.save();
    } else if (req.user.role === 'student' && req.student) {
      if (phone !== undefined) req.student.phone = String(phone).trim();
      if (department?.trim()) req.student.department = department.trim();
      if (rollNo !== undefined) req.student.rollNo = String(rollNo).trim();
      if (registrationNo !== undefined) req.student.registrationNo = String(registrationNo).trim();
      if (semester !== undefined) req.student.semester = Number(semester);
      if (session !== undefined) req.student.session = String(session).trim();
      if (academicBatch !== undefined) {
        req.student.academicBatch = String(academicBatch).trim();
      } else if (semester !== undefined || session !== undefined) {
        req.student.academicBatch = computeAcademicBatchForSemester(
          req.student.session,
          req.student.semester
        );
      }
      if (semester !== undefined || academicBatch !== undefined) {
        req.student.hasSelectedClass = true;
        const matchedBatch = await findOrCreateClassBatch(
          req.student.department,
          req.student.academicBatch,
          req.student.semester
        );
        req.student.batch = matchedBatch._id;
      }
      await req.student.save();
      if (semester !== undefined || academicBatch !== undefined) {
        const currentBatch = await Batch.findById(req.student.batch);
        if (currentBatch) {
          await syncClassEnrollmentForStudent(req.student, currentBatch);
        }
      }
    }

    const profile = await getProfileForUser(req.user);
    res.json({ user: req.user, profile });
  } catch (err) {
    next(err);
  }
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

function computeAcademicBatchForSemester(session, semester = 1) {
  const match = String(session || '').match(/^(\d{4})-/);
  const now = new Date();
  const fallbackStart = now.getMonth() + 1 >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const baseYear = match ? Number(match[1]) : fallbackStart;
  const sem = Math.max(1, Math.min(8, Number(semester) || 1));
  const start = baseYear + Math.floor((sem - 1) / 2);
  return `${start}-${start + 1}`;
}

async function findUserByChannel(identifier, channel) {
  const value = String(identifier || '').trim();
  if (!value) return null;
  if (channel === 'email') {
    return User.findOne({ email: value.toLowerCase() }).select('+resetOtp +resetOtpExpires +resetOtpAttempts');
  }
  if (channel === 'phone') {
    const digits = value.replace(/\D/g, '');
    const cleanPhone = digits.length > 10 ? digits.slice(-10) : digits;
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) return null;
    return User.findOne({
      $or: [{ phone: cleanPhone }, { phone: `+91-${cleanPhone}` }, { phone: `+91${cleanPhone}` }],
    }).select('+resetOtp +resetOtpExpires +resetOtpAttempts');
  }
  return null;
}

export async function sendResetOtp(req, res, next) {
  try {
    const { identifier, channel } = req.body;
    if (!['email', 'phone'].includes(channel)) {
      return res.status(400).json({ error: 'Please select either email or mobile number.' });
    }
    if (!identifier?.trim()) {
      return res.status(400).json({
        error:
          channel === 'email'
            ? 'Please enter your registered Gmail/email.'
            : 'Please enter your registered 10-digit mobile number.',
      });
    }
    if (channel === 'phone') {
      const cleanPhone = String(identifier).replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit registered mobile number.' });
      }
    }

    const user = await findUserByChannel(identifier, channel);
    if (!user) {
      return res.status(404).json({
        error:
          channel === 'email'
            ? 'No account found with this email address.'
            : 'No account found with this registered mobile number.',
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    user.resetOtp = hashOtp(otp);
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.resetOtpAttempts = 0;
    await user.save();

    const delivery =
      channel === 'email'
        ? await sendEmailOtp({ to: user.email, name: user.name, otp })
        : await sendSmsOtp({ toPhone: user.phone, otp });

    if (!delivery.configured) {
      console.log(`[ClassMitra OTP] (${channel} provider not configured in .env) OTP for ${user.email} -> ${otp}`);
    }

    res.json({
      message: `OTP sent to your registered ${channel === 'email' ? 'Gmail/email' : 'mobile number'}.`,
      channel,
      maskedTarget:
        channel === 'email'
          ? user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3')
          : `******${user.phone.slice(-4)}`,
      ...(!delivery.configured && process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyResetOtp(req, res, next) {
  try {
    const { identifier, channel, otp } = req.body;
    if (!['email', 'phone'].includes(channel) || !identifier?.trim() || !/^\d{6}$/.test(String(otp || '').trim())) {
      return res.status(400).json({ error: 'Valid channel, identifier, and 6-digit OTP are required.' });
    }

    const user = await findUserByChannel(identifier, channel);
    if (!user || !user.resetOtp || !user.resetOtpExpires) {
      return res.status(400).json({ error: 'No active OTP request found. Please request a new OTP.' });
    }

    if (user.resetOtpExpires.getTime() < Date.now()) {
      user.resetOtp = undefined;
      user.resetOtpExpires = undefined;
      user.resetOtpAttempts = 0;
      await user.save();
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    if (user.resetOtp !== hashOtp(String(otp).trim())) {
      user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
      if (user.resetOtpAttempts >= 5) {
        user.resetOtp = undefined;
        user.resetOtpExpires = undefined;
        user.resetOtpAttempts = 0;
        await user.save();
        return res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new OTP.' });
      }
      await user.save();
      return res.status(400).json({ error: 'Invalid OTP. Please check and try again.' });
    }

    res.json({ verified: true, message: 'OTP verified successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function resetPasswordWithOtp(req, res, next) {
  try {
    const { identifier, channel, otp, newPassword } = req.body;
    if (!['email', 'phone'].includes(channel) || !identifier?.trim() || !/^\d{6}$/.test(String(otp || '').trim())) {
      return res.status(400).json({ error: 'Valid channel, identifier, and 6-digit OTP are required.' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const user = await findUserByChannel(identifier, channel);
    if (!user || !user.resetOtp || !user.resetOtpExpires) {
      return res.status(400).json({ error: 'No active OTP request found. Please request a new OTP.' });
    }

    if (user.resetOtpExpires.getTime() < Date.now()) {
      user.resetOtp = undefined;
      user.resetOtpExpires = undefined;
      user.resetOtpAttempts = 0;
      await user.save();
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    if (user.resetOtp !== hashOtp(String(otp).trim())) {
      user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
      await user.save();
      return res.status(400).json({ error: 'Invalid OTP. Please check and try again.' });
    }

    user.password = newPassword;
    user.resetOtp = undefined;
    user.resetOtpExpires = undefined;
    user.resetOtpAttempts = 0;
    await user.save();

    res.json({ message: 'Password changed successfully. You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
}

export async function googleAuth(req, res, next) {
  try {
    const { credential } = req.body;
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ error: 'Google ID token is required.' });
    }

    const clientId = getGoogleClientId();
    if (!clientId) {
      return res.status(500).json({ error: 'Google Sign-In is not configured on the server.' });
    }

    let payload;
    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired Google ID token.' });
    }

    const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true ||
      !validIssuers.includes(payload.iss) ||
      (payload.exp && payload.exp * 1000 < Date.now())
    ) {
      return res.status(401).json({ error: 'Google token verification failed.' });
    }

    const sub = String(payload.sub);
    const cleanEmail = String(payload.email).trim().toLowerCase();

    let user = await User.findOne({ googleSub: sub });
    if (!user) {
      const emailUser = await User.findOne({ email: cleanEmail }).select('+password');
      if (emailUser) {
        if (emailUser.googleSub && emailUser.googleSub !== sub) {
          return res.status(409).json({ error: 'This email is already linked to another Google account.' });
        }
        emailUser.googleSub = sub;
        emailUser.authProvider = emailUser.password ? 'both' : 'google';
        if (!emailUser.avatar && payload.picture) {
          emailUser.avatar = payload.picture;
        }
        await emailUser.save();
        user = emailUser;
      } else {
        user = await User.create({
          name: payload.name?.trim() || cleanEmail.split('@')[0],
          email: cleanEmail,
          googleSub: sub,
          authProvider: 'google',
          avatar: payload.picture || '',
          role: 'student',
          roleConfirmed: false,
        });
      }
    }

    const profile = await getProfileForUser(user);
    const token = signToken(user._id, user.role);
    const safeUser = user.toObject();
    delete safeUser.password;

    res.json({
      token,
      user: safeUser,
      profile,
      needsRoleSelection: user.roleConfirmed === false,
    });
  } catch (err) {
    next(err);
  }
}

export async function completeGoogleOnboarding(req, res, next) {
  try {
    if (req.user.roleConfirmed !== false) {
      return res.status(403).json({ error: 'Account role is already finalized and cannot be changed.' });
    }

    const { role, phone, department, designation, academicBatch, semester, rollNo, registrationNo } = req.body;
    if (!['professor', 'student'].includes(role)) {
      return res.status(400).json({ error: 'Please select either Professor or Student.' });
    }

    const cleanPhone = phone ? String(phone).trim() : '';
    if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    const cleanDept = department?.trim() || 'B.Tech CSE (Computer Science)';

    if (role === 'professor') {
      const empId = `PROF-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
      await Professor.findOneAndUpdate(
        { user: req.user._id },
        {
          $setOnInsert: {
            user: req.user._id,
            employeeId: empId,
            batches: [],
          },
          $set: {
            department: cleanDept,
            designation: designation?.trim() || 'Assistant Professor',
            phone: cleanPhone,
            hasSelectedClass: false,
          },
        },
        { upsert: true, new: true }
      );
    } else {
      const cleanRollNo = rollNo ? String(rollNo).trim() : '';
      if (!/^\d{5}$/.test(cleanRollNo) || /^0{5}$/.test(cleanRollNo)) {
        return res.status(400).json({ error: 'Please enter a valid 5-digit roll number.' });
      }
      const existingRoll = await Student.findOne({ rollNo: cleanRollNo, user: { $ne: req.user._id } });
      if (existingRoll) {
        return res.status(409).json({ error: 'A student with this roll number already exists.' });
      }

      let cleanRegNo = '';
      if (registrationNo !== undefined && String(registrationNo).trim()) {
        cleanRegNo = String(registrationNo).trim();
        if (!/^\d{11}$/.test(cleanRegNo) || /^0{11}$/.test(cleanRegNo)) {
          return res.status(400).json({ error: 'Please enter a valid 11-digit registration number.' });
        }
      }

      const parsedSem = Number(semester);
      const validSem = Number.isInteger(parsedSem) && parsedSem >= 1 && parsedSem <= 8 ? parsedSem : 1;
      const cleanBatch = academicBatch?.trim() || '2026-2027';
      const targetBatch = await findOrCreateClassBatch(cleanDept, cleanBatch, validSem);

      const stuDoc = await Student.findOneAndUpdate(
        { user: req.user._id },
        {
          $set: {
            user: req.user._id,
            rollNo: cleanRollNo,
            registrationNo: cleanRegNo,
            batch: targetBatch._id,
            department: cleanDept,
            academicBatch: cleanBatch,
            semester: validSem,
            phone: cleanPhone,
            hasSelectedClass: true,
          },
        },
        { upsert: true, new: true }
      );
      await syncClassEnrollmentForStudent(stuDoc, targetBatch);
    }

    req.user.role = role;
    req.user.roleConfirmed = true;
    req.user.phone = cleanPhone;
    req.user.department = cleanDept;
    await req.user.save();

    const profile = await getProfileForUser(req.user);
    const token = signToken(req.user._id, req.user.role);
    const safeUser = req.user.toObject();
    delete safeUser.password;

    res.json({ token, user: safeUser, profile });
  } catch (err) {
    next(err);
  }
}
