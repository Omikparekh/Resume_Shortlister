const nodemailer = require('nodemailer');

/**
 * Email Service — sends transactional emails via Gmail SMTP (or any SMTP provider).
 * Set EMAIL_USER and EMAIL_PASS in server/.env to enable real sending.
 * Falls back to Ethereal (test account) if credentials are missing.
 */

let transporter = null;

const getTransporter = async () => {
  if (transporter) return transporter;

  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (user && pass) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
    console.log('[emailService] Using Gmail SMTP');
  } else {
    // Ethereal test account — emails are captured at https://ethereal.email (not delivered)
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    console.warn('[emailService] EMAIL_USER/EMAIL_PASS not set. Using Ethereal test account — emails will NOT be delivered.');
  }

  return transporter;
};

// ── HTML Email Template ─────────────────────────────────────────────────────
const buildInterviewInviteHtml = ({ candidateName, jobTitle, companyName, date, time, platform, notes }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Interview Invitation</title>
</head>
<body style="margin:0;padding:0;background-color:#0B132B;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0B132B;min-height:100vh;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#111827;border-radius:16px;border:1px solid #1e2d4a;overflow:hidden;max-width:600px;width:100%;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0d9488,#4f46e5);padding:32px 40px;text-align:center;">
              <h1 style="color:#ffffff;font-size:24px;font-weight:700;margin:0;letter-spacing:-0.5px;">Interview Invitation</h1>
              <p style="color:rgba(255,255,255,0.75);font-size:14px;margin:8px 0 0;">${companyName}</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="color:#94a3b8;font-size:14px;margin:0 0 8px;">Dear <strong style="color:#f1f5f9;">${candidateName}</strong>,</p>
              <p style="color:#94a3b8;font-size:14px;line-height:1.7;margin:0 0 24px;">
                Congratulations! We are pleased to invite you for an interview for the position of
                <strong style="color:#f1f5f9;">${jobTitle}</strong> at <strong style="color:#f1f5f9;">${companyName}</strong>.
              </p>

              <!-- Interview Details Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#0B132B;border-radius:12px;border:1px solid #1e2d4a;overflow:hidden;margin-bottom:24px;">
                <tr><td style="padding:20px 24px;border-bottom:1px solid #1e2d4a;">
                  <p style="color:#64748b;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin:0 0 4px;">Interview Details</p>
                </td></tr>
                <tr><td style="padding:20px 24px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding:8px 0;border-bottom:1px solid #1e2d4a;">
                        <span style="color:#64748b;font-size:13px;">📅 Date</span>
                        <strong style="color:#f1f5f9;font-size:13px;float:right;">${date}</strong>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:8px 0;border-bottom:1px solid #1e2d4a;">
                        <span style="color:#64748b;font-size:13px;">🕐 Time</span>
                        <strong style="color:#f1f5f9;font-size:13px;float:right;">${time}</strong>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:8px 0;">
                        <span style="color:#64748b;font-size:13px;">📹 Platform</span>
                        <strong style="color:#14b8a6;font-size:13px;float:right;">${platform}</strong>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>

              ${notes ? `
              <!-- Notes -->
              <div style="background:#0f1f3d;border-left:3px solid #0d9488;border-radius:4px;padding:16px;margin-bottom:24px;">
                <p style="color:#64748b;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin:0 0 8px;">Interviewer Notes</p>
                <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:0;">${notes}</p>
              </div>` : ''}

              <p style="color:#94a3b8;font-size:13px;line-height:1.7;margin:0 0 32px;">
                Please ensure you are available at the scheduled time. If you have any questions or need to reschedule, 
                please reply to this email as soon as possible.
              </p>

              <p style="color:#94a3b8;font-size:13px;">Best regards,<br><strong style="color:#f1f5f9;">${companyName} HR Team</strong></p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#0B132B;border-top:1px solid #1e2d4a;padding:20px 40px;text-align:center;">
              <p style="color:#475569;font-size:12px;margin:0;">This email was sent by ResumeShortlister on behalf of ${companyName}.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

// ── Send Interview Invite ───────────────────────────────────────────────────
const sendInterviewInvite = async ({ candidateEmail, candidateName, jobTitle, companyName, date, time, platform, notes }) => {
  try {
    const t = await getTransporter();
    const html = buildInterviewInviteHtml({ candidateName, jobTitle, companyName, date, time, platform, notes });

    const info = await t.sendMail({
      from: `"${companyName} HR" <${process.env.EMAIL_USER || 'noreply@resumeshortlister.com'}>`,
      to: candidateEmail,
      subject: `Interview Invitation — ${jobTitle} at ${companyName}`,
      html,
      text: `Dear ${candidateName},\n\nYou have been invited for an interview for ${jobTitle} at ${companyName}.\n\nDate: ${date}\nTime: ${time}\nPlatform: ${platform}\n${notes ? `\nNotes: ${notes}` : ''}\n\nBest regards,\n${companyName} HR Team`,
    });

    // In test mode, log the preview URL
    if (!process.env.EMAIL_USER) {
      console.log('[emailService] Preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('[emailService:sendInterviewInvite] Failed to send email:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = { sendInterviewInvite };
