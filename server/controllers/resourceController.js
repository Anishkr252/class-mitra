import Syllabus from '../models/Syllabus.js';
import PreviousYearPaper from '../models/PreviousYearPaper.js';
import { requireRecordOwner } from '../utils/rbac.js';

export async function getSyllabus(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subject = req.query.subjectId;
    if (req.query.semester) filter.semester = Number(req.query.semester);
    if (req.query.department) filter.department = req.query.department;

    let items = await Syllabus.find(filter)
      .populate('subject', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } })
      .sort({ semester: 1, createdAt: -1 });

    if (req.user?.role === 'student' && req.student) {
      items = items.filter((s) => !s.department || s.department === req.student.department);
    }

    if (req.query.search) {
      const q = req.query.search.toLowerCase();
      items = items.filter(
        (s) => s.title.toLowerCase().includes(q) || s.subject?.name?.toLowerCase().includes(q)
      );
    }
    res.json(items);
  } catch (err) {
    next(err);
  }
}

export async function createSyllabus(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please attach a syllabus PDF file.' });
    const { title, subject, semester, description, department } = req.body;
    if (!title?.trim() || !subject || !semester) {
      return res.status(400).json({ error: 'Title, subject, and semester are required.' });
    }

    const doc = await Syllabus.create({
      title: title.trim(),
      subject,
      department: department?.trim() || '',
      semester: Number(semester),
      description: description?.trim() || '',
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      uploadedBy: req.professor._id,
    });

    const populated = await Syllabus.findById(doc._id)
      .populate('subject', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } });
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function deleteSyllabus(req, res, next) {
  try {
    const doc = await Syllabus.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Syllabus not found.' });
    if (!requireRecordOwner(res, doc.uploadedBy, req.professor._id, 'syllabus')) return;
    await doc.deleteOne();
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

export async function getPyqs(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subject = req.query.subjectId;
    if (req.query.year) filter.year = Number(req.query.year);
    if (req.query.semester) filter.semester = Number(req.query.semester);
    if (req.query.department) filter.department = req.query.department;

    let items = await PreviousYearPaper.find(filter)
      .populate('subject', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } })
      .sort({ year: -1, createdAt: -1 });

    if (req.user?.role === 'student' && req.student) {
      items = items.filter((p) => !p.department || p.department === req.student.department);
    }

    if (req.query.search) {
      const q = req.query.search.toLowerCase();
      items = items.filter(
        (p) => p.title.toLowerCase().includes(q) || p.subject?.name?.toLowerCase().includes(q)
      );
    }
    res.json(items);
  } catch (err) {
    next(err);
  }
}

export async function createPyq(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please attach a question paper PDF.' });
    const { title, subject, year, semester, examType, department } = req.body;
    if (!title?.trim() || !subject || !year) {
      return res.status(400).json({ error: 'Title, subject, and year are required.' });
    }

    const doc = await PreviousYearPaper.create({
      title: title.trim(),
      subject,
      department: department?.trim() || '',
      year: Number(year),
      semester: Number(semester) || 5,
      examType: examType || 'End-Sem',
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      uploadedBy: req.professor._id,
    });

    const populated = await PreviousYearPaper.findById(doc._id)
      .populate('subject', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } });
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function deletePyq(req, res, next) {
  try {
    const doc = await PreviousYearPaper.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Question paper not found.' });
    if (!requireRecordOwner(res, doc.uploadedBy, req.professor._id, 'question paper')) return;
    await doc.deleteOne();
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}
