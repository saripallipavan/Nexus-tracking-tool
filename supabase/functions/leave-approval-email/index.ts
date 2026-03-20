// @ts-nocheck
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import nodemailer from "npm:nodemailer@6.9.7";

const SMTP_HOSTNAME = Deno.env.get('SMTP_HOST') || 'smtp.hostinger.com';
const SMTP_PORT = parseInt(Deno.env.get('SMTP_PORT') || '465');
const SMTP_USER = Deno.env.get('SMTP_USER');
const SMTP_PASS = Deno.env.get('SMTP_PASS');

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface LeaveEmailRequest {
  employeeEmail: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  status: 'approved' | 'rejected';
  approverName: string;
  reason?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const {
      employeeEmail,
      employeeName,
      leaveType,
      startDate,
      endDate,
      days,
      status,
      approverName,
      reason
    }: LeaveEmailRequest = await req.json();

    if (!employeeEmail || !employeeName || !leaveType || !status) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const statusColor = status === 'approved' ? '#10B981' : '#EF4444';
    const statusText = status === 'approved' ? 'Approved' : 'Rejected';
    const statusIcon = status === 'approved' ? '✓' : '✗';

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: ${statusColor}; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .header h1 { margin: 0; font-size: 28px; }
    .status-icon { font-size: 48px; margin-bottom: 10px; }
    .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-top: none; }
    .leave-details { background: white; padding: 20px; margin: 20px 0; border-left: 4px solid ${statusColor}; border-radius: 4px; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
    .detail-label { font-weight: bold; color: #555; }
    .detail-value { color: #333; }
    .message { background: ${status === 'approved' ? '#D1FAE5' : '#FEE2E2'}; padding: 15px; border-radius: 4px; margin: 20px 0; }
    .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="status-icon">${statusIcon}</div>
      <h1>Leave Request ${statusText}</h1>
    </div>
    <div class="content">
      <p>Hello ${employeeName},</p>
      <p>Your leave request has been <strong>${status}</strong> by ${approverName}.</p>

      <div class="leave-details">
        <h3 style="margin-top: 0; color: ${statusColor};">Leave Details</h3>
        <div class="detail-row">
          <span class="detail-label">Leave Type:</span>
          <span class="detail-value">${leaveType.charAt(0).toUpperCase() + leaveType.slice(1)} Leave</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Start Date:</span>
          <span class="detail-value">${new Date(startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">End Date:</span>
          <span class="detail-value">${new Date(endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="detail-row" style="border-bottom: none;">
          <span class="detail-label">Total Days:</span>
          <span class="detail-value">${days} day${days > 1 ? 's' : ''}</span>
        </div>
      </div>

      ${reason ? `
      <div class="message">
        <strong>Reason:</strong><br>
        ${reason}
      </div>
      ` : ''}

      ${status === 'approved' ? `
      <div class="message">
        <p style="margin: 0;"><strong>Your leave has been approved!</strong></p>
        <p style="margin: 5px 0 0 0;">Please ensure you update your calendar and inform your team members.</p>
      </div>
      ` : `
      <div class="message">
        <p style="margin: 0;"><strong>Your leave request could not be approved at this time.</strong></p>
        <p style="margin: 5px 0 0 0;">Please contact ${approverName} for more information.</p>
      </div>
      `}

      <p>If you have any questions, please contact your manager or HR department.</p>
    </div>
    <div class="footer">
      <p>This is an automated email from Nexus Leave Management System.</p>
      <p>Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
    `;

    if (!SMTP_USER || !SMTP_PASS) {
      console.error('SMTP credentials are not set');
      return new Response(
        JSON.stringify({ error: 'Email service not configured (SMTP credentials missing)' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const transporter = nodemailer.createTransport({
      host: SMTP_HOSTNAME,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: '"Nexus Leave System" <noreply@nexus.app>',
      to: employeeEmail,
      subject: `Leave Request ${statusText}: ${leaveType.charAt(0).toUpperCase() + leaveType.slice(1)} Leave`,
      html: emailHtml,
    });

    console.log('Leave email sent: %s', info.messageId);

    return new Response(
      JSON.stringify({ success: true, emailId: info.messageId }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error sending leave approval email:', error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Failed to send email',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
