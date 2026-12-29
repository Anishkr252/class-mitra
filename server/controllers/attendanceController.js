import Attendance from '../models/Attendance.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';

export async function getAttendanceSession(req, res, next) {
  try {
    const { batchId, subjectId, date } = req.query;
    if (!batchId || !subjectId || !date) {
      return res.status(400).json({ error: 'batchId, subjectId, and date are required.' });
    }

    const students = await Student.find({ batch: batchId })
      .populate('user', 'name email')
      .sort({ rollNo: 1 });

    const existing = await Attendance.findOne({ batch: batchId, subject: subjectId, date });
    const statusMap = new Map();
    if (existing) {
      for (const r of existing.records) {
        statusMap.set(String(r.student), r.status);
      }
    }

    const roster = students.map((stu) => ({
      studentId: stu._id,
      rollNo: stu.rollNo,
      name: stu.user?.name || 'Student',
      email: stu.user?.email || '',
      status: statusMap.get(String(stu._id)) || 'Present',
    }));

    res.json({
      exists: Boolean(existing),
      attendanceId: existing?._id || null,
      date,
      roster,
    });
  } catch (err) {
    next(err);
  }
}

export async function saveAttendance(req, res, next) {
  try {
    const { batchId, subjectId, date, records } = req.body;
    if (!batchId || !subjectId || !date || !Array.isArray(records)) {
      return res.status(400).json({ error: 'batchId, subjectId, date, and records are required.' });
    }

    const formatted = records.map((r) => ({
      student: r.studentId || r.student,
      status: r.status === 'Absent' ? 'Absent' : 'Present',
    }));

    const doc = await Attendance.findOneAndUpdate(
      { batch: batchId, subject: subjectId, date },
      {
        batch: batchId,
        subject: subjectId,
        date,
        markedBy: req.professor._id,
        records: formatted,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json(doc);
  } catch (err) {
    next(err);
  }
}

export async function getAttendanceSummary(req, res, next) {
  try {
    if (req.user.role === 'student' && req.student) {
      const subjects = await Subject.find({ batch: req.student.batch }).sort({ code: 1 });
      const sessions = await Attendance.find({ batch: req.student.batch });

      const summary = subjects.map((sub) => {
        const subSessions = sessions.filter((s) => String(s.subject) === String(sub._id));
        let totalClasses = 0;
        let attendedClasses = 0;
        for (const ses of subSessions) {
          const rec = ses.records.find((r) => String(r.student) === String(req.student._id));
          if (rec) {
            totalClasses += 1;
            if (rec.status === 'Present') attendedClasses += 1;
          }
        }
        const absentClasses = totalClasses - attendedClasses;
        const percentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 100;
        return {
          subjectId: sub._id,
          code: sub.code,
          subject: sub.name,
          totalClasses,
          attendedClasses,
          absentClasses,
          percentage,
        };
      });

      return res.json(summary);
    }

    // Professor view: subject-wise & student-wise attendance report
    const { batchId, subjectId } = req.query;
    const filter = {};
    if (batchId) filter.batch = batchId;
    if (subjectId) filter.subject = subjectId;

    const sessions = await Attendance.find(filter)
      .populate('subject', 'name code')
      .populate('batch', 'name code')
      .sort({ date: -1 });

    const students = batchId
      ? await Student.find({ batch: batchId }).populate('user', 'name').sort({ rollNo: 1 })
      : await Student.find().populate('user', 'name').sort({ rollNo: 1 });

    const studentReport = students.map((stu) => {
      let total = 0;
      let present = 0;
      for (const ses of sessions) {
        const rec = ses.records.find((r) => String(r.student) === String(stu._id));
        if (rec) {
          total += 1;
          if (rec.status === 'Present') present += 1;
        }
      }
      return {
        studentId: stu._id,
        rollNo: stu.rollNo,
        name: stu.user?.name || 'Student',
        totalClasses: total,
        attendedClasses: present,
        absentClasses: total - present,
        percentage: total > 0 ? Math.round((present / total) * 100) : 0,
      };
    });

    res.json({
      sessionsCount: sessions.length,
      studentReport,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportAttendanceCsv(req, res, next) {
  try {
    const { batchId, subjectId } = req.query;
    const filter = {};
    if (batchId) filter.batch = batchId;
    if (subjectId) filter.subject = subjectId;

    const sessions = await Attendance.find(filter).sort({ date: 1 });
    const students = batchId
      ? await Student.find({ batch: batchId }).populate('user', 'name').sort({ rollNo: 1 })
      : await Student.find().populate('user', 'name').sort({ rollNo: 1 });

    const rows = [['Roll No', 'Student Name', 'Total Classes', 'Attended', 'Absent', 'Attendance %']];
    for (const stu of students) {
      let total = 0;
      let present = 0;
      for (const ses of sessions) {
        const rec = ses.records.find((r) => String(r.student) === String(stu._id));
        if (rec) {
          total += 1;
          if (rec.status === 'Present') present += 1;
        }
      }
      const pct = total > 0 ? Math.round((present / total) * 100) : 0;
      rows.push([stu.rollNo, stu.user?.name || 'Student', total, present, total - present, `${pct}%`]);
    }

    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance_report.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
