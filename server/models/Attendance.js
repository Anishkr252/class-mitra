import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    department: { type: String, default: '', trim: true },
    academicBatch: { type: String, default: '', trim: true },
    semester: { type: Number, min: 1, max: 8 },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true },
    records: [
      {
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
        status: { type: String, enum: ['Present', 'Absent'], required: true },
      },
    ],
  },
  { timestamps: true }
);

attendanceSchema.index({ batch: 1, subject: 1, date: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
