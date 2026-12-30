import StudyMaterial from '../models/StudyMaterial.js';
import { requireProfessorBatchAccess, requireRecordOwner } from '../utils/rbac.js';

export async function getMaterials(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subject = req.query.subjectId;
    if (req.query.batchId) filter.batch = req.query.batchId;
    if (req.query.department) filter.department = req.query.department;
    if (req.query.academicBatch) filter.academicBatch = req.query.academicBatch;
    if (req.query.semester) filter.semester = Number(req.query.semester);

    let items = await StudyMaterial.find(filter)
      .populate('subject', 'name code semester')
      .populate('batch', 'name code department semester academicYear')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } })
      .sort({ createdAt: -1 });

    if (req.user.role === 'student' && req.student) {
      const stu = req.student;
      items = items.filter((m) => {
        const hasScopedMeta = Boolean(m.department || m.academicBatch || m.semester);
        if (hasScopedMeta) {
          if (m.department && m.department !== stu.department) return false;
          if (m.academicBatch && m.academicBatch !== stu.academicBatch) return false;
          if (m.semester && Number(m.semester) !== Number(stu.semester)) return false;
          return true;
        }
        return !stu.batch || String(m.batch?._id || m.batch) === String(stu.batch);
      });
    }

    if (req.query.search) {
      const q = req.query.search.toLowerCase();
      items = items.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.subject?.name?.toLowerCase().includes(q)
      );
    }

    res.json(items);
  } catch (err) {
    next(err);
  }
}

export async function createMaterial(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please attach a PDF, book, or document file.' });
    }
    const { title, description, subject, batch, resourceType, department, academicBatch, semester } = req.body;
    if (!title?.trim() || !subject || !batch) {
      return res.status(400).json({ error: 'Title, subject, and batch are required.' });
    }
    if (!requireProfessorBatchAccess(res, req.professor, batch)) return;

    const material = await StudyMaterial.create({
      title: title.trim(),
      description: description?.trim() || '',
      subject,
      batch,
      department: department?.trim() || '',
      academicBatch: academicBatch?.trim() || '',
      ...(semester ? { semester: Number(semester) } : {}),
      resourceType: resourceType || 'PDF',
      uploadedBy: req.professor._id,
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      fileSize: req.file.size,
    });

    const populated = await StudyMaterial.findById(material._id)
      .populate('subject', 'name code')
      .populate('batch', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } });

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function updateMaterial(req, res, next) {
  try {
    const material = await StudyMaterial.findById(req.params.id);
    if (!material) return res.status(404).json({ error: 'Study material not found.' });
    if (!requireRecordOwner(res, material.uploadedBy, req.professor._id, 'study material')) return;

    const { title, description, subject, batch, resourceType, department, academicBatch, semester } = req.body;
    if (title?.trim()) material.title = title.trim();
    if (description !== undefined) material.description = description.trim();
    if (subject) material.subject = subject;
    if (batch) material.batch = batch;
    if (department !== undefined) material.department = department.trim();
    if (academicBatch !== undefined) material.academicBatch = academicBatch.trim();
    if (semester !== undefined && semester !== '') material.semester = Number(semester);
    if (resourceType) material.resourceType = resourceType;
    if (req.file) {
      material.fileUrl = `/uploads/${req.file.filename}`;
      material.fileName = req.file.originalname;
      material.fileSize = req.file.size;
    }

    await material.save();
    const populated = await StudyMaterial.findById(material._id)
      .populate('subject', 'name code')
      .populate('batch', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } });

    res.json(populated);
  } catch (err) {
    next(err);
  }
}

export async function deleteMaterial(req, res, next) {
  try {
    const material = await StudyMaterial.findById(req.params.id);
    if (!material) return res.status(404).json({ error: 'Study material not found.' });
    if (!requireRecordOwner(res, material.uploadedBy, req.professor._id, 'study material')) return;
    await material.deleteOne();
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}
