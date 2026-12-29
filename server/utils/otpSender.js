import nodemailer from 'nodemailer';

function getEmailTransporter() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendEmailOtp({ to, name, otp }) {
  const transporter = getEmailTransporter();
  if (!transporter) {
    return { sent: false, configured: false };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await transporter.sendMail({
    from: `"ClassMitra" <${from}>`,
    to,
    subject: 'ClassMitra — Password Reset OTP',
    text: `Hello ${name || 'User'},\n\nYour ClassMitra password reset OTP is: ${otp}\nThis OTP is valid for 10 minutes. Do not share it with anyone.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #4f46e5; margin: 0 0 12px;">ClassMitra Password Reset</h2>
        <p style="color: #334155; font-size: 14px;">Hello <strong>${name || 'User'}</strong>,</p>
        <p style="color: #334155; font-size: 14px;">Use the following 6-digit OTP to reset your password:</p>
        <div style="background: #eef2ff; color: #3730a3; font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 14px; border-radius: 8px; margin: 18px 0;">
          ${otp}
        </div>
        <p style="color: #64748b; font-size: 12px;">This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
      </div>
    `,
  });

  return { sent: true, configured: true };
}

export async function sendSmsOtp({ toPhone, otp }) {
  const digits = String(toPhone || '').replace(/\D/g, '');
  const cleanPhone = digits.length > 10 ? digits.slice(-10) : digits;

  const fast2SmsKey = process.env.FAST2SMS_API_KEY?.trim();
  if (fast2SmsKey) {
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: fast2SmsKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: otp,
        numbers: cleanPhone,
      }),
    });
    const data = await res.json();
    if (!res.ok || data?.return === false) {
      throw new Error(data?.message?.[0] || data?.message || 'Failed to send SMS via Fast2SMS');
    }
    return { sent: true, configured: true };
  }

  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = process.env.TWILIO_PHONE_NUMBER?.trim();
  if (sid && token && fromNumber) {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const body = new URLSearchParams({
      To: `+91${cleanPhone}`,
      From: fromNumber,
      Body: `Your ClassMitra password reset OTP is ${otp}. Valid for 10 minutes.`,
    });

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || 'Failed to send SMS via Twilio');
    }
    return { sent: true, configured: true };
  }

  return { sent: false, configured: false };
}
