// api/generate/[action].js  →  /api/generate/social  /api/generate/youtube  /api/generate/redo
const axios = require('axios');
const { verifyToken, cors } = require('../../lib/auth');

// ── Groq API caller ──
async function groq(prompt, maxTokens = 2048) {
  const res = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'You are an expert social media strategist and YouTube content creator. Always respond with valid JSON only. No markdown, no explanation — pure JSON.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.8,
      max_tokens: maxTokens,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  const text = res.data.choices[0].message.content.replace(/```json|```/g, '').trim();
  return JSON.parse(text);
}

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const user = verifyToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const action = req.query.action;

  try {
    // ── /api/generate/social ──
    if (action === 'social') {
      const { topic, description, tone, length, platforms, audience } = req.body;
      if (!topic || !platforms?.length)
        return res.status(400).json({ error: 'topic and platforms required' });

      const data = await groq(`
You are a top social media strategist. Generate posts for:
Topic: ${topic}
${description ? 'Details: ' + description : ''}
${audience    ? 'Audience: ' + audience    : ''}
Tone: ${tone   || 'Engaging & Fun'}
Length: ${length || 'Medium'}
Platforms: ${platforms.join(', ')}

For each platform produce a platform-optimized caption and 5-7 hashtags.
Return ONLY valid JSON:
{"posts":[{"platform":"...","caption":"...","hashtags":["..."]}]}`);
      return res.json(data);
    }

    // ── /api/generate/youtube ──
    if (action === 'youtube') {
      const { topic, description, style, duration } = req.body;
      if (!topic) return res.status(400).json({ error: 'topic required' });

      const data = await groq(`
You are a professional YouTube content strategist. Generate all content for:
Topic: ${topic}
${description ? 'Key points: ' + description : ''}
Style: ${style    || 'Educational'}
Duration: ${duration || 'Medium (5-10 min)'}

Return ONLY valid JSON:
{
  "titles": ["title1","title2","title3"],
  "description": "full SEO description 150-300 words",
  "tags": ["tag1","tag2","tag3"],
  "script": {
    "hook": "opening 30 seconds",
    "intro": "channel intro",
    "sections": [{"title":"...","content":"..."}],
    "cta": "call to action",
    "outro": "outro script"
  }
}`, 2500);
      return res.json(data);
    }

    // ── /api/generate/redo ──
    if (action === 'redo') {
      const { platform, topic, tone, length } = req.body;
      if (!platform || !topic) return res.status(400).json({ error: 'platform and topic required' });

      const data = await groq(`
Write ONE ${platform}-optimized social media caption for: ${topic}
Tone: ${tone || 'Engaging'}. Length: ${length || 'Medium'}.
Return ONLY valid JSON: {"caption":"...","hashtags":["..."]}`);
      return res.json(data);
    }

    res.status(404).json({ error: 'Unknown action' });
  } catch (err) {
    console.error('Generate error:', err.message);
    res.status(500).json({ error: 'Generation failed: ' + err.message });
  }
};
