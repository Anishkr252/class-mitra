import mongoose from 'mongoose';

const professorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    department: { type: String, default: 'Computer Science' },
    designation: { type: String, default: 'Assistant Professor' },
    phone: { type: String, default: '' },
    office: { type: String, default: 'Block A, Room 204' },
    subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
    batches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }],
  },
  { timestamps: true }
);

export default mongoose.model('Professor', professorSchema);
