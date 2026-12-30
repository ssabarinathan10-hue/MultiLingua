# MultiLingua

Regional Customer Communication Platform supporting **Tamil**, **Telugu**, and **Kannada**.

## Local Development

1. Copy `.env.example` to `.env` and configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, and `SMTP_*`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:5000`.

## Netlify Frontend Deployment

1. Update `PRODUCTION_API_BASE_URL` in `frontend/js/config.js` to your hosted backend URL (e.g. `https://api.yourdomain.com`).
2. Push this repository to GitHub (`.env`, `node_modules/`, and `database/*.db` are excluded via `.gitignore`).
3. In Netlify, import the GitHub repository. `netlify.toml` automatically sets:
   - **Publish directory**: `frontend`

## Separate Backend Hosting (Render / Railway / Fly.io)

1. Deploy the `backend/` + `database/schema.sql` + `package.json` service with `npm start`.
2. Set environment variables:
   - `NODE_ENV=production`
   - `FRONTEND_URL=https://your-site.netlify.app`
   - `SESSION_SECRET=<strong-random-secret>`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
3. For persistent production storage, attach a persistent disk for SQLite or migrate `database/schema.sql` to a hosted PostgreSQL database.
