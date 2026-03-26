const axios = require('axios');
const { verifyToken, cors } = require('../../lib/auth');

async function groq(prompt) {
  const res = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are a social media expert. Always respond with valid JSON only. No markdown.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.9,
      max_tokens: 500,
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

  const { platform, topic, tone, length } = req.body;
  if (!platform || !topic) return res.status(400).json({ error: 'platform and topic required' });

  try {
    const data = await groq(`
Write ONE ${platform}-optimized social media caption for: ${topic}
Tone: ${tone || 'Engaging'}. Length: ${length || 'Medium'}.
Return ONLY valid JSON: {"caption":"...","hashtags":["..."]}`);
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Redo failed: ' + err.message });
  }
};
