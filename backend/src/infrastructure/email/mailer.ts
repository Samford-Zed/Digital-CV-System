import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
const transport = nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: false,
  ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}) });
export async function sendActionEmail(to: string, subject: string, url: string) {
  await transport.sendMail({ from: env.EMAIL_FROM, to, subject, text: `Use this link to continue: ${url}\n\nIf you did not request this, you can ignore this email.`, html: `<p>Use this link to continue:</p><p><a href="${url}">${url}</a></p><p>If you did not request this, you can ignore this email.</p>` });
}
