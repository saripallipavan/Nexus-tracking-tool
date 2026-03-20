// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import nodemailer from "npm:nodemailer@6.9.7";

const SMTP_HOSTNAME = Deno.env.get('SMTP_HOST') || 'smtp.hostinger.com';
const SMTP_PORT = parseInt(Deno.env.get('SMTP_PORT') || '465');
const SMTP_USER = Deno.env.get('SMTP_USER');
const SMTP_PASS = Deno.env.get('SMTP_PASS');
const ADMIN_EMAIL = Deno.env.get('ADMIN_EMAIL') || SMTP_USER; // Default to the sender if not specified

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface SignupAlertRequest {
    email: string;
    name: string;
    role: string;
}

serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        const { email, name, role }: SignupAlertRequest = await req.json();

        if (!email || !name || !role) {
            return new Response(
                JSON.stringify({ error: 'Missing required fields: email, name, role' }),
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
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 20px auto; border: 1px solid #ddd; border-radius: 8px; padding: 20px; }
    .header { background-color: #f8fafc; padding: 15px; border-bottom: 1px solid #e2e8f0; margin-bottom: 20px; }
    .title { font-size: 20px; font-weight: bold; color: #0f172a; margin: 0; }
    .field { margin-bottom: 10px; }
    .label { font-weight: bold; color: #64748b; font-size: 14px; }
    .value { font-size: 16px; color: #0f172a; }
    .footer { margin-top: 30px; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 class="title">New User Registration</h2>
    </div>
    
    <p>A new user has signed up for Nexus Tracking Tool.</p>
    
    <div class="field">
      <div class="label">Full Name</div>
      <div class="value">${name}</div>
    </div>
    
    <div class="field">
      <div class="label">Email Address</div>
      <div class="value">${email}</div>
    </div>
    
    <div class="field">
      <div class="label">Selected Role</div>
      <div class="value">${role}</div>
    </div>
    
    <div class="field">
      <div class="label">Signup Time</div>
      <div class="value">${new Date().toLocaleString()}</div>
    </div>

    <div class="footer">
      This is an automated notification from your Nexus Tracking Tool instance.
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
            from: '"Nexus Bot" <noreply@nexus.app>',
            to: ADMIN_EMAIL,
            subject: `[New Signup] ${name} as ${role}`,
            html: emailHtml,
        });

        console.log('Admin alert email sent: %s', info.messageId);

        return new Response(
            JSON.stringify({ success: true, emailId: info.messageId }),
            {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
        );
    } catch (error) {
        console.error('Error sending admin alert:', error);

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
