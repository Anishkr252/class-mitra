import mongoose from 'mongoose';

const academicClassSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null, index: true },
    department: { type: String, required: true, trim: true },
    semesterRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Semester', default: null, index: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    academicYear: { type: String, required: true, default: '2026-2027', trim: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', default: null, index: true },
    professors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Professor' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', default: null },
  },
  { timestamps: true }
);

academicClassSchema.index({ department: 1, academicYear: 1, semester: 1 }, { unique: true });

export default mongoose.model('AcademicClass', academicClassSchema);
