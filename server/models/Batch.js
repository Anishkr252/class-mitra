import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    department: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    academicYear: { type: String, default: '2026-2027' },
    branchRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null, index: true },
    semesterRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Semester', default: null, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
  },
  { timestamps: true }
);

batchSchema.index({ department: 1, academicYear: 1, semester: 1 });

export default mongoose.model('Batch', batchSchema);
