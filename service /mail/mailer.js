
import nodemailer from 'nodemailer';
import { config } from 'dotenv';
config()


const transporter = nodemailer.createTransport({
  host: 'smtp-relay.brevo.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.BREVO_SMTP_LOGIN,
    pass: process.env.BREVO_SMTP_KEY,
  },
});

export async function sendEmail(
  to,
  subject,
  text = 'Hello via Brevo and Nodemailer!'
) {
  try {
    if (!process.env.BREVO_SMTP_LOGIN ||
        !process.env.BREVO_SMTP_KEY ||
        !process.env.SENDER_EMAIL) {
      throw new Error('Missing email configuration in .env');
    }

    const info = await transporter.sendMail({
      from: `"FACBOOK" <${process.env.SENDER_EMAIL}>`,
      to,
      subject,
      text,
    });

    console.log('Email sent:', info.messageId);

    return {
      success: true,
      messageId: info.messageId,
    };

  } catch (error) {
    console.error('Email sending failed:', error.message);

    return {
      success: false,
      error: error.message,
    };
  }
}
