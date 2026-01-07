Birthday Card Generator - OpenAI-backed

Overview
- A small web app to generate funny birthday card messages.
- Frontend is a static page (`index.html`, `styles.css`, `script.js`).
- Backend `server.js` proxies requests to the OpenAI API so your API key stays server-side.

Setup
1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and set `OPENAI_API_KEY`:

```bash
cp .env.example .env
# edit .env and set OPENAI_API_KEY
```

3. Run the server:

```bash
npm start
```

4. Open http://localhost:3000 in your browser.

Security notes
- Never store your OpenAI API key in frontend code or commit it to git.
- Use environment variables and a backend proxy as included.
- Consider adding authentication, stricter rate limits, and server-side logging controls for production.

Local development
- `npm run dev` uses `nodemon` for auto-restarts.

If you want a serverless deployment (Vercel/Lambda), move the logic from `server.js` into a single serverless function and set the environment variable in your hosting provider.

Serverless deployment (Vercel)
 - This repo includes Vercel-style serverless functions under `/api`. Two functions are provided:
	 - `/api/login` : POST { password } -> { token }
	 - `/api/generate` : POST { name, age, hobby } -> { message }

1. Install dependencies locally (for dev and to let Vercel bundle):

```bash
npm install
```

2. Set environment variables in your Vercel project dashboard:
 - `OPENAI_API_KEY` = your OpenAI key
 - `OPENAI_MODEL` = (optional) e.g. `gpt-3.5-turbo`
 - `APP_PASSWORD` = (optional) a simple password you require for login
 - `JWT_SECRET` = a random secret used to sign JWTs

3. Deploy to Vercel:

```bash
vercel deploy --prod
```

Notes:
 - Vercel uses Node 18+; the functions rely on global `fetch` available in Node 18.
 - Keep your secrets configured in the Vercel dashboard (never checked into git).

Serverless deployment (Netlify)
 - Netlify uses a different functions folder (`netlify/functions`). To deploy to Netlify, either move the serverless files into that folder and adapt the handler signature, or keep this repo and add a small adapter. The logic is the same; ensure Node 18 runtime and set the same environment variables in Netlify's UI.

Security
 - Serverless reduces server maintenance and scales automatically, but you still must protect your OpenAI key in environment variables.
 - For production auth, consider a managed auth provider (Auth0, Clerk, Firebase Auth) instead of the simple password approach.

Next steps
 - If you'd like, I can add a Vercel `vercel.json` with redirects or a Netlify `netlify.toml` example.
