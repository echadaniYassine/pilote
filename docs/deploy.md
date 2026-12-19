# Deploying the Pilote demo

The repo has a `Dockerfile` that builds one image for the whole app: Laravel answers `/api`, and the React build is served for every other path. It runs as an unprivileged user on port `7860` (change it with the `PORT` variable).

Current host: **Back4App Containers**, free plan (no card: 0.25 shared CPU, 256 MB RAM, 100 GB transfer per month).

## How the demo runs

- On every start the container creates a fresh SQLite database and loads the invented demo data. The free plan has no persistent disk, so **the demo resets itself** whenever the container restarts or redeploys. That is on purpose for a public demo.
- Mail uses `MAIL_MAILER=log`: reminders and password-reset messages show in the app and in the container logs, not in a mailbox.
- Without `SANCTUM_STATEFUL_DOMAINS`, Sanctum treats the request's own host as first-party, so the SPA works on whatever address the host gives.

## Back4App steps

1. Sign up at https://www.back4app.com and open **Containers**.
2. **New app → Containers as a Service**, connect GitHub and allow access to the `pilote` repository.
3. Settings: branch `main`, root directory `./`, Dockerfile `./Dockerfile`, port `7860`. No environment variables are needed.
4. Deploy. The first build takes a few minutes. Back4App gives an address like `https://pilote-xxxx.b4a.run`.
5. Optional: set `APP_URL` to that address in the app's environment variables so links in password-reset messages point to it.

Every push to `main` redeploys automatically.

## Environment variables you can set

| Variable | Default | Notes |
|---|---|---|
| `APP_KEY` | random at each start | set one to keep sessions across restarts |
| `APP_URL` | `http://localhost:7860` | public address, used in password-reset links |
| `DB_CONNECTION` | `sqlite` (reset on start) | set `mysql` and the `DB_*` variables to use an external MySQL database; the start script then runs `migrate:fresh --seed` on it too |
| `MAIL_MAILER` | `log` | set `smtp` and the `MAIL_*` variables if the host allows outgoing mail |

## Run the same image on your computer

```bash
docker build -t pilote .
docker run -p 7860:7860 -e SESSION_SECURE_COOKIE=false pilote
# open http://localhost:7860
```

## Option: front end on Vercel, API elsewhere

`frontend/vercel.json` builds the React app as a static site (`VERCEL=1` switches the Vite build to `dist/` at the root) and forwards `/api/*` and `/sanctum/*` to the Laravel host. The browser only talks to the Vercel address, so the Sanctum cookies stay first-party.

1. Replace `BACKEND_HOST` in `frontend/vercel.json` with the API host (for example `pilote-xxxx.b4a.run`).
2. On Vercel: **Add New → Project**, import the repo, set **Root Directory** to `frontend`.
3. On the API host set `SANCTUM_STATEFUL_DOMAINS` to the Vercel host (for example `pilote.vercel.app`) and `APP_URL`/`FRONTEND_URL` to the Vercel address.
