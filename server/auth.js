import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { normalizeEmail, validEmail, validPassword, passwordMessage, hashToken, rateLimit } from './password-reset.js';

const windowMs = 15 * 60 * 1000;
const validToken = token => typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
export const publicUser = user => ({ _id: String(user._id), fname: user.fname, lname: user.lname, email: user.email, role: user.role || 'user', emailVerified: user.emailVerified !== false });

export function mountAuth(app, { users, bcrypt, mailer, clientUrl, secret, now = Date.now }) {
    const stamp = user => crypto.createHmac('sha256', secret).update(user.password).digest('hex');
    const signedIn = user => ({
        user: publicUser(user),
        token: jwt.sign({ sub: String(user._id), stamp: stamp(user) }, secret, { algorithm: 'HS256', expiresIn: '12h' }),
        message: 'success'
    });

    const authenticate = async (req, res, next) => {
        try {
            const token = req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
            const claims = jwt.verify(token || '', secret, { algorithms: ['HS256'] });
            const user = await users.findById(claims.sub);
            if (!user || user.emailVerified === false || claims.stamp !== stamp(user)) throw new Error('Invalid session');
            req.user = user;
        } catch {
            return res.status(401).json({ message: 'Your session has ended. Please sign in again.' });
        }
        next();
    };

    app.post('/register', rateLimit({limit: 20, windowMs}), rateLimit({limit: 5, windowMs, key: req => normalizeEmail(req.body?.email)}), async (req, res) => {
        const { fname, lname, email, password } = req.body || {};
        const cleanEmail = normalizeEmail(email);
        if (![fname, lname].every(v => typeof v === 'string' && v.trim() && v.trim().length <= 100) || !validEmail(cleanEmail)) {
            return res.status(400).json({ message: 'Enter your first name, last name and a valid email address.' });
        }
        if (!validPassword(password)) return res.status(400).json({ message: passwordMessage });
        if (mailer?.mode !== 'smtp' || !mailer.sendVerification) {
            return res.status(503).json({ message: 'Email service is not configured. Set up SMTP in server/.env before creating an account.' });
        }
        try {
            let user = await users.findOne({ email: cleanEmail });
            if (user && (user.emailVerified !== false || !await bcrypt.compare(password, user.password))) {
                return res.status(409).json({ message: 'An account already exists for this email. Sign in or reset your password.' });
            }
            if (!user) {
                user = new users({ fname: fname.trim(), lname: lname.trim(), email: cleanEmail,
                    password: await bcrypt.hash(password, 12), role: 'user', emailVerified: false });
            }
            const token = crypto.randomBytes(32).toString('hex');
            user.verificationToken = hashToken(token);
            user.verificationExpires = new Date(now() + 60 * 60 * 1000);
            await user.save();
            const url = new URL('/verify-email', clientUrl);
            url.searchParams.set('token', token);
            try {
                await mailer.sendVerification({ to: user.email, url: url.toString() });
            } catch (error) {
                await users.updateOne({ _id: user._id, verificationToken: hashToken(token) }, { $unset: { verificationToken: '', verificationExpires: '' } });
                console.error('Verification email failed:', error.code || error.name);
                return res.status(503).json({ message: 'Your verification email could not be sent. Check the server email settings, then submit the same registration details again.' });
            }
            return res.status(201).json({ message: 'Verification email sent. Check your inbox and spam folder, then confirm your email to open your dashboard.', email: user.email });
        } catch (error) {
            if (error.code === 11000) return res.status(409).json({ message: 'This email is already registered. Try signing in or registering again if it is unverified.' });
            console.error('Registration failed:', error.name);
            return res.status(500).json({ message: 'Unable to complete registration. Please try again.' });
        }
    });

    // Old links targeting the API still lead to the frontend confirmation screen.
    app.get('/verify-email', (req, res) => {
        res.set('Cache-Control', 'no-store');
        res.set('Referrer-Policy', 'no-referrer');
        if (!validToken(req.query.token)) return res.status(400).send('Invalid verification link.');
        const url = new URL('/verify-email', clientUrl);
        url.searchParams.set('token', req.query.token);
        return res.redirect(url.toString());
    });

    app.post('/verify-email', rateLimit({limit: 30, windowMs}), async (req, res) => {
        const token = req.body?.token;
        if (!validToken(token)) return res.status(400).json({ message: 'This verification link is invalid or expired. Register again to request a new link.' });
        try {
            const user = await users.findOneAndUpdate({ emailVerified: false, verificationToken: hashToken(token), verificationExpires: { $gt: new Date(now()) } },
                { $set: { emailVerified: true }, $unset: { verificationToken: '', verificationExpires: '' } }, { new: true });
            if (!user) return res.status(400).json({ message: 'This verification link has expired or was already used. Sign in if you have verified your email, or register again for a new link.' });
            // Email proof completes signup and opens a regular authenticated session.
            return res.json(signedIn(user));
        } catch (error) {
            console.error('Verification failed:', error.name);
            return res.status(500).json({ message: 'Unable to verify email. Please try again.' });
        }
    });

    const login = adminOnly => async (req, res) => {
        const { email, password } = req.body || {};
        const cleanEmail = normalizeEmail(email);
        if (!validEmail(cleanEmail) || typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) return res.status(400).json({ message: 'Enter a valid email and password.' });
        try {
            const user = await users.findOne({ email: cleanEmail });
            if (!user || !await bcrypt.compare(password, user.password)) return res.status(401).json({ message: 'Invalid email or password.' });
            if (user.emailVerified === false) return res.status(403).json({ message: 'Please confirm the email sent to your inbox. Register again with the same details if you need a new link.' });
            if (adminOnly && user.role !== 'admin') return res.status(403).json({ message: 'This account does not have administrator access.' });
            return res.json(signedIn(user));
        } catch (error) {
            console.error('Login failed:', error.name);
            return res.status(500).json({ message: 'Unable to sign in. Please try again.' });
        }
    };
    app.post('/login', rateLimit({limit: 30, windowMs}), login(false));
    app.post('/admin/login', rateLimit({limit: 20, windowMs}), login(true));
    app.get('/me', authenticate, (req, res) => res.json({ user: publicUser(req.user) }));
    app.get('/admin/overview', authenticate, async (req, res) => {
        if (req.user.role !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
        const [totalUsers, totalAdmins] = await Promise.all([users.countDocuments({}), users.countDocuments({ role: 'admin' })]);
        res.json({ totalUsers, totalAdmins });
    });
    return authenticate;
}
