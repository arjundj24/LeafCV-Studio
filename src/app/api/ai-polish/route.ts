import { NextRequest, NextResponse } from 'next/server';
import { smartPolishBullet } from '@/lib/atsAuditor';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { bullet, techStack = '', apiKey = '', provider = 'groq' } = body;

    if (!bullet || typeof bullet !== 'string') {
      return NextResponse.json({ error: 'Bullet text is required.' }, { status: 400 });
    }

    const trimmedUserKey = apiKey.trim();
    const groqKey =
      (provider === 'groq' ? trimmedUserKey : '') || process.env.GROQ_API_KEY || '';
    const geminiKey =
      (provider === 'gemini' ? trimmedUserKey : '') || process.env.GEMINI_API_KEY || '';

    // 1. If Groq key is available (selected by user OR configured on server), run live Llama-3.3-70B engineering rewrite
    if (groqKey && (provider === 'groq' || !geminiKey)) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.3,
          max_tokens: 180,
          messages: [
            {
              role: 'system',
              content:
                'You are a Senior Software Engineering Resume Editor. Rewrite the user resume bullet into ONE crisp, ATS-friendly, high-impact engineering bullet point using the XYZ formula (Action Verb + Technical Implementation + Concrete Impact). Do NOT invent fake numbers; keep facts truthful. Return ONLY the rewritten single sentence without quotes or bullet symbols.',
            },
            {
              role: 'user',
              content: `Tech Stack: ${techStack}\nDraft Bullet: ${bullet}`,
            },
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) {
          return NextResponse.json({ polished: text.replace(/^[-•*]\s*/, ''), mode: 'groq-llm' });
        }
      }
    }

    // 2. If Gemini key is available (selected by user OR configured on server via GEMINI_API_KEY)
    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Rewrite this resume bullet into ONE crisp, ATS-friendly software engineering bullet point starting with a strong past-tense action verb. Do not invent fake metrics. Return ONLY the sentence.\nTech stack: ${techStack}\nDraft: ${bullet}`,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return NextResponse.json({ polished: text.replace(/^[-•*]\s*/, ''), mode: 'gemini-llm' });
        }
      }
    }

    // Always-available smart offline engineering polisher
    const offlinePolished = smartPolishBullet(bullet, techStack);
    return NextResponse.json({ polished: offlinePolished, mode: 'offline-engine' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to polish bullet.' },
      { status: 500 }
    );
  }
}
