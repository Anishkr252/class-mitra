import fs from 'node:fs';
import path from 'node:path';
import User from '../models/User.js';
import Batch from '../models/Batch.js';
import Professor from '../models/Professor.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import StudyMaterial from '../models/StudyMaterial.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Attendance from '../models/Attendance.js';
import Mark from '../models/Mark.js';
import Announcement from '../models/Announcement.js';
import Syllabus from '../models/Syllabus.js';
import PreviousYearPaper from '../models/PreviousYearPaper.js';
import { UPLOADS_DIR } from '../middleware/upload.js';
import { ensureReferenceCollections } from './academicSync.js';

function createSamplePdf(filename, titleText) {
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(fullPath)) return `/uploads/${filename}`;
  const content = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 95 >> stream
BT /F1 18 Tf 50 720 Td (${titleText.replace(/[()]/g, '')}) Tj 0 -30 Td /F1 12 Tf (Smart Academic Management System Resource) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000386 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
454
%%EOF`;
  fs.writeFileSync(fullPath, content, 'utf-8');
  return `/uploads/${filename}`;
}

export async function seedDatabaseIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    await ensureReferenceCollections();
    return;
  }

  console.log('Seeding initial MongoDB collections for Smart Academic Management System...');

  const batchA = await Batch.create({
    name: 'B.Tech CSE — Batch A (Sem 5)',
    code: 'CSE-2024-A',
    department: 'Computer Science',
    semester: 5,
    academicYear: '2026-2027',
  });

  const batchB = await Batch.create({
    name: 'B.Tech CSE — Batch B (Sem 3)',
    code: 'CSE-2025-B',
    department: 'Computer Science',
    semester: 3,
    academicYear: '2026-2027',
  });

  // Professors
  const profUser1 = await User.create({
    name: 'Dr. Elena Vance',
    email: 'prof@gmail.com',
    password: 'password123',
    role: 'professor',
    phone: '+91-9876543210',
    department: 'Computer Science',
  });

  const profUser2 = await User.create({
    name: 'Prof. Marcus Reid',
    email: 'marcus.reid@college.edu',
    password: 'password123',
    role: 'professor',
    phone: '+91-9876543211',
    department: 'Computer Science',
  });

  const prof1 = await Professor.create({
    user: profUser1._id,
    employeeId: 'PROF-101',
    department: 'Computer Science',
    designation: 'Associate Professor',
    phone: '+91-9876543210',
    office: 'Block A, Room 304',
    batches: [batchA._id, batchB._id],
  });

  const prof2 = await Professor.create({
    user: profUser2._id,
    employeeId: 'PROF-102',
    department: 'Computer Science',
    designation: 'Professor & HoD',
    phone: '+91-9876543211',
    office: 'Block A, Room 201',
    batches: [batchA._id],
  });

  // Subjects
  const subOS = await Subject.create({
    name: 'Operating Systems',
    code: 'CS501',
    semester: 5,
    credits: 4,
    batch: batchA._id,
    professor: prof1._id,
  });

  const subDBMS = await Subject.create({
    name: 'Database Management Systems',
    code: 'CS502',
    semester: 5,
    credits: 4,
    batch: batchA._id,
    professor: prof1._id,
  });

  const subAlgo = await Subject.create({
    name: 'Design & Analysis of Algorithms',
    code: 'CS503',
    semester: 5,
    credits: 4,
    batch: batchA._id,
    professor: prof2._id,
  });

  const subDS = await Subject.create({
    name: 'Data Structures',
    code: 'CS301',
    semester: 3,
    credits: 4,
    batch: batchB._id,
    professor: prof1._id,
  });

  prof1.subjects = [subOS._id, subDBMS._id, subDS._id];
  await prof1.save();
  prof2.subjects = [subAlgo._id];
  await prof2.save();

  // Students
  const studentSeeds = [
    { name: 'Anish Kumar', email: 'student@gmail.com', rollNo: 'CS2401', regNo: '23105129001', phone: '+91-9123456780', batch: batchA._id, semester: 5 },
    { name: 'Maya Patel', email: 'maya@college.edu', rollNo: 'CS2402', regNo: '23105129002', phone: '+91-9123456781', batch: batchA._id, semester: 5 },
    { name: 'Rohan Verma', email: 'rohan@college.edu', rollNo: 'CS2403', regNo: '23105129003', phone: '+91-9123456782', batch: batchA._id, semester: 5 },
    { name: 'Priya Singh', email: 'priya@college.edu', rollNo: 'CS2404', regNo: '23105129004', phone: '+91-9123456783', batch: batchA._id, semester: 5 },
    { name: 'Arjun Mehta', email: 'arjun@college.edu', rollNo: 'CS2501', regNo: '24105129001', phone: '+91-9123456784', batch: batchB._id, semester: 3 },
  ];

  const createdStudents = [];
  for (const s of studentSeeds) {
    const u = await User.create({
      name: s.name,
      email: s.email,
      password: 'password123',
      role: 'student',
      phone: s.phone,
      department: 'Computer Science',
    });
    const stu = await Student.create({
      user: u._id,
      rollNo: s.rollNo,
      registrationNo: s.regNo,
      batch: s.batch,
      department: 'Computer Science',
      semester: s.semester,
      phone: s.phone,
    });
    createdStudents.push(stu);
  }

  // Study Materials
  const osPdf = createSamplePdf('sample-os-notes.pdf', 'Operating Systems Unit 1-3 Notes');
  const dbmsBook = createSamplePdf('sample-dbms-book.pdf', 'DBMS Normalization & SQL Reference');

  await StudyMaterial.create([
    {
      title: 'Unit 1–3: Process Scheduling & Deadlocks',
      description: 'Complete lecture notes covering CPU scheduling algorithms, semaphores, and Banker’s algorithm.',
      subject: subOS._id,
      batch: batchA._id,
      uploadedBy: prof1._id,
      resourceType: 'PDF',
      fileUrl: osPdf,
      fileName: 'OS_Unit_1_to_3_Notes.pdf',
      fileSize: 245000,
    },
    {
      title: 'Database Systems & SQL Reference Book',
      description: 'E-book covering ER modeling, BCNF normalization, ACID transactions, and indexing.',
      subject: subDBMS._id,
      batch: batchA._id,
      uploadedBy: prof1._id,
      resourceType: 'Book',
      fileUrl: dbmsBook,
      fileName: 'DBMS_Reference_Book.pdf',
      fileSize: 820000,
    },
  ]);

  // Assignments
  const futureDate = (days) => new Date(Date.now() + days * 86400000);
  const asg1 = await Assignment.create({
    title: 'CPU Scheduling Simulator (FCFS, SJF, RR)',
    description: 'Implement Round Robin and Shortest Job First scheduling in C/Java and attach output screenshots in a single PDF.',
    subject: subOS._id,
    batch: batchA._id,
    professor: prof1._id,
    deadline: futureDate(4),
    maxMarks: 100,
  });

  const asg2 = await Assignment.create({
    title: 'ER Diagram & SQL Normalization Lab',
    description: 'Design an ER schema for a College Library and normalize tables up to BCNF.',
    subject: subDBMS._id,
    batch: batchA._id,
    professor: prof1._id,
    deadline: futureDate(-2),
    maxMarks: 50,
  });

  const subPdf = createSamplePdf('sample-submission.pdf', 'Student Assignment Submission');
  await Submission.create([
    {
      assignment: asg2._id,
      student: createdStudents[0]._id,
      fileUrl: subPdf,
      fileName: 'CS2401_DBMS_Lab.pdf',
      submittedAt: futureDate(-3),
      status: 'On Time',
      marksObtained: 46,
      feedback: 'Well structured BCNF decomposition.',
    },
    {
      assignment: asg2._id,
      student: createdStudents[1]._id,
      fileUrl: subPdf,
      fileName: 'CS2402_DBMS_Lab.pdf',
      submittedAt: futureDate(-1),
      status: 'Late',
      marksObtained: 40,
    },
  ]);

  // Attendance records
  const batchAStudents = createdStudents.slice(0, 4);
  const dates = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'];
  for (let i = 0; i < dates.length; i++) {
    await Attendance.create({
      batch: batchA._id,
      subject: subOS._id,
      date: dates[i],
      markedBy: prof1._id,
      records: batchAStudents.map((st, idx) => ({
        student: st._id,
        status: i === 2 && idx === 2 ? 'Absent' : 'Present',
      })),
    });
    await Attendance.create({
      batch: batchA._id,
      subject: subDBMS._id,
      date: dates[i],
      markedBy: prof1._id,
      records: batchAStudents.map((st, idx) => ({
        student: st._id,
        status: i === 1 && idx === 0 ? 'Absent' : 'Present',
      })),
    });
  }

  // Mid-Sem Marks (published for OS, unpublished draft for DBMS)
  for (let i = 0; i < batchAStudents.length; i++) {
    await Mark.create({
      student: batchAStudents[i]._id,
      subject: subOS._id,
      batch: batchA._id,
      examType: 'Mid-Sem',
      marksObtained: 24 + i,
      maxMarks: 30,
      published: true,
      enteredBy: prof1._id,
    });
    await Mark.create({
      student: batchAStudents[i]._id,
      subject: subDBMS._id,
      batch: batchA._id,
      examType: 'Mid-Sem',
      marksObtained: 22 + i,
      maxMarks: 30,
      published: true,
      enteredBy: prof1._id,
    });
  }

  // Announcements
  await Announcement.create([
    {
      title: 'Mid-Sem Operating Systems Marks Published',
      description: 'Mid-semester examination marks for CS501 have been published. Students can check their scores in Attendance & Marks.',
      batch: batchA._id,
      subject: subOS._id,
      author: prof1._id,
      pinned: true,
    },
    {
      title: 'Extra Lab Session for DBMS Normalization',
      description: 'We will conduct a doubt-clearing lab session this Friday at 2:00 PM in Computer Lab 2.',
      batch: batchA._id,
      subject: subDBMS._id,
      author: prof1._id,
      pinned: false,
    },
  ]);

  // Syllabus & PYQs
  const sylPdf = createSamplePdf('sample-cs501-syllabus.pdf', 'CS501 Operating Systems Syllabus');
  const pyqPdf = createSamplePdf('sample-cs501-pyq-2025.pdf', 'CS501 End-Sem Question Paper 2025');

  await Syllabus.create([
    {
      title: 'CS501 Operating Systems Official Syllabus',
      subject: subOS._id,
      semester: 5,
      description: 'Complete 5-module university syllabus with recommended textbooks.',
      fileUrl: sylPdf,
      fileName: 'CS501_OS_Syllabus.pdf',
      uploadedBy: prof1._id,
    },
    {
      title: 'CS502 Database Management Systems Syllabus',
      subject: subDBMS._id,
      semester: 5,
      description: 'Covers relational algebra, SQL, normalization, and transaction concurrency.',
      fileUrl: sylPdf,
      fileName: 'CS502_DBMS_Syllabus.pdf',
      uploadedBy: prof1._id,
    },
  ]);

  await PreviousYearPaper.create([
    {
      title: 'Operating Systems End-Sem Paper 2025',
      subject: subOS._id,
      year: 2025,
      semester: 5,
      examType: 'End-Sem',
      fileUrl: pyqPdf,
      fileName: 'CS501_EndSem_2025.pdf',
      uploadedBy: prof1._id,
    },
    {
      title: 'DBMS Mid-Sem Question Paper 2025',
      subject: subDBMS._id,
      year: 2025,
      semester: 5,
      examType: 'Mid-Sem',
      fileUrl: pyqPdf,
      fileName: 'CS502_MidSem_2025.pdf',
      uploadedBy: prof1._id,
    },
  ]);

  await ensureReferenceCollections();
  console.log('Seeded MongoDB successfully! Demo credentials: prof@gmail.com / password123, student@gmail.com / password123');
}
