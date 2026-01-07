const jwt = require('jsonwebtoken');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { name, age, hobby } = req.body || {};

    // Require auth if APP_PASSWORD set
    if (process.env.APP_PASSWORD) {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.split(' ')[1];
      if (!token) return res.status(401).json({ error: 'Unauthorized: missing token' });
      try {
        jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        return res.status(401).json({ error: 'Unauthorized: invalid token' });
      }
    }

    if (!name || !hobby || !age) {
      return res.status(400).json({ error: 'Missing name, age, or hobby' });
    }

    if (typeof name !== 'string' || typeof hobby !== 'string' || isNaN(Number(age))) {
      return res.status(400).json({ error: 'Invalid input types' });
    }

    if (name.length > 100 || hobby.length > 200) {
      return res.status(400).json({ error: 'Input too long' });
    }

    const prompt = `Write a short, funny, family-friendly birthday card message for ${name}, who is ${age} years old and enjoys ${hobby}. Keep it to 2-4 sentences, mention the name once, and include a playful closing.`;

    // Node 18+ in serverless supports global fetch
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a witty, family-friendly birthday card writer.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.8,
        max_tokens: 200,
      }),
    });

    if (!openaiRes.ok) {
      const text = await openaiRes.text();
      console.error('OpenAI error:', text);
      return res.status(502).json({ error: 'OpenAI API error', details: text });
    }

    const data = await openaiRes.json();
    const message = data?.choices?.[0]?.message?.content?.trim();

    if (!message) {
      return res.status(502).json({ error: 'No message returned from OpenAI' });
    }

    return res.json({ message });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
};
