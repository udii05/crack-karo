# Temporary Render backend

This deploys the FastAPI backend to Render's free web-service tier while the
frontend stays on Vercel. Postgres stays on Neon.

```
Browser -> Vercel /api proxy -> Render FastAPI -> Neon
```

This is a testing deployment, not a production replacement for the Oracle VM.

## 1. Create the Render service

1. Sign up at **https://dashboard.render.com/register**.
2. Open the Render dashboard.
3. Click **New → Blueprint**.
4. Connect the `udii05/crack-karo` GitHub repository.
5. Render reads `render.yaml` from the repo root.
6. Apply the Blueprint.

When prompted, enter these values:

```env
DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@HOST/DATABASE?sslmode=require
SECRET_KEY=<your generated secret>
GEMINI_API_KEY=<your Gemini key>
ADMIN_EMAILS=<your admin email>
```

The other values are already defined in `render.yaml`.

## 2. Wait for the deploy

Copy the service URL from Render. It will look like:

```text
https://crack-karo-api.onrender.com
```

Check:

```bash
curl https://crack-karo-api.onrender.com/api/health
```

## 3. Run database migrations

The free Render plan does not include a pre-deploy command, so run migrations
from your computer before using the app.

In PowerShell:

```powershell
cd D:\opencode-projects\active\ai-interview-copilot\backend

$line = Get-Content .env.production |
  Where-Object { $_ -match '^DATABASE_URL=' } |
  Select-Object -First 1
$env:DATABASE_URL = $line.Substring('DATABASE_URL='.Length)

.\.venv\Scripts\python.exe -m alembic upgrade head
```

Do not print or paste the database URL.

## 4. Connect Vercel

In the Vercel project:

1. Open **Settings → Environment Variables**.
2. Add:
   ```env
   API_PROXY_TARGET=https://crack-karo-api.onrender.com
   ```
3. Keep `NEXT_PUBLIC_API_BASE` empty or unset.
4. Redeploy the frontend.

Vercel proxies:

```text
https://crack-karo.vercel.app/api/*
  -> https://crack-karo-api.onrender.com/api/*
```

The browser sees one origin, so the existing first-party cookie setup works.

## 5. Test the app

Open:

```text
https://crack-karo.vercel.app
```

Test:

1. Register
2. Refresh; session should persist
3. Log out and log in
4. Run a practice session
5. Check a dashboard data page

## Render free-tier caveats

- The service spins down after inactivity.
- The first request after idle can take 30–60 seconds.
- Free instances are not suitable for real users.
- No Redis on this setup; rate limits use the in-process fallback.
- AI features require `GEMINI_API_KEY` to be set on Render.

## Later

When the Oracle VM is ready, deploy the same backend there, then change the
Vercel `API_PROXY_TARGET` to the Oracle API URL. No frontend code changes are
required for that migration.
