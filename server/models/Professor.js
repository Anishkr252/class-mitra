import mongoose from 'mongoose';

function getDefaultAcademicBatch() {
  const now = new Date();
  const startYear = now.getMonth() + 1 >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

const professorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    department: { type: String, default: 'Computer Science' },
    designation: { type: String, default: 'Assistant Professor' },
    phone: { type: String, default: '' },
    office: { type: String, default: 'Block A, Room 204' },
    teachingSemester: { type: Number, default: 1, min: 1, max: 8 },
    academicBatch: { type: String, default: getDefaultAcademicBatch, trim: true },
    hasSelectedClass: { type: Boolean, default: false },
    subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
    batches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }],
  },
  { timestamps: true }
);

export default mongoose.model('Professor', professorSchema);
