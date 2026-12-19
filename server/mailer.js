export async function createMailer(env = process.env, transportFactory) {
    const mode = env.RESET_EMAIL_MODE || 'smtp';
    if (mode === 'console') {
        if (env.NODE_ENV === 'production') throw new Error('Console email mode is forbidden in production.');
        return { mode, async send({ url }) { console.log('[LOCAL PASSWORD RESET LINK] ' + url); } };
    }
    if (mode !== 'smtp') throw new Error('RESET_EMAIL_MODE must be smtp or console.');
    const user = env.EMAIL_USER?.trim();
    const host = env.EMAIL_HOST?.trim() || 'smtp.gmail.com';
    const pass = host.toLowerCase() === 'smtp.gmail.com' ? env.EMAIL_PASS?.replace(/\s/g, '') : env.EMAIL_PASS;
    if (!user || !pass || user.includes('your_sender') || pass.includes('your_app_password')) return null;
    const port = Number(env.EMAIL_PORT || 465);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('EMAIL_PORT must be a valid SMTP port.');
    const factory = transportFactory || (await import('nodemailer')).default.createTransport;
    const transport = factory({
        host, port, secure: port === 465, requireTLS: port !== 465,
        auth: { user, pass }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 25000
    });

    async function deliver({ to, subject, text, html }) {
        const result = await transport.sendMail({
            from: { name: 'BeyondBuy', address: env.EMAIL_FROM?.trim() || user },
            to, subject, text, html
        });
        if (!result.accepted?.length) throw new Error('The SMTP server did not accept the recipient.');
        return result;
    }

    function message(to, url, verification) {
        const subject = verification ? 'Welcome to BeyondBuy! Verify your email' : 'BeyondBuy - Reset your password';
        const title = verification ? 'Welcome to BeyondBuy!' : 'Reset your password';
        const intro = verification ? 'Thank you for creating your account. Confirm your email address to open your personal workspace.' : 'We received a request to reset your BeyondBuy password.';
        const label = verification ? 'Verify email' : 'Reset password';
        const expiry = verification ? '1 hour' : '30 minutes';
        const safeUrl = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return deliver({ to, subject,
            text: `${title}\n\n${intro}\n\n${url}\n\nThis link expires in ${expiry}. If you didn't request this, ignore this email.\nBeyondBuy Team`,
            html: `<div style="font-family:Arial,sans-serif;background:#f3f6f5;padding:24px;color:#203433"><div style="max-width:560px;margin:auto;background:white;border:1px solid #d8e1de;border-radius:12px;padding:32px"><p style="font-weight:bold;color:#096461">BeyondBuy</p><h1 style="font-size:27px">${title}</h1><p style="line-height:1.6">${intro}</p><p style="margin:28px 0"><a href="${safeUrl}" style="background:#096461;color:white;padding:14px 22px;border-radius:7px;text-decoration:none;font-weight:bold">${label}</a></p><p>This link expires in ${expiry}. If you didn't request this, ignore this email.</p><p style="font-size:13px;color:#667875">The BeyondBuy Team</p></div></div>`
        });
    }
    return {
        mode, verify: () => transport.verify(),
        send: ({ to, url }) => message(to, url, false),
        sendVerification: ({ to, url }) => message(to, url, true),
        sendTest: to => deliver({ to, subject: 'BeyondBuy email test', text: 'Your BeyondBuy SMTP email service is working.' })
    };
}
