import mongoose from 'mongoose';

const syllabusSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', default: null, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    department: { type: String, default: '', trim: true },
    semester: { type: Number, required: true, min: 1, max: 8, index: true },
    description: { type: String, default: '' },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Syllabus', syllabusSchema);
