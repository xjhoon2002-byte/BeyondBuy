import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import UserModel from './models/Users.js';
import 'dotenv/config';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3003;

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Atlas connected successfully!"))
    .catch((err) => console.error("MongoDB connection error:", err));

app.listen(PORT, () => {
    console.log("Server connected at port no " + PORT);
});

// Registration

app.post("/register", async (req, res) => {
    try {
        const { fname, lname, email, password } = req.body;

        if (![fname, lname, email, password].every(
            value => typeof value === "string" && value.trim()
        )) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        if (
            password.length < 12 ||
            !/\d/.test(password) ||
            !/[^A-Za-z0-9\s]/.test(password) ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: "Password must be at least 12 characters and include a number and a symbol (maximum 72 bytes)."
            });
        }

        let user = await UserModel.findOne({
            email: cleanEmail
        });

        if (user) {
            if (
                user.emailVerified !== false ||
                !await bcrypt.compare(password, user.password)
            ) {
                return res.status(409).json({
                    message: "User already exists."
                });
            }
        } else {
            const hashedPassword = await bcrypt.hash(password, 10);

            user = new UserModel({
                fname: fname.trim(),
                lname: lname.trim(),
                email: cleanEmail,
                password: hashedPassword,
                emailVerified: false
            });
        }

        // Generate verification token
        const token = crypto.randomBytes(32).toString('hex');

        user.verificationToken = hashToken(token);

        user.verificationExpires = new Date(
            Date.now() + 60 * 60 * 1000
        );

        await user.save();

        // Generate verification link
        const verificationLink = new URL(
            '/verify-email',
            process.env.SERVER_URL || 'http://localhost:3003'
        );

        verificationLink.searchParams.set('token', token);

        // Send email to the registered client
        const info = await transporter.sendMail({
            from: `"BeyondBuy" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
            to: user.email,
            subject: "BeyondBuy - Verify your email",
            html: `
                <div style="font-family: Arial; padding: 25px;">

                    <h1 style="color: #176B55;">
                        Welcome to BeyondBuy!
                    </h1>

                    <p>Thank you for creating an account.</p>

                    <p>Please verify your email address
                    by clicking the button below.</p>

                    <a href="${verificationLink}"
                        style="
                            background-color: #176B55;
                            color: white;
                            padding: 14px 25px;
                            text-decoration: none;
                            border-radius: 6px;
                            display: inline-block;
                        ">
                        Verify Email
                    </a>

                    <p>This link expires in one hour.</p>

                    <p>If you did not create this account,
                    please ignore this email.</p>

                    <p>BeyondBuy Team</p>
                </div>
            `
        });

        console.log("Verification email accepted:", info.accepted);

        return res.json({
            message: "Account created! Please check your inbox to verify your email."
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "Unable to complete registration. Please try again."
        });
    }
});

// Email Verification 

app.get("/verify-email", (req, res) => {
    const { token } = req.query;

    res.set("Cache-Control", "no-store");
    res.set("Referrer-Policy", "no-referrer");

    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return res.status(400).send("Invalid verification link.");
    }

    res.send(`
        <div style="
            font-family: Arial;
            text-align: center;
            margin-top: 100px;
        ">
            <h1 style="color: #176B55;">
                BeyondBuy
            </h1>

            <h2>Verify your email address</h2>

            <form method="POST" action="/verify-email">
                <input type="hidden" name="token" value="${token}">

                <button type="submit" style="
                    background: #176B55;
                    color: white;
                    padding: 14px 25px;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                ">
                    Confirm Email
                </button>
            </form>
        </div>
    `);
});

app.post(
    "/verify-email",
    express.urlencoded({ extended: false }),
    async (req, res) => {
        try {
            const { token } = req.body;

            if (
                typeof token !== "string" ||
                !/^[a-f0-9]{64}$/.test(token)
            ) {
                return res.status(400).send(
                    "Invalid verification link."
                );
            }

            const user = await UserModel.findOneAndUpdate(
                {
                    verificationToken: hashToken(token),
                    verificationExpires: {
                        $gt: new Date()
                    },
                    emailVerified: false
                },
                {
                    $set: {
                        emailVerified: true
                    },
                    $unset: {
                        verificationToken: "",
                        verificationExpires: ""
                    }
                }
            );

            if (!user) {
                return res.status(400).send(
                    "Invalid or expired verification link."
                );
            }

            const loginUrl = new URL(
                '/',
                process.env.CLIENT_URL || 'http://localhost:5173'
            );

            res.set("Cache-Control", "no-store");
            res.set("Referrer-Policy", "no-referrer");

            return res.send(`
                <div style="
                    text-align: center;
                    font-family: Arial;
                    margin-top: 100px;
                ">
                    <h1 style="color: #176B55;">
                        Email verified successfully!
                    </h1>

                    <p>Your BeyondBuy account is now active.</p>

                    <a href="${loginUrl}" style="
                        background: #176B55;
                        color: white;
                        padding: 14px 25px;
                        text-decoration: none;
                        border-radius: 6px;
                    ">
                        Sign In
                    </a>
                </div>
            `);

        } catch (error) {
            console.error("Verification error:", error.message);

            return res.status(500).send(
                "Unable to verify email."
            );
        }
    }
);

// Login

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = await UserModel.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const match = await bcrypt.compare(
            password,
            user.password
        );

        if (!match) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Check email verification
        if (user.emailVerified === false) {
            return res.status(403).json({
                message: "Please check your inbox and verify your email before signing in."
            });
        }

        return res.json({
            user: {
                _id: user._id,
                fname: user.fname,
                lname: user.lname,
                email: user.email
            },
            message: "success"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Error in Login."
        });
    }
});


// Email configuration

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: Number(process.env.EMAIL_PORT || 587) === 465,
    requireTLS: Number(process.env.EMAIL_PORT || 587) !== 465,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

transporter.verify((error) => {
    if (error) {
        console.error("Email connection failed:", error.message);
    } else {
        console.log("Email service is ready!");
    }
});

const consoleEmail = false;

const resetMessage =
    "If an account exists with this email address, you will receive a password reset link.";

const hashToken = token =>
    crypto.createHash('sha256').update(token).digest('hex');



// Forgot Password
app.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Email is required.'
            });
        }

        if (!consoleEmail && !transporter) {
            return res.status(503).json({
                success: false,
                message: 'Email service is not configured.'
            });
        }

        // Find the registered user in MongoDB
        const user = await UserModel.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.json({
                success: true,
                message: resetMessage
            });
        }

        // Generate a secure reset token
        const token = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashToken(token);

        // Create reset link
        const resetLink = new URL(
            '/reset-password',
            process.env.CLIENT_URL || 'http://localhost:5173'
        );

        resetLink.searchParams.set('token', token);

        // Store token and expiry in MongoDB
        await UserModel.updateOne(
            { _id: user._id },
            {
                $set: {
                    resetPasswordToken: tokenHash,
                    resetPasswordExpires: new Date(
                        Date.now() + 15 * 60 * 1000
                    )
                }
            }
        );

        try {
            // Local development
            if (consoleEmail) {
                console.log(
                    'Password reset link:',
                    resetLink.toString()
                );
            
            } else {
// Send email to the registered user
        
const info = await transporter.sendMail({
    from: `"BeyondBuy" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to: user.email,
    subject: "BeyondBuy - Reset your password",
    html: `
        <div style="font-family: Arial; padding: 25px;">

            <h1 style="color: #176B55;">
                BeyondBuy
            </h1>

            <h2>Reset your password</h2>

            <p>We received a request to reset
            your BeyondBuy password.</p>

            <p>Click the button below to create
            a new password.</p>

            <a href="${resetLink}"
                style="
                    background-color: #176B55;
                    color: white;
                    padding: 14px 25px;
                    text-decoration: none;
                    border-radius: 6px;
                    display: inline-block;
                ">
                Reset Password
            </a>

            <p>This link expires in 15 minutes.</p>

            <p>If you did not request a password reset,
            please ignore this email.</p>

            <p>BeyondBuy Team</p>

        </div>
    `
});

console.log("Reset email accepted:", info.accepted);
console.log("Rejected:", info.rejected);
console.log("SMTP response:", info.response);

            }
        } catch (error) {
            await UserModel.updateOne(
                {
                    _id: user._id,
                    resetPasswordToken: tokenHash
                },
                {
                    $unset: {
                        resetPasswordToken: '',
                        resetPasswordExpires: ''
                    }
                }
            );

            console.error("Email error:", error.message);
        }

        return res.json({
            success: true,
            message: resetMessage
        });

    } catch (error) {
        console.error('Forgot password failed:', error.name);

        return res.status(500).json({
            success: false,
            message: 'Unable to process reset request.'
        });
    }
});

// Reset Password
app.post('/reset-password', async (req, res) => {
    try {
        const { token, password } = req.body;

        // Validate token
        if (
            typeof token !== 'string' ||
            !/^[a-f0-9]{64}$/.test(token)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset link.'
            });
        }

        // Validate new password
        if (
            typeof password !== 'string' ||
            password.length < 12 ||
            !/\d/.test(password) ||
            !/[^A-Za-z0-9\s]/.test(password) ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 12 characters, include a number and a symbol, and be at most 72 bytes.'
            });
        }

        // Check whether token exists and has not expired
        const filter = {
            resetPasswordToken: hashToken(token),
            resetPasswordExpires: {
                $gt: new Date()
            }
        };

        if (!await UserModel.exists(filter)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset link.'
            });
        }

        // Hash the new password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Update password and remove the reset token
        const user = await UserModel.findOneAndUpdate(
            {
                ...filter,
                resetPasswordExpires: {
                    $gt: new Date()
                }
            },
            {
                $set: {
                    password: hashedPassword
                },
                $unset: {
                    resetPasswordToken: '',
                    resetPasswordExpires: ''
                }
            }
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset link.'
            });
        }

        return res.json({
            success: true,
            message: 'Password reset successfully.'
        });

    } catch (error) {
        console.error('Reset password failed:', error.name);

        return res.status(500).json({
            success: false,
            message: 'Unable to reset password.'
        });
    }
});
