import Syllabus from '../models/Syllabus.js';
import PreviousYearPaper from '../models/PreviousYearPaper.js';

export async function getSyllabus(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subject = req.query.subjectId;
    if (req.query.semester) filter.semester = Number(req.query.semester);

    let items = await Syllabus.find(filter)
      .populate('subject', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } })
      .sort({ semester: 1, createdAt: -1 });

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
    const { title, subject, semester, description } = req.body;
    if (!title?.trim() || !subject || !semester) {
      return res.status(400).json({ error: 'Title, subject, and semester are required.' });
    }

    const doc = await Syllabus.create({
      title: title.trim(),
      subject,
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
    const deleted = await Syllabus.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Syllabus not found.' });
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

    let items = await PreviousYearPaper.find(filter)
      .populate('subject', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } })
      .sort({ year: -1, createdAt: -1 });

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
    const { title, subject, year, semester, examType } = req.body;
    if (!title?.trim() || !subject || !year) {
      return res.status(400).json({ error: 'Title, subject, and year are required.' });
    }

    const doc = await PreviousYearPaper.create({
      title: title.trim(),
      subject,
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
    const deleted = await PreviousYearPaper.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Question paper not found.' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}
