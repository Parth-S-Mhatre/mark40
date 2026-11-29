# Mark40 deployment setup

This repository has a Spring Boot backend in `backend/` and a Next.js app in
`client/`. Render runs the backend and Postgres; deploy the Next.js app to
either Vercel or Netlify.

## Before deploying

1. Create a GitHub OAuth App. Set its callback URL to
   `https://<render-api-host>/login/oauth2/code/github` after Render assigns
   the backend URL. The local callback remains
   `http://localhost:8080/login/oauth2/code/github`.
2. Use your own GitHub OAuth client ID and secret. The old credentials were
   embedded in application configuration; rotate that OAuth client secret
   before using this deployment.
3. The Render blueprint starts with free plans so it will not provision a paid
   service unexpectedly. Free Render Postgres expires after 30 days and is
   intended for evaluation. Upgrade the database before storing data you need
   to keep. Free backend instances may sleep when idle; use a paid instance for
   a production service that needs consistent response times.

## Deploy the backend to Render

1. In Render, create a Blueprint from this repository and use the root
   `render.yaml`. It defines a Spring Boot Docker service and a PostgreSQL 16
   database in Singapore. Render Postgres supports pgvector; the application
   initializes its vector schema on startup.
2. In the Blueprint setup, provide these values when prompted:
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
   - `NVIDIA_API_KEY`
   - `TOKEN_ENCRYPTOR_SALT` (generate with `openssl rand -hex 8`; it must be 16
     hexadecimal characters)
   - `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` (the deployed frontend origin,
     without a trailing slash)
3. Keep `TOKEN_ENCRYPTOR_PASSWORD` and `TOKEN_ENCRYPTOR_SALT` stable after
   users connect GitHub. Changing either makes stored encrypted GitHub tokens
   unreadable.
4. Once the service deploys, enable the `vector` extension if it was not
   created automatically. In Render's database Shell/PSQL, run:

   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```

The backend uses `SameSite=None; Secure` cookies for cross-site requests from
the separate Vercel/Netlify host and only allows the configured frontend
origin. For the most reliable browser cookie behavior, use custom domains on
the same parent domain (for example, `app.example.com` and `api.example.com`)
and set `SESSION_COOKIE_SAME_SITE=lax` on Render.
The YouTube key is optional; add `YOUTUBE_DATA_API_KEY` in the Render service
environment settings after deployment if recommendations are needed.

## Deploy the frontend to Vercel

1. Import the repository as a Vercel project.
2. Set **Root Directory** to `client`. Vercel detects the Next.js framework;
   `client/vercel.json` records that framework selection.
3. Add `NEXT_PUBLIC_API_BASE_URL` to the Production, Preview, and Development
   environments as needed. Its value is the public Render URL, for example
   `https://mark40-api.onrender.com` (no trailing slash).
4. Deploy. Update Render's `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to the
   resulting production URL, then redeploy the backend. Add any preview URL you
   want to authorize to `CORS_ALLOWED_ORIGINS` as a comma-separated origin.

## Deploy the frontend to Netlify

The root `netlify.toml` sets `client/` as the base directory and uses the
Next.js build output. Import the repository as a new Netlify site, set
`NEXT_PUBLIC_API_BASE_URL` in the site's environment variables to the public
Render URL, and deploy. Then set the Netlify site origin in Render's
`FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` and redeploy the backend. Add the
production URL and any authorized deploy-preview origins as comma-separated
origins.

## Environment variables

Frontend:

- `NEXT_PUBLIC_API_BASE_URL` — public backend URL; it is included in the
  browser bundle, so it must never contain a secret.

Backend secrets and deployment settings are entered in Render's environment
settings and are listed in `render.yaml`. For local development, copy
`backend/.env.example` to `backend/.env` and
`client/.env.example` to `client/.env.local`. Keep `.env` files out of Git.
