const axios = require('axios');
const { verifyToken, cors } = require('../../lib/auth');

async function groq(prompt, maxTokens = 2048) {
  const res = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are an expert social media strategist. Always respond with valid JSON only. No markdown, no explanation — pure JSON.' },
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

  const { topic, description, tone, length, platforms, audience } = req.body;
  if (!topic || !platforms?.length)
    return res.status(400).json({ error: 'topic and platforms required' });

  try {
    const data = await groq(`
You are a top social media strategist. Generate posts for:
Topic: ${topic}
${description ? 'Details: ' + description : ''}
${audience ? 'Audience: ' + audience : ''}
Tone: ${tone || 'Engaging & Fun'}
Length: ${length || 'Medium'}
Platforms: ${platforms.join(', ')}

For each platform produce a platform-optimized caption and 5-7 hashtags.
Return ONLY valid JSON, no extra text:
{"posts":[{"platform":"...","caption":"...","hashtags":["..."]}]}`);
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Generation failed: ' + err.message });
  }
};
