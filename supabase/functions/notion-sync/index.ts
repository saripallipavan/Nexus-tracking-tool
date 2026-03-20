import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  status: string;
  industry?: string;
  website?: string;
  address?: string;
  notes?: string;
  notion_id?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const notionToken = Deno.env.get('NOTION_TOKEN');
    const notionDatabaseId = Deno.env.get('NOTION_DATABASE_ID');

    if (!notionToken || !notionDatabaseId) {
      return new Response(
        JSON.stringify({
          error: 'Notion credentials not configured',
          message: 'Please set NOTION_TOKEN and NOTION_DATABASE_ID environment variables in your Supabase project settings.',
          instructions: 'Go to Supabase Dashboard > Project Settings > Edge Functions > Add secret',
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const { action } = await req.json();

    if (action === 'sync') {
      const { data: clients, error: fetchError } = await supabase
        .from('clients')
        .select('*')
        .order('updated_at', { ascending: false });

      if (fetchError) throw fetchError;

      let syncedCount = 0;

      for (const client of clients || []) {
        try {
          if (client.notion_id) {
            await updateNotionPage(notionToken, client.notion_id, client);
          } else {
            const notionPageId = await createNotionPage(
              notionToken,
              notionDatabaseId,
              client
            );

            await supabase
              .from('clients')
              .update({
                notion_id: notionPageId,
                last_synced_at: new Date().toISOString(),
              })
              .eq('id', client.id);
          }

          await supabase
            .from('clients')
            .update({ last_synced_at: new Date().toISOString() })
            .eq('id', client.id);

          syncedCount++;
        } catch (error) {
          console.error(`Error syncing client ${client.id}:`, error);
        }
      }

      const { data: notionPages } = await queryNotionDatabase(notionToken, notionDatabaseId);

      for (const page of notionPages || []) {
        const notionId = page.id;
        const existingClient = clients?.find((c) => c.notion_id === notionId);

        if (!existingClient) {
          const clientData = extractClientDataFromNotion(page);
          await supabase.from('clients').insert({
            ...clientData,
            notion_id: notionId,
            last_synced_at: new Date().toISOString(),
          });
          syncedCount++;
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          count: syncedCount,
          message: `Successfully synced ${syncedCount} clients`,
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Error in notion-sync:', error);
    return new Response(
      JSON.stringify({
        error: error.message,
        details: 'Check edge function logs for more information',
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});

async function createNotionPage(
  token: string,
  databaseId: string,
  client: Client
): Promise<string> {
  const response = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28',
    },
    body: JSON.stringify({
      parent: { database_id: databaseId },
      properties: {
        Name: {
          title: [{ text: { content: client.name } }],
        },
        Email: {
          email: client.email || null,
        },
        Phone: {
          phone_number: client.phone || null,
        },
        Company: {
          rich_text: client.company ? [{ text: { content: client.company } }] : [],
        },
        Status: {
          select: { name: client.status },
        },
        Industry: {
          rich_text: client.industry ? [{ text: { content: client.industry } }] : [],
        },
        Website: {
          url: client.website || null,
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create Notion page: ${error}`);
  }

  const data = await response.json();
  return data.id;
}

async function updateNotionPage(
  token: string,
  pageId: string,
  client: Client
): Promise<void> {
  const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28',
    },
    body: JSON.stringify({
      properties: {
        Name: {
          title: [{ text: { content: client.name } }],
        },
        Email: {
          email: client.email || null,
        },
        Phone: {
          phone_number: client.phone || null,
        },
        Company: {
          rich_text: client.company ? [{ text: { content: client.company } }] : [],
        },
        Status: {
          select: { name: client.status },
        },
        Industry: {
          rich_text: client.industry ? [{ text: { content: client.industry } }] : [],
        },
        Website: {
          url: client.website || null,
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to update Notion page: ${error}`);
  }
}

async function queryNotionDatabase(token: string, databaseId: string): Promise<any> {
  const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28',
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to query Notion database: ${error}`);
  }

  const data = await response.json();
  return { data: data.results };
}

function extractClientDataFromNotion(page: any): Partial<Client> {
  const props = page.properties;

  return {
    name: props.Name?.title?.[0]?.text?.content || 'Unnamed Client',
    email: props.Email?.email || undefined,
    phone: props.Phone?.phone_number || undefined,
    company: props.Company?.rich_text?.[0]?.text?.content || undefined,
    status: props.Status?.select?.name || 'prospect',
    industry: props.Industry?.rich_text?.[0]?.text?.content || undefined,
    website: props.Website?.url || undefined,
  };
}
