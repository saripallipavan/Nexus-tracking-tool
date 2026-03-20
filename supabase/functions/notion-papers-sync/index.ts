import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface Paper {
  id: string;
  title: string;
  type: string;
  subject_area?: string;
  description?: string;
  status_id?: string;
  notion_id?: string;
  paper_authors?: Array<{
    author: {
      id: string;
      name: string;
      email: string;
      affiliation: string;
      notion_id?: string;
    };
    is_corresponding: boolean;
  }>;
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
    const notionPapersDatabaseId = Deno.env.get('NOTION_PAPERS_DATABASE_ID');
    const notionAuthorsDatabaseId = Deno.env.get('NOTION_AUTHORS_DATABASE_ID');

    if (!notionToken || !notionPapersDatabaseId) {
      return new Response(
        JSON.stringify({
          error: 'Notion credentials not configured',
          message: 'Please set NOTION_TOKEN and NOTION_PAPERS_DATABASE_ID environment variables.',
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
      const { data: papers, error: fetchError } = await supabase
        .from('papers')
        .select(`
          *,
          paper_authors(
            is_corresponding,
            author:authors(*)
          )
        `)
        .order('updated_at', { ascending: false });

      if (fetchError) throw fetchError;

      let syncedCount = 0;

      for (const paper of papers || []) {
        try {
          if (notionAuthorsDatabaseId) {
            for (const pa of paper.paper_authors || []) {
              if (!pa.author.notion_id) {
                const authorNotionId = await createNotionAuthor(
                  notionToken,
                  notionAuthorsDatabaseId,
                  pa.author
                );

                await supabase
                  .from('authors')
                  .update({ notion_id: authorNotionId })
                  .eq('id', pa.author.id);

                pa.author.notion_id = authorNotionId;
              }
            }
          }

          const authorsText = (paper.paper_authors || [])
            .map((pa) => `${pa.author.name}${pa.is_corresponding ? ' (Corresponding)' : ''}`)
            .join(', ');

          if (paper.notion_id) {
            await updateNotionPaper(
              notionToken,
              paper.notion_id,
              paper,
              authorsText
            );
          } else {
            const notionPageId = await createNotionPaper(
              notionToken,
              notionPapersDatabaseId,
              paper,
              authorsText
            );

            await supabase
              .from('papers')
              .update({
                notion_id: notionPageId,
              })
              .eq('id', paper.id);
          }

          syncedCount++;
        } catch (error) {
          console.error(`Error syncing paper ${paper.id}:`, error);
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          count: syncedCount,
          message: `Successfully synced ${syncedCount} papers with authors`,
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
    console.error('Error in notion-papers-sync:', error);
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

async function createNotionAuthor(
  token: string,
  databaseId: string,
  author: any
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
          title: [{ text: { content: author.name } }],
        },
        Email: {
          email: author.email,
        },
        Affiliation: {
          rich_text: [{ text: { content: author.affiliation } }],
        },
        Country: {
          rich_text: author.country ? [{ text: { content: author.country } }] : [],
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create Notion author: ${error}`);
  }

  const data = await response.json();
  return data.id;
}

async function createNotionPaper(
  token: string,
  databaseId: string,
  paper: Paper,
  authorsText: string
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
        Title: {
          title: [{ text: { content: paper.title } }],
        },
        Type: {
          select: { name: paper.type === 'long_paper' ? 'Long Paper' : 'Short Paper' },
        },
        'Subject Area': {
          rich_text: paper.subject_area ? [{ text: { content: paper.subject_area } }] : [],
        },
        Authors: {
          rich_text: authorsText ? [{ text: { content: authorsText } }] : [],
        },
        Description: {
          rich_text: paper.description ? [{ text: { content: paper.description } }] : [],
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create Notion paper: ${error}`);
  }

  const data = await response.json();
  return data.id;
}

async function updateNotionPaper(
  token: string,
  pageId: string,
  paper: Paper,
  authorsText: string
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
        Title: {
          title: [{ text: { content: paper.title } }],
        },
        Type: {
          select: { name: paper.type === 'long_paper' ? 'Long Paper' : 'Short Paper' },
        },
        'Subject Area': {
          rich_text: paper.subject_area ? [{ text: { content: paper.subject_area } }] : [],
        },
        Authors: {
          rich_text: authorsText ? [{ text: { content: authorsText } }] : [],
        },
        Description: {
          rich_text: paper.description ? [{ text: { content: paper.description } }] : [],
        },
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to update Notion paper: ${error}`);
  }
}
