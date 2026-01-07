require('dotenv').config();
const path = require('path');
const express = require('express');
const fetch = require('node-fetch');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

// Basic middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Simple rate limiter on API routes
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // limit each IP to 20 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

if (!process.env.OPENAI_API_KEY) {
  console.warn('Warning: OPENAI_API_KEY is not set. Set it in your .env file.');
}

app.post('/api/generate', async (req, res) => {
  try {
    const { name, age, hobby } = req.body || {};

    // If APP_PASSWORD is set, require a valid JWT in Authorization header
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

    // Basic sanitization / limits
    if (typeof name !== 'string' || typeof hobby !== 'string' || isNaN(Number(age))) {
      return res.status(400).json({ error: 'Invalid input types' });
    }

    if (name.length > 100 || hobby.length > 200) {
      return res.status(400).json({ error: 'Input too long' });
    }

    const prompt = `Write a short, funny, family-friendly birthday card message for ${name}, who is ${age} years old and enjoys ${hobby}. Keep it to 2-4 sentences, mention the name once, and include a playful closing.`;

    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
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

      // Try to parse the error and handle quota issues with a local fallback
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        parsed = null;
      }

      const errCode = parsed?.error?.code || parsed?.error?.type || null;
      if (errCode === 'insufficient_quota' || errCode === 'quota_exceeded') {
        // Local fallback message so the UI still works when quota is exhausted
        const fallback = `Dear ${name}, happy ${age}! I can't reach my magical message engine right now, but I still wish you a fantastic day filled with ${hobby}. Big hugs!`;
        return res.json({ message: `${fallback} (generated locally due to OpenAI quota limits)` });
      }

      return res.status(502).json({ error: 'OpenAI API error', details: text });
    }

    const data = await openaiRes.json();
    const message = data?.choices?.[0]?.message?.content?.trim();

    if (!message) {
      return res.status(502).json({ error: 'No message returned from OpenAI' });
    }

    res.json({ message });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Simple login endpoint: POST { password } -> { token }
app.post('/api/login', (req, res) => {
  const { password } = req.body || {};
  if (!process.env.APP_PASSWORD) {
    return res.status(400).json({ error: 'App password not configured on server' });
  }
  if (!password) return res.status(400).json({ error: 'Missing password' });
  if (password !== process.env.APP_PASSWORD) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  const token = jwt.sign({ authorized: true }, process.env.JWT_SECRET || 'dev-secret', {
    expiresIn: '6h',
  });

  res.json({ token });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
