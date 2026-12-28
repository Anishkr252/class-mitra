import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    department: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    academicYear: { type: String, default: '2026-2027' },
  },
  { timestamps: true }
);

export default mongoose.model('Batch', batchSchema);
