import crypto from 'crypto';
import Batch from '../models/Batch.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Professor from '../models/Professor.js';
import User from '../models/User.js';
import { requireProfessorBatchAccess, requireRecordOwner } from '../utils/rbac.js';
import { syncAcademicClassForBatch, syncClassEnrollmentForStudent } from '../utils/academicSync.js';

export async function getBatches(_req, res, next) {
  try {
    const batches = await Batch.find().sort({ semester: 1, name: 1 });
    res.json(batches);
  } catch (err) {
    next(err);
  }
}

export async function createBatch(req, res, next) {
  try {
    const { name, code, department, semester, academicYear } = req.body;
    if (!name?.trim() || !code?.trim() || !department?.trim()) {
      return res.status(400).json({ error: 'Batch name, code, and branch are required.' });
    }
    const cleanCode = code.trim().toUpperCase();
    const existing = await Batch.findOne({ code: cleanCode });
    if (existing) {
      return res.status(409).json({ error: `Batch code ${cleanCode} already exists.` });
    }
    const parsedSem = Number(semester);
    const batch = await Batch.create({
      name: name.trim(),
      code: cleanCode,
      department: department.trim(),
      semester: Number.isInteger(parsedSem) && parsedSem >= 1 && parsedSem <= 8 ? parsedSem : 1,
      academicYear: academicYear?.trim() || '2026-2027',
    });
    if (req.professor) {
      req.professor.batches.addToSet(batch._id);
      await req.professor.save();
    }
    await syncAcademicClassForBatch(batch, req.professor?._id || null);
    res.status(201).json(batch);
  } catch (err) {
    next(err);
  }
}

export async function deleteBatch(req, res, next) {
  try {
    const batch = await Batch.findById(req.params.id);
    if (!batch) {
      return res.status(404).json({ error: 'Batch not found.' });
    }
    if (!requireProfessorBatchAccess(res, req.professor, batch._id)) return;
    await Professor.updateMany({ batches: batch._id }, { $pull: { batches: batch._id } });
    await batch.deleteOne();
    res.json({ message: 'Batch deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getSubjects(req, res, next) {
  try {
    const filter = {};
    if (req.query.batchId) filter.batch = req.query.batchId;
    if (req.user?.role === 'student' && req.student?.batch) {
      filter.batch = req.student.batch;
    }
    const subjects = await Subject.find(filter)
      .populate('batch', 'name code semester')
      .populate({ path: 'professor', populate: { path: 'user', select: 'name email phone' } })
      .sort({ code: 1 });
    res.json(subjects);
  } catch (err) {
    next(err);
  }
}

export async function createSubject(req, res, next) {
  try {
    const { name, code, semester, credits, batch } = req.body;
    if (!name?.trim() || !code?.trim()) {
      return res.status(400).json({ error: 'Subject name and code are required.' });
    }
    const cleanCode = code.trim().toUpperCase();
    const existing = await Subject.findOne({ code: cleanCode });
    if (existing) {
      return res.status(409).json({ error: `Subject code ${cleanCode} already exists.` });
    }

    let targetBatchId = batch;
    if (!targetBatchId) {
      const firstBatch = await Batch.findOne();
      targetBatchId = firstBatch?._id;
    }
    if (!targetBatchId) {
      return res.status(400).json({ error: 'No batch found to assign the subject.' });
    }
    if (req.professor && !requireProfessorBatchAccess(res, req.professor, targetBatchId)) return;

    const parsedSem = Number(semester);
    const validSem = Number.isInteger(parsedSem) && parsedSem >= 1 && parsedSem <= 8 ? parsedSem : 1;

    const payload = {
      name: name.trim(),
      code: cleanCode,
      semester: validSem,
      credits: Number(credits) || 4,
      batch: targetBatchId,
      professor: req.professor?._id,
    };

    const subject = await Subject.create(payload);
    if (req.professor) {
      req.professor.subjects.addToSet(subject._id);
      await req.professor.save();
    }
    const populated = await Subject.findById(subject._id).populate('batch', 'name code semester');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function deleteSubject(req, res, next) {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found.' });
    }
    if (!requireRecordOwner(res, subject.professor, req.professor?._id, 'subject')) return;
    await Professor.updateMany({ subjects: subject._id }, { $pull: { subjects: subject._id } });
    await subject.deleteOne();
    res.json({ message: 'Subject deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getStudents(req, res, next) {
  try {
    const filter = {};
    if (req.query.batchId) {
      if (req.user?.role === 'professor' && !requireProfessorBatchAccess(res, req.professor, req.query.batchId)) {
        return;
      }
      filter.batch = req.query.batchId;
    } else if (req.user?.role === 'professor' && req.professor) {
      filter.batch = { $in: req.professor.batches || [] };
    }
    if (req.query.department) filter.department = req.query.department;
    if (req.query.academicBatch) filter.academicBatch = req.query.academicBatch;
    if (req.query.semester) filter.semester = Number(req.query.semester);

    let students = await Student.find(filter)
      .populate('user', 'name email phone department')
      .populate('batch', 'name code semester')
      .sort({ rollNo: 1 });

    if (req.query.search) {
      const q = String(req.query.search).trim().toLowerCase();
      students = students.filter(
        (s) =>
          s.user?.name?.toLowerCase().includes(q) ||
          s.user?.email?.toLowerCase().includes(q) ||
          s.rollNo?.toLowerCase().includes(q) ||
          s.registrationNo?.toLowerCase().includes(q)
      );
    }

    res.json(students);
  } catch (err) {
    next(err);
  }
}

export async function addOrLinkStudent(req, res, next) {
  try {
    const { name, rollNo, email, phone, department, academicBatch, semester, batchId } = req.body;
    const cleanEmail = email ? String(email).trim().toLowerCase() : '';
    const cleanRollNo = rollNo ? String(rollNo).trim().toUpperCase() : '';
    const cleanPhone = phone ? String(phone).trim() : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid student email address.' });
    }
    if (!/^\d{5}$/.test(cleanRollNo) || /^0{5}$/.test(cleanRollNo)) {
      return res.status(400).json({ error: 'Please enter a valid 5-digit roll number.' });
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    let targetBatch = batchId ? await Batch.findById(batchId) : null;
    if (!targetBatch) {
      targetBatch = await Batch.findOne();
    }
    if (!targetBatch) {
      return res.status(400).json({ error: 'Please create a class/batch first.' });
    }
    if (!requireProfessorBatchAccess(res, req.professor, targetBatch._id)) return;

    const parsedSem = Number(semester);
    const validSem = Number.isInteger(parsedSem) && parsedSem >= 1 && parsedSem <= 8 ? parsedSem : targetBatch.semester || 1;
    const cleanDept = department?.trim() || targetBatch.department || 'Computer Science';
    const cleanBatchYear = academicBatch?.trim() || targetBatch.academicYear || '2026-2027';

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      if (existingUser.role !== 'student') {
        return res.status(400).json({ error: 'This email belongs to a non-student account.' });
      }
      const existingStudent = await Student.findOne({ user: existingUser._id });
      const dupRoll = await Student.findOne({
        rollNo: cleanRollNo,
        batch: targetBatch._id,
        ...(existingStudent ? { _id: { $ne: existingStudent._id } } : {}),
      });
      if (dupRoll) {
        return res.status(409).json({ error: `Roll number ${cleanRollNo} already exists in this class.` });
      }

      let linkedStudent = existingStudent;
      if (linkedStudent) {
        linkedStudent.batch = targetBatch._id;
        linkedStudent.department = cleanDept;
        linkedStudent.academicBatch = cleanBatchYear;
        linkedStudent.semester = validSem;
        linkedStudent.hasSelectedClass = true;
        await linkedStudent.save();
      } else {
        linkedStudent = await Student.create({
          user: existingUser._id,
          rollNo: cleanRollNo,
          batch: targetBatch._id,
          department: cleanDept,
          academicBatch: cleanBatchYear,
          semester: validSem,
          phone: cleanPhone,
          hasSelectedClass: true,
        });
      }

      await syncClassEnrollmentForStudent(linkedStudent, targetBatch);
      const populated = await Student.findById(linkedStudent._id)
        .populate('user', 'name email phone department')
        .populate('batch', 'name code semester');
      return res.status(200).json({
        student: populated,
        mode: 'linked',
        message: 'Existing ClassMitra student account linked to this class.',
      });
    }

    if (!name?.trim()) {
      return res.status(400).json({ error: 'Student name is required for new invitations.' });
    }

    const dupRoll = await Student.findOne({ rollNo: cleanRollNo });
    if (dupRoll) {
      return res.status(409).json({ error: `Roll number ${cleanRollNo} is already assigned.` });
    }

    const randomPassword = crypto.randomBytes(24).toString('hex');
    const newUser = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: randomPassword,
      role: 'student',
      phone: cleanPhone,
      department: cleanDept,
    });

    try {
      const created = await Student.create({
        user: newUser._id,
        rollNo: cleanRollNo,
        batch: targetBatch._id,
        department: cleanDept,
        academicBatch: cleanBatchYear,
        semester: validSem,
        phone: cleanPhone,
        hasSelectedClass: true,
      });
      await syncClassEnrollmentForStudent(created, targetBatch);
      const populated = await Student.findById(created._id)
        .populate('user', 'name email phone department')
        .populate('batch', 'name code semester');
      return res.status(201).json({
        student: populated,
        mode: 'invited',
        message: 'Student added! They can activate their account via Forgot Password using their email or mobile OTP.',
      });
    } catch (err) {
      await User.findByIdAndDelete(newUser._id);
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

export async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found.' });
    }
    if (!requireProfessorBatchAccess(res, req.professor, student.batch)) return;
    await student.deleteOne();
    res.json({ message: 'Student deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getProfessors(req, res, next) {
  try {
    let professors = await Professor.find()
      .populate('user', 'name email phone department')
      .populate('subjects', 'name code semester')
      .populate('batches', 'name code');

    if (req.user?.role === 'student' && req.student) {
      const stu = req.student;
      const matched = professors.filter(
        (p) =>
          (stu.batch && p.batches?.some((b) => String(b._id || b) === String(stu.batch))) ||
          (stu.department && p.department === stu.department)
      );
      if (matched.length > 0) {
        professors = matched;
      }
    }

    res.json(professors);
  } catch (err) {
    next(err);
  }
}
