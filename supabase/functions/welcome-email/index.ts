// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import nodemailer from "npm:nodemailer@6.9.7";

const SMTP_HOSTNAME = Deno.env.get('SMTP_HOST') || 'smtp.hostinger.com';
const SMTP_PORT = parseInt(Deno.env.get('SMTP_PORT') || '465');
const SMTP_USER = Deno.env.get('SMTP_USER');
const SMTP_PASS = Deno.env.get('SMTP_PASS');

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface WelcomeEmailRequest {
    email: string;
    name: string;
    role: string;
    loginUrl?: string; // Optional URL to login page
}

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        const { email, name, role, loginUrl = 'https://app.nexus.com/login' }: WelcomeEmailRequest = await req.json();

        if (!email || !name) {
            return new Response(
                JSON.stringify({ error: 'Missing required fields: email, name' }),
                {
                    status: 400,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                }
            );
        }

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

        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f4f4f4; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%); color: white; padding: 40px 20px; text-align: center; }
    .header h1 { margin: 0; font-size: 32px; font-weight: bold; }
    .header p { margin: 10px 0 0; opacity: 0.9; font-size: 18px; }
    .content { padding: 40px; }
    .welcome-text { font-size: 16px; color: #4B5563; margin-bottom: 30px; }
    .role-badge { display: inline-block; background-color: #DBEAFE; color: #1E40AF; padding: 6px 12px; border-radius: 9999px; font-weight: 600; font-size: 14px; margin-top: 5px; }
    .button { display: block; width: 200px; margin: 30px auto; padding: 14px 0; background-color: #2563EB; color: white; text-align: center; text-decoration: none; border-radius: 6px; font-weight: bold; transition: background-color 0.2s; }
    .button:hover { background-color: #1D4ED8; }
    .features { margin-top: 40px; border-top: 1px solid #E5E7EB; padding-top: 30px; }
    .feature-item { margin-bottom: 15px; display: flex; align-items: start; }
    .feature-icon { color: #2563EB; margin-right: 10px; font-weight: bold; }
    .footer { background-color: #F9FAFB; padding: 20px; text-align: center; color: #9CA3AF; font-size: 12px; border-top: 1px solid #E5E7EB; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to Nexus</h1>
      <p>Tracking & Management Tool</p>
    </div>
    <div class="content">
      <p>Hello <strong>${name}</strong>,</p>
      
      <div class="welcome-text">
        <p>We are thrilled to welcome you to the team! Your account has been successfully created and is ready to use.</p>
        <p>You have been assigned the role of: <span class="role-badge">${role}</span></p>
      </div>

      <a href="${loginUrl}" class="button">Log In to Dashboard</a>

      <div class="features">
        <p><strong>Get started with:</strong></p>
        <div class="feature-item">
          <span class="feature-icon">✓</span>
          <span>Marking your daily attendance</span>
        </div>
        <div class="feature-item">
          <span class="feature-icon">✓</span>
          <span>Managing your tasks and projects</span>
        </div>
        <div class="feature-item">
          <span class="feature-icon">✓</span>
          <span>Collaboration with your team</span>
        </div>
      </div>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} Nexus Global Publications. All rights reserved.</p>
      <p>This is an automated message. Please do not reply directly.</p>
    </div>
  </div>
</body>
</html>
    `;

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
            from: '"Nexus HR" <noreply@nexus.app>',
            to: email,
            subject: `Welcome to Nexus, ${name}!`,
            html: emailHtml,
        });

        console.log('Welcome email sent: %s', info.messageId);

        return new Response(
            JSON.stringify({ success: true, emailId: info.messageId }),
            {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
        );
    } catch (error) {
        console.error('Error sending welcome email:', error);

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
