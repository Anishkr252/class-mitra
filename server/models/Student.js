import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    rollNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
    registrationNo: { type: String, default: '', trim: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    department: { type: String, default: 'Computer Science' },
    semester: { type: Number, default: 5, min: 1, max: 8 },
    phone: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Student', studentSchema);
