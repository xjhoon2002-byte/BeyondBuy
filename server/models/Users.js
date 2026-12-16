
import mongoose from 'mongoose';

const UserSchema = mongoose.Schema({
    fname: { type: String, required: true },
    lname: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },

    // Email verification
    emailVerified: { type: Boolean },
    verificationToken: { type: String },
    verificationExpires: { type: Date },

    // Password reset
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date }
});

const UserModel = mongoose.model("Users", UserSchema, "Users");

export default UserModel;
