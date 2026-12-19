import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import UserModel from './models/Users.js';
import { createMailer } from './mailer.js';
import { mountPasswordReset } from './password-reset.js';
import { mountAuth } from './auth.js';
import { mountWorkspace } from './workspace.js';

const app = express();

const port = Number(process.env.PORT || 3003);

const clientUrl = new URL(
    process.env.CLIENT_URL || 'http://localhost:5173'
).origin;

const secret = process.env.JWT_SECRET || (
    process.env.NODE_ENV !== 'production'
        ? crypto.randomBytes(48).toString('hex')
        : ''
);

if (!secret || secret.length < 32) {
    throw new Error(
        'Set JWT_SECRET to a random string of at least 32 characters.'
    );
}

if (!process.env.MONGO_URI) {
    throw new Error(
        'Set MONGO_URI in server/.env (see .env.example).'
    );
}

app.use(cors({ origin: clientUrl }));

app.use(express.json({ limit: '100kb' }));

app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

// Email configuration

const mailer = await createMailer();

if (mailer?.mode === 'smtp') {
    mailer.verify()
        .then(() => {
            console.log('SMTP email service is ready.');
        })
        .catch(error => {
            console.error(
                'SMTP authentication/connection failed:',
                error.code || error.name,
                error.message
            );
        });
} else {
    console.warn(
        'SMTP is not configured. Registration requires a real email sender.'
    );
}

// Authentication

const authenticate = mountAuth(app, {
    users: UserModel,
    bcrypt,
    mailer,
    clientUrl,
    secret
});

// Password reset

mountPasswordReset(app, {
    users: UserModel,
    bcrypt,
    mailer,
    clientUrl
});

// User workspace

mountWorkspace(app, authenticate);

// Server health

app.get('/health', (_req, res) => {
    res.json({
        ok: mongoose.connection.readyState === 1,
        emailConfigured: mailer?.mode === 'smtp'
    });
});

// Error handling

app.use((error, _req, res, _next) => {
    console.error('Request failed:', error.name);

    res.status(error.status || 500).json({
        message: 'Unable to complete the request. Please try again.'
    });
});

// MongoDB connection and server startup

try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log('MongoDB connected successfully.');

    app.listen(port, () => {
        console.log(
            'BeyondBuy API listening at http://localhost:' + port
        );
    });

} catch (error) {
    console.error(
        'MongoDB connection failed:',
        error.name,
        error.message
    );

    process.exit(1);
}
