import StudyMaterial from '../models/StudyMaterial.js';

export async function getMaterials(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subject = req.query.subjectId;
    if (req.query.batchId) filter.batch = req.query.batchId;
    if (req.user.role === 'student' && req.student?.batch) {
      filter.batch = req.student.batch;
    }

    let items = await StudyMaterial.find(filter)
      .populate('subject', 'name code')
      .populate('batch', 'name code')
      .populate({ path: 'uploadedBy', populate: { path: 'user', select: 'name' } })
      .sort({ createdAt: -1 });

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
    const { title, description, subject, batch, resourceType } = req.body;
    if (!title?.trim() || !subject || !batch) {
      return res.status(400).json({ error: 'Title, subject, and batch are required.' });
    }

    const material = await StudyMaterial.create({
      title: title.trim(),
      description: description?.trim() || '',
      subject,
      batch,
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

    const { title, description, subject, batch, resourceType } = req.body;
    if (title?.trim()) material.title = title.trim();
    if (description !== undefined) material.description = description.trim();
    if (subject) material.subject = subject;
    if (batch) material.batch = batch;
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
    const deleted = await StudyMaterial.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Study material not found.' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}
