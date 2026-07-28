// Supabase Edge Function: coach-chat
// Deploy with: supabase functions deploy coach-chat
// Requires the GROQ_API_KEY secret: supabase secrets set GROQ_API_KEY=gsk_...
// (SUPABASE_URL / SUPABASE_ANON_KEY are auto-provided in the Edge Function
// runtime -- never set those manually.)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildContextBlock, ProfileAnswersRow } from './context.ts';
import { startOfDayInTimezone } from './rateLimit.ts';
import {
  COACH_SYSTEM_PROMPT,
  DAILY_MESSAGE_CAP,
  ERROR_FALLBACK_MESSAGE,
  GROQ_CHAT_COMPLETIONS_URL,
  GROQ_MODEL,
  HISTORY_MESSAGE_LIMIT,
  RATE_LIMIT_FALLBACK_MESSAGE,
} from './constants.ts';

declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: { get(key: string): string | undefined };
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });

  try {
    const body = await req.json().catch(() => null);
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) return json({ error: 'message is required' }, 400);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Missing Authorization header' }, 401);

    // Client scoped to the caller's own JWT -- every query below runs under
    // that user's RLS policies, so this function can never read or write
    // another user's rows even if a bug in the code below tried to.
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return json({ error: 'Unauthorized' }, 401);
    const userId = userData.user.id;

    const { data: userRow } = await supabase.from('users').select('timezone').eq('id', userId).single();
    const timezone = userRow?.timezone ?? 'UTC';

    // a. Rate limit check (spec 2a). Counts only user-authored turns -- the
    // cap is about how many times *they* can message Kael today, not the
    // stored replies.
    const startOfDay = startOfDayInTimezone(timezone);
    const { count: todaysMessageCount } = await supabase
      .from('coach_messages')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('role', 'user')
      .gte('created_at', startOfDay.toISOString());

    if ((todaysMessageCount ?? 0) >= DAILY_MESSAGE_CAP) {
      return json({ reply: RATE_LIMIT_FALLBACK_MESSAGE, rateLimited: true });
    }

    // b. Live context (spec 2b).
    const [{ data: profileAnswers }, { data: progress }, { data: activeDay }] = await Promise.all([
      supabase.from('profile_answers').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('progress').select('current_streak, difficulty_mode').eq('user_id', userId).maybeSingle(),
      supabase
        .from('program_days')
        .select('day_number')
        .eq('user_id', userId)
        .eq('day_status', 'active')
        .maybeSingle(),
    ]);

    const contextBlock = buildContextBlock({
      dayNumber: activeDay?.day_number ?? null,
      currentStreak: progress?.current_streak ?? 0,
      difficultyMode: progress?.difficulty_mode ?? 'easy',
      goalText: profileAnswers?.goal_text ?? null,
      profileAnswers: (profileAnswers as ProfileAnswersRow | null) ?? null,
    });

    // c. Recent history (spec 2c), oldest-first for the chat completion payload.
    const { data: historyRows } = await supabase
      .from('coach_messages')
      .select('role, content')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(HISTORY_MESSAGE_LIMIT);
    const history = (historyRows ?? []).slice().reverse();

    // d. Call Groq.
    const groqApiKey = Deno.env.get('GROQ_API_KEY');
    if (!groqApiKey) {
      console.error('[coach-chat] GROQ_API_KEY secret is not set.');
      return json({ reply: ERROR_FALLBACK_MESSAGE, error: true });
    }

    let reply: string;
    try {
      const groqResponse = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${groqApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: 'system', content: COACH_SYSTEM_PROMPT },
            { role: 'system', content: contextBlock },
            ...history,
            { role: 'user', content: message },
          ],
          temperature: 0.7,
          max_tokens: 600,
        }),
      });

      if (!groqResponse.ok) {
        throw new Error(`Groq API returned ${groqResponse.status}: ${await groqResponse.text()}`);
      }

      const groqData = await groqResponse.json();
      reply = groqData?.choices?.[0]?.message?.content?.trim();
      if (!reply) throw new Error('Groq API returned an empty reply.');
    } catch (groqError) {
      // f. Graceful in-character fallback; real error logged server-side only.
      console.error('[coach-chat] Groq API call failed:', groqError);
      return json({ reply: ERROR_FALLBACK_MESSAGE, error: true });
    }

    // e. Persist both turns, then return the reply.
    const { error: insertError } = await supabase.from('coach_messages').insert([
      { user_id: userId, role: 'user', content: message },
      { user_id: userId, role: 'assistant', content: reply },
    ]);
    if (insertError) console.error('[coach-chat] Failed to persist conversation turn:', insertError);

    return json({ reply });
  } catch (err) {
    console.error('[coach-chat] Unhandled error:', err);
    return json({ reply: ERROR_FALLBACK_MESSAGE, error: true });
  }
});
