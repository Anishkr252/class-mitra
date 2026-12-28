import Batch from '../models/Batch.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Professor from '../models/Professor.js';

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
    const batch = await Batch.create(req.body);
    res.status(201).json(batch);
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
    const payload = { ...req.body };
    if (!payload.professor && req.professor) {
      payload.professor = req.professor._id;
    }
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

export async function getStudents(req, res, next) {
  try {
    const filter = {};
    if (req.query.batchId) filter.batch = req.query.batchId;
    const students = await Student.find(filter)
      .populate('user', 'name email phone department')
      .populate('batch', 'name code semester')
      .sort({ rollNo: 1 });
    res.json(students);
  } catch (err) {
    next(err);
  }
}

export async function getProfessors(_req, res, next) {
  try {
    const professors = await Professor.find()
      .populate('user', 'name email phone department')
      .populate('subjects', 'name code semester')
      .populate('batches', 'name code');
    res.json(professors);
  } catch (err) {
    next(err);
  }
}
