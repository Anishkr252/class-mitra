import Mark from '../models/Mark.js';
import Student from '../models/Student.js';
import { requireProfessorBatchAccess } from '../utils/rbac.js';

export async function getMarks(req, res, next) {
  try {
    if (req.user.role === 'student' && req.student) {
      // Students can ONLY view published marks
      const publishedMarks = await Mark.find({
        student: req.student._id,
        published: true,
      })
        .populate('subject', 'name code semester credits')
        .populate('batch', 'name code')
        .sort({ createdAt: -1 });
      return res.json(publishedMarks);
    }

    const { batchId, subjectId, examType = 'Mid-Sem', department, academicBatch, semester } = req.query;
    if (batchId && !requireProfessorBatchAccess(res, req.professor, batchId)) return;
    if (!batchId || !subjectId) {
      const all = await Mark.find({ batch: { $in: req.professor?.batches || [] } })
        .populate('subject', 'name code')
        .populate('batch', 'name code')
        .populate({ path: 'student', populate: { path: 'user', select: 'name' } });
      return res.json(all);
    }

    const stuFilter = { batch: batchId };
    if (department) stuFilter.department = department;
    if (academicBatch) stuFilter.academicBatch = academicBatch;
    if (semester) stuFilter.semester = Number(semester);

    let students = await Student.find(stuFilter)
      .populate('user', 'name email')
      .sort({ rollNo: 1 });

    if (students.length === 0 && (department || academicBatch || semester)) {
      students = await Student.find({ batch: batchId })
        .populate('user', 'name email')
        .sort({ rollNo: 1 });
    }

    const existing = await Mark.find({ batch: batchId, subject: subjectId, examType });
    const markMap = new Map();
    for (const m of existing) {
      markMap.set(String(m.student), m);
    }

    const rows = students.map((stu) => {
      const m = markMap.get(String(stu._id));
      return {
        studentId: stu._id,
        rollNo: stu.rollNo,
        name: stu.user?.name || 'Student',
        marksObtained: m ? m.marksObtained : 0,
        maxMarks: m ? m.maxMarks : 30,
        published: m ? m.published : false,
        markId: m?._id || null,
      };
    });

    res.json(rows);
  } catch (err) {
    next(err);
  }
}

export async function saveMarksBulk(req, res, next) {
  try {
    const { batchId, subjectId, examType = 'Mid-Sem', maxMarks = 30, published = false, entries } = req.body;
    if (!batchId || !subjectId || !Array.isArray(entries)) {
      return res.status(400).json({ error: 'batchId, subjectId, and entries are required.' });
    }
    if (!requireProfessorBatchAccess(res, req.professor, batchId)) return;

    const max = Math.max(1, Number(maxMarks) || 30);
    const saved = [];

    for (const entry of entries) {
      const obtained = Math.max(0, Math.min(max, Number(entry.marksObtained) || 0));
      const doc = await Mark.findOneAndUpdate(
        { student: entry.studentId, subject: subjectId, examType },
        {
          student: entry.studentId,
          subject: subjectId,
          batch: batchId,
          examType,
          marksObtained: obtained,
          maxMarks: max,
          published: Boolean(published),
          enteredBy: req.professor._id,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      saved.push(doc);
    }

    res.json({ saved: saved.length, marks: saved });
  } catch (err) {
    next(err);
  }
}

export async function togglePublishMarks(req, res, next) {
  try {
    const { batchId, subjectId, examType = 'Mid-Sem', published } = req.body;
    if (!batchId || !subjectId) {
      return res.status(400).json({ error: 'batchId and subjectId are required.' });
    }
    if (!requireProfessorBatchAccess(res, req.professor, batchId)) return;

    const result = await Mark.updateMany(
      { batch: batchId, subject: subjectId, examType },
      { $set: { published: Boolean(published) } }
    );

    res.json({ updated: result.modifiedCount, published: Boolean(published) });
  } catch (err) {
    next(err);
  }
}
