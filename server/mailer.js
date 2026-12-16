export async function createMailer(env = process.env) {
    const mode = env.RESET_EMAIL_MODE || 'smtp';
    if (mode === 'console') {
        if (env.NODE_ENV === 'production') throw new Error('Console email mode is forbidden in production.');
        console.warn('Development email mode: reset links will appear in the server terminal, not an inbox.');
        return { mode, async send({ url }) { console.log('\n[LOCAL PASSWORD RESET LINK] ' + url + '\n'); } };
    }
    if (mode !== 'smtp') throw new Error('RESET_EMAIL_MODE must be smtp or console.');
    const user = env.EMAIL_USER?.trim();
    const pass = env.EMAIL_PASS?.replace(/\s/g, '');
    if (!user || !pass) return null;
    const { default: nodemailer } = await import('nodemailer');
    const transport = nodemailer.createTransport({
        host: 'smtp.gmail.com', port: 465, secure: true,
        auth: { user, pass }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000
    });
    return { mode, async send({ to, url }) {
        await transport.sendMail({
            from: { name: 'BeyondBuy', address: user }, to: { address: to, name: '' },
            subject: 'Reset your BeyondBuy password',
            text: `To reset your BeyondBuy password, open this link:\n\n${url}\n\nThis link expires in 30 minutes and can only be used once. If you did not request a reset, ignore this email.`
        });
    } };
}
