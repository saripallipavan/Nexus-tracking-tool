// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import nodemailer from "npm:nodemailer@6.9.7";

const SMTP_HOSTNAME = Deno.env.get('SMTP_HOST') || 'smtp.hostinger.com';
const SMTP_PORT = parseInt(Deno.env.get('SMTP_PORT') || '465');
const SMTP_USER = Deno.env.get('SMTP_USER');
const SMTP_PASS = Deno.env.get('SMTP_PASS');

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { taskId } = await req.json();

    if (!taskId) {
      return new Response(
        JSON.stringify({ error: 'Missing taskId' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: task, error: taskError } = await supabase
      .from('tasks')
      .select(`
        *,
        assignee:assigned_to(name, email),
        assigner:assigned_by(name)
      `)
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      throw new Error('Task not found');
    }

    if (!task.assignee?.email) {
      return new Response(
        JSON.stringify({ error: 'Assignee email not found' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
    .content { background: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
    .task-details { background: white; padding: 15px; margin: 15px 0; border-left: 4px solid #4CAF50; }
    .task-details h3 { margin-top: 0; color: #4CAF50; }
    .button { display: inline-block; padding: 12px 24px; background: #4CAF50; color: white; text-decoration: none; border-radius: 4px; margin: 15px 0; }
    .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>New Task Assigned</h1>
    </div>
    <div class="content">
      <p>Hello ${task.assignee.name},</p>
      <p>You have been assigned a new task by ${task.assigner?.name || 'your manager'}.</p>

      <div class="task-details">
        <h3>${task.title}</h3>
        <p><strong>Type:</strong> ${task.type.replace('_', ' ')}</p>
        <p><strong>Priority:</strong> ${task.priority}</p>
        <p><strong>Status:</strong> ${task.status.replace('_', ' ')}</p>
        ${task.deadline ? `<p><strong>Deadline:</strong> ${new Date(task.deadline).toLocaleDateString()}</p>` : ''}
        ${task.description ? `<p><strong>Description:</strong> ${task.description}</p>` : ''}
      </div>

      <a href="${SUPABASE_URL.replace('https://', 'https://app.')}/tasks" class="button">View Task</a>

      <p>Please log in to the Nexus platform to view full details and start working on this task.</p>
    </div>
    <div class="footer">
      <p>This is an automated email from Nexus. Please do not reply.</p>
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
      from: '"Nexus Task Manager" <noreply@nexus.app>',
      to: task.assignee.email,
      subject: `New Task Assigned: ${task.title}`,
      html: emailHtml,
    });

    console.log('Task email sent: %s', info.messageId);

    return new Response(
      JSON.stringify({ success: true, emailId: info.messageId }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error sending task assignment email:', error);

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
