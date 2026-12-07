// server/src/notifications/mailer.js
// Sends email through any SMTP service when SMTP_HOST is set. Without it,
// emails are printed to the server console instead, so development and
// demos work with no setup.
function createMailer(env = process.env) {
  if (!env.SMTP_HOST) {
    return {
      mode: 'console',
      async send({ to, subject, text }) {
        console.log(`[email:console] To: ${to}\nSubject: ${subject}\n${text}\n`);
      },
    };
  }

  // Loaded only when needed, so console mode never touches it.
  const nodemailer = require('nodemailer');
  const port = Number(env.SMTP_PORT) || 587;
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465, // port 465 uses SSL from the start; 587 upgrades after connecting
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });

  return {
    mode: 'smtp',
    async send({ to, subject, text }) {
      await transport.sendMail({ from: env.EMAIL_FROM || env.SMTP_USER, to, subject, text });
    },
  };
}

module.exports = { createMailer };