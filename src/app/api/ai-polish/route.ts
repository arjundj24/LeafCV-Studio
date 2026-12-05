import { NextRequest, NextResponse } from 'next/server';
import { smartPolishBullet } from '@/lib/atsAuditor';

// Ordered list of top Groq text-generation models (resilient across Groq model deprecations!)
const GROQ_CANDIDATE_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'llama-3.3-70b-versatile',
];

function cleanLlmBulletOutput(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .pop()!
    .replace(/^[-•*]\s*/, '')
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

export async function GET() {
  return NextResponse.json({
    serverGroqConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
    serverGeminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { bullet, techStack = '', apiKey = '', provider = 'groq' } = body;

    if (!bullet || typeof bullet !== 'string') {
      return NextResponse.json({ error: 'Bullet text is required.' }, { status: 400 });
    }

    const trimmedUserKey = apiKey.trim();
    const groqKey = ((provider === 'groq' ? trimmedUserKey : '') || process.env.GROQ_API_KEY || '')
      .replace(/^["']+|["']+$/g, '')
      .trim();
    const geminiKey = ((provider === 'gemini' ? trimmedUserKey : '') || process.env.GEMINI_API_KEY || '')
      .replace(/^["']+|["']+$/g, '')
      .trim();

    // 1. If Groq key is available (selected by user OR configured on server), run live Groq LLM engineering rewrite
    if (groqKey && (provider === 'groq' || !geminiKey)) {
      for (const modelId of GROQ_CANDIDATE_MODELS) {
        try {
          const isReasoningModel = /gpt-oss|qwen/i.test(modelId);
          const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${groqKey}`,
              'Content-Type': 'application/json',
              'User-Agent': 'LeafCV-Studio/1.0',
              Accept: 'application/json',
            },
            cache: 'no-store',
            body: JSON.stringify({
              model: modelId,
              temperature: 0.3,
              // Reasoning models (gpt-oss / qwen3) spend internal reasoning tokens before final text!
              max_tokens: isReasoningModel ? 650 : 180,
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
            const rawText = data?.choices?.[0]?.message?.content?.trim();
            if (rawText) {
              const cleaned = cleanLlmBulletOutput(rawText);
              if (cleaned.length >= 15) {
                return NextResponse.json({ polished: cleaned, mode: 'groq-llm', model: modelId });
              }
            }
          } else if (res.status === 401 || res.status === 403) {
            // Invalid API key — no need to try other models
            break;
          }
        } catch {
          // Try next Groq candidate model
        }
      }
    }

    // 2. If Gemini key is available (selected by user OR configured on server via GEMINI_API_KEY)
    if (geminiKey) {
      for (const gemModel of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${gemModel}:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              cache: 'no-store',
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
              return NextResponse.json({
                polished: cleanLlmBulletOutput(text),
                mode: 'gemini-llm',
                model: gemModel,
              });
            }
          } else if (res.status === 400 || res.status === 403) {
            // 400 on invalid key, 404 on retired model — only break on invalid key
            const errTxt = await res.text().catch(() => '');
            if (/api_key_invalid|API key not valid/i.test(errTxt)) break;
          }
        } catch {
          // Try next Gemini model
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
