import mongoose from 'mongoose';

const previousYearPaperSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', default: null, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    department: { type: String, default: '', trim: true },
    year: { type: Number, required: true, index: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    examType: { type: String, enum: ['Mid-Sem', 'End-Sem'], default: 'End-Sem' },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('PreviousYearPaper', previousYearPaperSchema);
