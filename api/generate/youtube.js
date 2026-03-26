const axios = require('axios');
const { verifyToken, cors } = require('../../lib/auth');

async function groq(prompt, maxTokens = 2500) {
  const res = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are a professional YouTube content creator. Always respond with valid JSON only. No markdown, no explanation — pure JSON.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.8,
      max_tokens: maxTokens,
    },
    { headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' } }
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

  const { topic, description, style, duration } = req.body;
  if (!topic) return res.status(400).json({ error: 'topic required' });

  try {
    const data = await groq(`
You are a professional YouTube content strategist. Generate all content for:
Topic: ${topic}
${description ? 'Key points: ' + description : ''}
Style: ${style || 'Educational'}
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
}`);
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Generation failed: ' + err.message });
  }
};
