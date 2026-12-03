import nodemailer from "nodemailer";
import { env } from "../env.js";

interface Mail {
  to: string;
  subject: string;
  html: string;
}

export async function sendMail(mail: Mail): Promise<void> {
  if (!env.SMTP_HOST) {
    console.info(
      `[dev-mail] to=${mail.to} subject=${mail.subject}\n${mail.html}`,
    );
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_PORT === 465,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
  });

  await transporter.sendMail({
    from: env.MAIL_FROM,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
  });
}