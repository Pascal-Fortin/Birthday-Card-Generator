const jwt = require('jsonwebtoken');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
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

    return res.json({ token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
};
