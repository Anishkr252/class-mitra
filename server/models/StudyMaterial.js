import mongoose from 'mongoose';

const studyMaterialSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    academicClass: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicClass', default: null, index: true },
    department: { type: String, default: '', trim: true },
    academicBatch: { type: String, default: '', trim: true },
    semester: { type: Number, min: 1, max: 8 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Professor', required: true },
    resourceType: { type: String, enum: ['PDF', 'Book', 'Notes', 'Slides'], default: 'PDF' },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('StudyMaterial', studyMaterialSchema);
