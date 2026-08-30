const nodemailer = require('nodemailer');
const { smtp } = require('../config');

function hasSmtpConfig() {
  return Boolean(smtp.host && smtp.user && smtp.pass);
}

function createTransport() {
  if (!hasSmtpConfig()) return null;

  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass
    }
  });
}

async function sendReminderEmail(message) {
  const transport = createTransport();

  if (!transport) {
    console.log('[email:preview]', message);
    return { preview: true };
  }

  return transport.sendMail({
    from: smtp.from,
    to: message.to,
    subject: message.subject,
    text: message.text
  });
}

async function sendPasswordResetEmail(user, token) {
  const transport = createTransport();
  const resetUrl = `${require('../config').clientUrl}/reset-password?token=${token}`;
  
  const message = {
    to: user.email,
    subject: 'Reset Your RenewalMate Password',
    text: [
      `Hi ${user.name},`,
      '',
      'You requested a password reset for your RenewalMate account.',
      `Click the link below to set a new password:`,
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
      '',
      'RenewalMate'
    ].join('\n')
  };

  if (!transport) {
    console.log('[email:preview]', message);
    return { preview: true };
  }

  return transport.sendMail({
    from: smtp.from,
    to: message.to,
    subject: message.subject,
    text: message.text
  });
}

module.exports = { sendReminderEmail, sendPasswordResetEmail };
