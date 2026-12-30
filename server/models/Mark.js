import mongoose from 'mongoose';

const markSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    examType: { type: String, default: 'Mid-Sem' },
    marksObtained: { type: Number, required: true, min: 0 },
    maxMarks: { type: Number, required: true, default: 30, min: 1 },
    published: { type: Boolean, default: false, index: true },
    enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true },
  },
  { timestamps: true }
);

markSchema.index({ student: 1, subject: 1, examType: 1 }, { unique: true });

export default mongoose.model('Mark', markSchema);
