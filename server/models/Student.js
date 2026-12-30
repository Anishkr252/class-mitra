import mongoose from 'mongoose';

function getDefaultAcademicBatch() {
  const now = new Date();
  const startYear = now.getMonth() + 1 >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    rollNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
    registrationNo: { type: String, default: '', trim: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    academicClasses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass' }],
    academicBatch: { type: String, default: getDefaultAcademicBatch, trim: true },
    session: { type: String, default: '', trim: true },
    hasSelectedClass: { type: Boolean, default: false },
    department: { type: String, default: 'Computer Science' },
    semester: { type: Number, default: 5, min: 1, max: 8 },
    phone: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Student', studentSchema);
