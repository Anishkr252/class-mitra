import Branch from '../models/Branch.js';
import Semester from '../models/Semester.js';
import AcademicClass from '../models/AcademicClass.js';
import ClassEnrollment from '../models/ClassEnrollment.js';
import Batch from '../models/Batch.js';
import Student from '../models/Student.js';

const DEFAULT_BRANCHES = [
  { name: 'B.Tech CSE (Computer Science)', code: 'CSE', shortName: 'CSE' },
  { name: 'B.Tech CSE (AI & ML)', code: 'CSE-AIML', shortName: 'CSE AI/ML' },
  { name: 'Information Technology (IT)', code: 'IT', shortName: 'IT' },
  { name: 'B.Tech Electronics & Communication (ECE)', code: 'ECE', shortName: 'ECE' },
  { name: 'B.Tech Electrical Engineering (EE)', code: 'EE', shortName: 'EE' },
  { name: 'B.Tech Mechanical Engineering (ME)', code: 'ME', shortName: 'ME' },
  { name: 'B.Tech Civil Engineering (CE)', code: 'CE', shortName: 'CE' },
];

export async function syncAcademicClassForBatch(batch, professorId = null) {
  if (!batch) return null;
  const sem = Number(batch.semester) || 1;
  const year = batch.academicYear || '2026-2027';
  const dept = batch.department || 'B.Tech CSE (Computer Science)';

  const branchDoc = await Branch.findOne({
    $or: [{ name: dept }, { shortName: dept }, { code: dept.toUpperCase() }],
  });
  const semDoc = await Semester.findOne({ number: sem });

  let ac = await AcademicClass.findOne({ department: dept, academicYear: year, semester: sem });
  if (!ac) {
    ac = await AcademicClass.create({
      name: batch.name,
      code: batch.code,
      branch: branchDoc?._id || null,
      department: dept,
      semesterRef: semDoc?._id || null,
      semester: sem,
      academicYear: year,
      batch: batch._id,
      professors: professorId ? [professorId] : [],
      createdBy: professorId || null,
    });
  } else if (professorId) {
    ac.professors.addToSet(professorId);
    if (!ac.batch) ac.batch = batch._id;
    await ac.save();
  }

  let changed = false;
  if (!batch.academicClass) {
    batch.academicClass = ac._id;
    changed = true;
  }
  if (!batch.branchRef && branchDoc) {
    batch.branchRef = branchDoc._id;
    changed = true;
  }
  if (!batch.semesterRef && semDoc) {
    batch.semesterRef = semDoc._id;
    changed = true;
  }
  if (changed) await batch.save();
  return ac;
}

export async function syncClassEnrollmentForStudent(student, batch) {
  if (!student || !batch) return null;
  const acId = batch.academicClass || null;
  const enrollment = await ClassEnrollment.findOneAndUpdate(
    { student: student._id, batch: batch._id },
    {
      student: student._id,
      batch: batch._id,
      academicClass: acId,
      department: student.department || batch.department || '',
      academicYear: student.academicBatch || batch.academicYear || '',
      semester: student.semester || batch.semester || 1,
      status: 'Active',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  if (acId && (!student.academicClasses || !student.academicClasses.some((id) => String(id) === String(acId)))) {
    student.academicClasses = student.academicClasses || [];
    student.academicClasses.addToSet(acId);
    await student.save();
  }
  return enrollment;
}

export async function ensureReferenceCollections() {
  for (const b of DEFAULT_BRANCHES) {
    await Branch.findOneAndUpdate(
      { code: b.code },
      { $setOnInsert: b },
      { upsert: true, new: true }
    );
  }
  for (let n = 1; n <= 8; n++) {
    await Semester.findOneAndUpdate(
      { number: n },
      { $setOnInsert: { number: n, label: `Semester ${n}` } },
      { upsert: true, new: true }
    );
  }

  const batches = await Batch.find();
  for (const b of batches) {
    await syncAcademicClassForBatch(b);
  }

  const students = await Student.find().populate('batch');
  for (const s of students) {
    if (s.batch) {
      await syncClassEnrollmentForStudent(s, s.batch);
    }
  }
}
