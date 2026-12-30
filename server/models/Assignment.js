import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    professor: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true },
    deadline: { type: Date, required: true, index: true },
    maxMarks: { type: Number, default: 100, min: 1 },
    attachmentUrl: { type: String, default: '' },
    attachmentName: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Assignment', assignmentSchema);
