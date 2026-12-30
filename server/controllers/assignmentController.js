import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import { requireProfessorBatchAccess, requireRecordOwner } from '../utils/rbac.js';
import Student from '../models/Student.js';

export async function getAssignments(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subject = req.query.subjectId;
    if (req.query.batchId) filter.batch = req.query.batchId;
    if (req.user.role === 'student' && req.student?.batch) {
      filter.batch = req.student.batch;
    }

    const assignments = await Assignment.find(filter)
      .populate('subject', 'name code')
      .populate('batch', 'name code')
      .populate({ path: 'professor', populate: { path: 'user', select: 'name' } })
      .sort({ deadline: 1 });

    const enriched = await Promise.all(
      assignments.map(async (asg) => {
        const obj = asg.toObject();
        const totalStudentsInBatch = await Student.countDocuments({ batch: asg.batch._id });
        const subs = await Submission.find({ assignment: asg._id });
        const onTimeCount = subs.filter((s) => s.status === 'On Time').length;
        const lateCount = subs.filter((s) => s.status === 'Late').length;
        const pendingCount = Math.max(0, totalStudentsInBatch - subs.length);

        let mySubmission = null;
        if (req.user.role === 'student' && req.student) {
          mySubmission = subs.find((s) => String(s.student) === String(req.student._id)) || null;
        }

        return {
          ...obj,
          stats: {
            totalStudents: totalStudentsInBatch,
            submittedCount: subs.length,
            onTimeCount,
            lateCount,
            pendingCount,
          },
          mySubmission,
        };
      })
    );

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

export async function createAssignment(req, res, next) {
  try {
    const { title, description, subject, batch, deadline, maxMarks } = req.body;
    if (!title?.trim() || !description?.trim() || !subject || !batch || !deadline) {
      return res.status(400).json({ error: 'Title, description, subject, batch, and deadline are required.' });
    }
    if (!requireProfessorBatchAccess(res, req.professor, batch)) return;

    const assignment = await Assignment.create({
      title: title.trim(),
      description: description.trim(),
      subject,
      batch,
      professor: req.professor._id,
      deadline: new Date(deadline),
      maxMarks: Number(maxMarks) || 100,
      ...(req.file
        ? { attachmentUrl: `/uploads/${req.file.filename}`, attachmentName: req.file.originalname }
        : {}),
    });

    const populated = await Assignment.findById(assignment._id)
      .populate('subject', 'name code')
      .populate('batch', 'name code');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function deleteAssignment(req, res, next) {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
    if (!requireRecordOwner(res, assignment.professor, req.professor._id, 'assignment')) return;
    await assignment.deleteOne();
    await Submission.deleteMany({ assignment: req.params.id });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

export async function getSubmissions(req, res, next) {
  try {
    const filter = {};
    if (req.query.assignmentId) {
      if (req.user.role === 'professor' && req.professor) {
        const asg = await Assignment.findById(req.query.assignmentId).select('professor');
        if (asg && !requireRecordOwner(res, asg.professor, req.professor._id, 'assignment')) return;
      }
      filter.assignment = req.query.assignmentId;
    }
    if (req.user.role === 'student' && req.student) {
      filter.student = req.student._id;
    } else if (req.user.role === 'professor' && req.professor && !req.query.assignmentId) {
      const ownAssignments = await Assignment.find({ professor: req.professor._id }).select('_id');
      filter.assignment = { $in: ownAssignments.map((a) => a._id) };
    }

    const submissions = await Submission.find(filter)
      .populate({
        path: 'assignment',
        populate: [
          { path: 'subject', select: 'name code' },
          { path: 'batch', select: 'name code' },
        ],
      })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' },
      })
      .sort({ submittedAt: -1 });

    res.json(submissions);
  } catch (err) {
    next(err);
  }
}

export async function submitAssignment(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload your assignment PDF or document.' });
    }
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }
    if (
      assignment.batch &&
      req.student.batch &&
      String(assignment.batch) !== String(req.student.batch)
    ) {
      return res.status(403).json({ error: 'Access denied: this assignment is not for your class.' });
    }

    const now = new Date();
    const status = now <= new Date(assignment.deadline) ? 'On Time' : 'Late';

    const submission = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: req.student._id },
      {
        fileUrl: `/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        submittedAt: now,
        status,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(submission);
  } catch (err) {
    next(err);
  }
}

export async function gradeSubmission(req, res, next) {
  try {
    const { marksObtained, feedback } = req.body;
    const existing = await Submission.findById(req.params.id).populate('assignment', 'professor');
    if (!existing) return res.status(404).json({ error: 'Submission not found.' });
    if (!requireRecordOwner(res, existing.assignment?.professor, req.professor._id, 'assignment submission')) return;
    if (marksObtained !== undefined) existing.marksObtained = Number(marksObtained);
    if (feedback !== undefined) existing.feedback = feedback;
    await existing.save();
    res.json(existing);
  } catch (err) {
    next(err);
  }
}
