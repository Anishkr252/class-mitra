import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    credits: { type: Number, default: 4 },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    professor: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Subject', subjectSchema);
