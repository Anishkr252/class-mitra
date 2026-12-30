import mongoose from 'mongoose';

const semesterSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true, unique: true, min: 1, max: 8 },
    label: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Semester', semesterSchema);
