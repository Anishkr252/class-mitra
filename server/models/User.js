import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: {
      type: String,
      required: function () {
        return !this.googleSub;
      },
      minlength: 6,
      select: false,
    },
    role: { type: String, enum: ['professor', 'student'], required: true, index: true },
    roleConfirmed: { type: Boolean, default: true },
    googleSub: { type: String, unique: true, sparse: true, index: true },
    authProvider: { type: String, enum: ['local', 'google', 'both'], default: 'local' },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '' },
    department: { type: String, default: 'Computer Science' },
    resetOtp: { type: String, select: false },
    resetOtpExpires: { type: Date, select: false },
    resetOtpAttempts: { type: Number, default: 0, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('User', userSchema);
