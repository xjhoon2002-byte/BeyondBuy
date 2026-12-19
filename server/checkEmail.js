import 'dotenv/config';
import { createMailer } from './mailer.js';
const mailer = await createMailer();
if (mailer?.mode !== 'smtp') {
    console.error('Configure EMAIL_USER and EMAIL_PASS in server/.env first.');
    process.exit(1);
}
try {
    await mailer.verify();
    console.log('SMTP connection and authentication succeeded.');
    if (process.argv[2]) {
        await mailer.sendTest(process.argv[2]);
        console.log('SMTP accepted your test message. Check the recipient’s inbox and spam folder.');
    }
} catch (error) {
    console.error('SMTP failed:', error.code || error.name, error.message);
    process.exitCode = 1;
}
