import Announcement from '../models/Announcement.js';
import { requireProfessorBatchAccess, requireRecordOwner } from '../utils/rbac.js';

export async function getAnnouncements(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subject = req.query.subjectId;
    if (req.query.batchId) filter.batch = req.query.batchId;

    if (req.user.role === 'student' && req.student?.batch) {
      filter.$or = [{ batch: req.student.batch }, { batch: null }];
      delete filter.batch;
    }

    let items = await Announcement.find(filter)
      .populate('batch', 'name code')
      .populate('subject', 'name code')
      .populate({ path: 'author', populate: { path: 'user', select: 'name' } })
      .sort({ pinned: -1, createdAt: -1 });

    if (req.user.role === 'student' && req.student) {
      const stu = req.student;
      items = items.filter((a) => {
        if (a.department && a.department !== stu.department) return false;
        if (a.academicBatch && a.academicBatch !== stu.academicBatch) return false;
        if (a.semester && Number(a.semester) !== Number(stu.semester)) return false;
        return true;
      });
    }

    if (req.query.search) {
      const q = req.query.search.toLowerCase();
      items = items.filter(
        (a) => a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)
      );
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
}

export async function createAnnouncement(req, res, next) {
  try {
    const { title, description, batch, subject, pinned, department, academicBatch, semester } = req.body;
    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({ error: 'Title and description are required.' });
    }
    if (batch && !requireProfessorBatchAccess(res, req.professor, batch)) return;

    const doc = await Announcement.create({
      title: title.trim(),
      description: description.trim(),
      batch: batch || null,
      subject: subject || null,
      department: department?.trim() || '',
      academicBatch: academicBatch?.trim() || '',
      ...(semester ? { semester: Number(semester) } : {}),
      author: req.professor._id,
      pinned: Boolean(pinned),
    });

    const populated = await Announcement.findById(doc._id)
      .populate('batch', 'name code')
      .populate('subject', 'name code')
      .populate({ path: 'author', populate: { path: 'user', select: 'name' } });

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function updateAnnouncement(req, res, next) {
  try {
    const existing = await Announcement.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Announcement not found.' });
    if (!requireRecordOwner(res, existing.author, req.professor._id, 'announcement')) return;
    const { title, description, batch, subject, pinned, department, academicBatch, semester } = req.body;
    if (batch && !requireProfessorBatchAccess(res, req.professor, batch)) return;
    const doc = await Announcement.findByIdAndUpdate(
      req.params.id,
      {
        ...(title?.trim() ? { title: title.trim() } : {}),
        ...(description?.trim() ? { description: description.trim() } : {}),
        batch: batch || null,
        subject: subject || null,
        ...(department !== undefined ? { department: department.trim() } : {}),
        ...(academicBatch !== undefined ? { academicBatch: academicBatch.trim() } : {}),
        ...(semester !== undefined ? { semester: semester ? Number(semester) : undefined } : {}),
        ...(pinned !== undefined ? { pinned: Boolean(pinned) } : {}),
      },
      { new: true }
    )
      .populate('batch', 'name code')
      .populate('subject', 'name code')
      .populate({ path: 'author', populate: { path: 'user', select: 'name' } });

    if (!doc) return res.status(404).json({ error: 'Announcement not found.' });
    res.json(doc);
  } catch (err) {
    next(err);
  }
}

export async function deleteAnnouncement(req, res, next) {
  try {
    const existing = await Announcement.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Announcement not found.' });
    if (!requireRecordOwner(res, existing.author, req.professor._id, 'announcement')) return;
    await existing.deleteOne();
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}
