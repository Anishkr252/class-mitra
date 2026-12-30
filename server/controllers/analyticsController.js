import Student from '../models/Student.js';
import Batch from '../models/Batch.js';
import Subject from '../models/Subject.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Attendance from '../models/Attendance.js';
import Mark from '../models/Mark.js';
import Announcement from '../models/Announcement.js';
import StudyMaterial from '../models/StudyMaterial.js';
import Syllabus from '../models/Syllabus.js';
import PreviousYearPaper from '../models/PreviousYearPaper.js';
import Professor from '../models/Professor.js';

export async function getProfessorAnalytics(req, res, next) {
  try {
    const requestedSem = Number(req.query.semester);
    const hasSem = Number.isInteger(requestedSem) && requestedSem >= 1 && requestedSem <= 8;

    const subjectFilter = hasSem ? { semester: requestedSem } : {};
    const subjects = await Subject.find(subjectFilter).sort({ code: 1 });
    const subjectIds = subjects.map((s) => s._id);

    const [totalStudents, totalClasses, batches, assignments, submissions, attendanceDocs, marksDocs, announcements] =
      await Promise.all([
        Student.countDocuments(hasSem ? { semester: requestedSem } : {}),
        Batch.countDocuments(),
        Batch.find().sort({ semester: 1, name: 1 }).limit(4),
        Assignment.find(hasSem ? { subject: { $in: subjectIds } } : {}).populate('subject', 'code name'),
        Submission.find(),
        Attendance.find(hasSem ? { subject: { $in: subjectIds } } : {})
          .populate('subject', 'code name')
          .sort({ date: -1 }),
        Mark.find(hasSem ? { subject: { $in: subjectIds } } : {}).populate('subject', 'code name'),
        Announcement.find(hasSem ? { $or: [{ subject: { $in: subjectIds } }, { subject: null }] } : {})
          .populate('subject', 'code name')
          .populate('batch', 'name code')
          .sort({ pinned: -1, createdAt: -1 })
          .limit(4),
      ]);

    const todayISO = new Date().toISOString().split('T')[0];
    const todaysSessions = attendanceDocs.filter((a) => a.date === todayISO);
    const refSessions = todaysSessions.length > 0 ? todaysSessions : attendanceDocs.slice(0, 3);

    let presentCount = 0;
    let totalRecs = 0;
    for (const s of refSessions) {
      for (const r of s.records) {
        totalRecs += 1;
        if (r.status === 'Present') presentCount += 1;
      }
    }
    const todaysAttendancePct = totalRecs > 0 ? Math.round((presentCount / totalRecs) * 100) : 0;

    let totalExpectedSubmissions = 0;
    for (const a of assignments) {
      const batchCount = await Student.countDocuments({ batch: a.batch });
      totalExpectedSubmissions += batchCount;
    }
    const pendingSubmissions = Math.max(0, totalExpectedSubmissions - submissions.length);

    // Attendance Overview Chart (subject-wise %)
    const attendanceOverview = subjects.map((sub) => {
      const subSessions = attendanceDocs.filter((a) => String(a.subject?._id) === String(sub._id));
      let pres = 0;
      let tot = 0;
      for (const ses of subSessions) {
        for (const r of ses.records) {
          tot += 1;
          if (r.status === 'Present') pres += 1;
        }
      }
      return {
        subject: sub.code,
        attendance: tot > 0 ? Math.round((pres / tot) * 100) : 0,
      };
    });

    // Assignment submission stats chart
    const assignmentStats = assignments.map((asg) => {
      const subs = submissions.filter((s) => String(s.assignment) === String(asg._id));
      return {
        name: asg.title.slice(0, 18),
        onTime: subs.filter((s) => s.status === 'On Time').length,
        late: subs.filter((s) => s.status === 'Late').length,
      };
    });

    // Student performance overview (average mid-sem % per subject)
    const performanceOverview = subjects.map((sub) => {
      const subMarks = marksDocs.filter((m) => String(m.subject?._id) === String(sub._id));
      const avg = subMarks.length
        ? Math.round(
            subMarks.reduce((acc, m) => acc + (m.marksObtained / (m.maxMarks || 30)) * 100, 0) /
              subMarks.length
          )
        : 0;
      return { subject: sub.code, avgScore: avg };
    });

    res.json({
      kpis: {
        totalClasses,
        totalStudents,
        totalSubjects: subjects.length,
        activeAssignments: assignments.length,
        pendingSubmissions,
        todaysAttendancePct,
      },
      myClasses: batches,
      recentAnnouncements: announcements,
      charts: {
        attendanceOverview,
        assignmentStats,
        performanceOverview,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudentAnalytics(req, res, next) {
  try {
    const student = req.student;
    if (!student) {
      return res.status(404).json({ error: 'Student profile not found.' });
    }

    const [subjects, assignments, submissions, attendanceDocs, publishedMarks, rawAnnouncements, rawMaterials, rawSyllabus, rawPyqs, rawProfessors] =
      await Promise.all([
        Subject.find({ $or: [{ batch: student.batch }, { semester: student.semester }] }).sort({ code: 1 }),
        Assignment.find({ batch: student.batch }),
        Submission.find({ student: student._id }),
        Attendance.find({ batch: student.batch }),
        Mark.find({ student: student._id, published: true }).populate('subject', 'code name'),
        Announcement.find({ $or: [{ batch: student.batch }, { batch: null }] })
          .populate('subject', 'code name')
          .sort({ pinned: -1, createdAt: -1 }),
        StudyMaterial.find().populate('subject', 'code name').sort({ createdAt: -1 }),
        Syllabus.find().populate('subject', 'code name').sort({ createdAt: -1 }),
        PreviousYearPaper.find().populate('subject', 'code name').sort({ year: -1, createdAt: -1 }),
        Professor.find().populate('user', 'name email phone').populate('subjects', 'code name'),
      ]);

    const announcements = rawAnnouncements
      .filter((a) => {
        if (a.department && a.department !== student.department) return false;
        if (a.academicBatch && a.academicBatch !== student.academicBatch) return false;
        if (a.semester && Number(a.semester) !== Number(student.semester)) return false;
        return true;
      })
      .slice(0, 4);

    const recentMaterials = rawMaterials
      .filter((m) => {
        const hasScopedMeta = Boolean(m.department || m.academicBatch || m.semester);
        if (hasScopedMeta) {
          if (m.department && m.department !== student.department) return false;
          if (m.academicBatch && m.academicBatch !== student.academicBatch) return false;
          if (m.semester && Number(m.semester) !== Number(student.semester)) return false;
          return true;
        }
        return !student.batch || String(m.batch) === String(student.batch);
      })
      .slice(0, 4);

    const relevantSyllabus = rawSyllabus
      .filter((s) => (!s.department || s.department === student.department) && (!s.semester || Number(s.semester) === Number(student.semester)))
      .slice(0, 3);

    const relevantPyqs = rawPyqs
      .filter((p) => (!p.department || p.department === student.department) && (!p.semester || Number(p.semester) === Number(student.semester)))
      .slice(0, 3);

    const associatedFaculty = rawProfessors
      .filter(
        (p) =>
          (student.batch && p.batches?.some((b) => String(b) === String(student.batch))) ||
          (student.department && p.department === student.department)
      )
      .slice(0, 4);

    const subjectAttendanceChart = subjects.map((sub) => {
      const subSessions = attendanceDocs.filter((a) => String(a.subject) === String(sub._id));
      let total = 0;
      let attended = 0;
      for (const ses of subSessions) {
        const rec = ses.records.find((r) => String(r.student) === String(student._id));
        if (rec) {
          total += 1;
          if (rec.status === 'Present') attended += 1;
        }
      }
      return {
        subject: sub.code,
        percentage: total > 0 ? Math.round((attended / total) * 100) : 100,
        attended,
        total,
      };
    });

    const totalAttended = subjectAttendanceChart.reduce((s, c) => s + c.attended, 0);
    const totalClasses = subjectAttendanceChart.reduce((s, c) => s + c.total, 0);
    const overallAttendancePct = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 100;

    const completedAssignments = submissions.length;
    const pendingAssignments = Math.max(0, assignments.length - completedAssignments);
    const onTimeCount = submissions.filter((s) => s.status === 'On Time').length;
    const lateCount = submissions.filter((s) => s.status === 'Late').length;

    const assignmentCompletionChart = [
      { status: 'On Time', count: onTimeCount },
      { status: 'Late', count: lateCount },
      { status: 'Pending', count: pendingAssignments },
    ];

    const academicPerformanceChart = publishedMarks.map((m) => ({
      subject: m.subject?.code || 'SUB',
      score: Math.round((m.marksObtained / (m.maxMarks || 30)) * 100),
      marks: m.marksObtained,
      maxMarks: m.maxMarks,
    }));

    res.json({
      kpis: {
        totalSubjects: subjects.length,
        overallAttendancePct,
        pendingAssignments,
        completedAssignments,
      },
      latestAnnouncements: announcements,
      recentMaterials,
      relevantSyllabus,
      relevantPyqs,
      associatedFaculty,
      charts: {
        subjectAttendanceChart,
        assignmentCompletionChart,
        academicPerformanceChart,
      },
    });
  } catch (err) {
    next(err);
  }
}
