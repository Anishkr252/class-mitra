import mongoose from 'mongoose';

const classEnrollmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    department: { type: String, default: '', trim: true },
    academicYear: { type: String, default: '', trim: true },
    semester: { type: Number, min: 1, max: 8 },
    status: { type: String, enum: ['Active', 'Completed', 'Dropped'], default: 'Active' },
    enrolledAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

classEnrollmentSchema.index({ student: 1, batch: 1 }, { unique: true });

export default mongoose.model('ClassEnrollment', classEnrollmentSchema);
