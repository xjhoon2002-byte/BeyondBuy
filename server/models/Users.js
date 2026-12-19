import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
    name: { type: String, required: true, maxlength: 120 },
    store: { type: String, maxlength: 120, default: '' },
    warrantyEnd: { type: String, default: '' },
    serviceDue: { type: String, default: '' },
    serial: { type: String, maxlength: 120, default: '' },
    maintenance: [{ type: String }]
});
const UserSchema = new mongoose.Schema({
    fname: { type: String, required: true },
    lname: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    emailVerified: Boolean,
    verificationToken: { type: String, index: { sparse: true } },
    verificationExpires: Date,
    resetPasswordToken: { type: String, index: { sparse: true } },
    resetPasswordExpires: Date,
    products: { type: [productSchema], default: [] },
    dashboardPreferences: { type: [String], default: ['maintenance', 'warranty', 'reminders'] }
});

export default mongoose.model('Users', UserSchema, 'Users');
