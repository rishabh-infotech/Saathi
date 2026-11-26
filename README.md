# Saathi

## Run locally

1. Install frontend dependencies with `npm install`.
2. Create and activate a Python virtual environment, then install backend dependencies with `python -m pip install -r requirements.txt`.
3. Set `DATABASE_URL` in the project-root `.env` and `GEMINI_API_KEY` in `files/.env`.
4. Build the files-folder retrieval model on first setup or after changing training data, with the API stopped: `python files/train.py`.
5. Start the app API from the project root with `python -m uvicorn main:app --app-dir src/components/chat --reload --host 0.0.0.0 --port 8000`.
6. In a second terminal, run `npm run dev`.

The Vite development server proxies `/api` requests to `http://localhost:8000`. The active chat endpoint uses retrieval and learning from `files/predictor.py` and generation from `files/llm.py`. PostgreSQL continues to provide the account, call, and counselling endpoints.

## Public deployment

The included production stack serves the Vite frontend and FastAPI API from the
same public HTTPS domain. PostgreSQL stays on Supabase, so no database port is
exposed on the VPS. Caddy obtains and renews the public TLS certificate.

1. Provision a Linux VPS with Docker and Docker Compose, then clone this repository.
2. Point an `A` DNS record, for example `app.example.com`, to the VPS public IP.
3. Copy `.env.production.example` to `.env.production` and set the real domain,
   Supabase **Session pooler** URL, and Ollama configuration. Keep this file private.
4. If using the local trained emotion/crisis models in production, copy them to
   `/opt/saathi/models` and keep `SAATHI_MODELS_DIRECTORY=/opt/saathi/models`.
5. Open firewall ports **80**, **443**, and (for a future coturn service) UDP
   **3478** plus its configured relay-port range.
6. Start the stack:

   ```bash
   docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
   ```

7. Confirm the API is available through the same public domain:

   ```bash
   curl -I https://app.example.com/api/docs
   ```

Do not expose the Supabase password, a service-role key, Ollama, or PostgreSQL
to browser code. The browser should always use same-origin `/api/*` requests.
For dependable WebRTC calls across mobile and restricted networks, add coturn
with authenticated TURN credentials before accepting production users.

### Free deployment while keeping Qwen3 and ML local

This option keeps FastAPI, Ollama/Qwen3 and the trained emotion/crisis models
on the Windows machine. Cloudflare Pages hosts only the static frontend and a
same-origin `/api/*` proxy. Cloudflare Tunnel safely forwards that proxy to the
local FastAPI port; it does **not** expose PostgreSQL, Ollama, model files or
Windows remote desktop.

```text
Browser → Saathi Pages site → Pages Function (/api) → Cloudflare Tunnel
        → local FastAPI → local Ollama + local ML models + Supabase PostgreSQL
```

1. Put a domain under Cloudflare DNS. Cloudflare requires a domain to publish a
   stable Tunnel hostname. A Pages `*.pages.dev` site is free, but a domain is
   needed for a stable API hostname such as `api.example.com`.
2. In Cloudflare **Workers & Pages**, import this repository as a Pages project:
   build command `npm run build`, output directory `dist`. Pages will serve the
   React single-page app and the `functions/api/[[path]].ts` proxy automatically.
3. In the Pages project's production environment variables, set:

   ```text
   API_ORIGIN=https://api.example.com
   ```

4. In Cloudflare **Networking > Tunnels**, create a remotely managed tunnel on
   the Windows machine. Install and run the `cloudflared` command shown by the
   dashboard. Add a public hostname `api.example.com` with service URL:

   ```text
   http://localhost:8000
   ```

5. Keep the local backend running. Its `.env` must use the Supabase
   `DATABASE_URL`, `OLLAMA_BASE_URL=http://127.0.0.1:11434`, and the local model
   path. Start it with:

   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn src.components.chat.main:app --host 127.0.0.1 --port 8000
   ```

6. Verify `https://api.example.com/api/docs`, then open the Pages URL. The
   frontend keeps using `/api/*`, so no frontend database URL or model URL is
   exposed.

This is free to host but the computer must stay powered on, connected to the
Internet, and keep `cloudflared`, Ollama, and FastAPI running. Video/audio
calls may work peer-to-peer with STUN, but reliable cross-network calling still
needs a public TURN service; a Cloudflare HTTP Tunnel cannot relay WebRTC UDP.

### Free Vercel frontend with local AI backend

Vercel can replace Cloudflare Pages for the frontend without a paid domain. It
provides a free `*.vercel.app` URL. The local backend still needs a public HTTPS
tunnel; use a temporary Cloudflare Quick Tunnel for a demonstration:

```powershell
# Terminal 1: local API, Ollama and models remain on this PC
.\.venv\Scripts\python.exe -m uvicorn src.components.chat.main:app --host 127.0.0.1 --port 8000

# Terminal 2: prints a temporary https://*.trycloudflare.com API address
cloudflared tunnel --url http://localhost:8000
```

Deploy the GitHub repository in Vercel. It detects Vite; use build command
`npm run build` and output directory `dist`. In **Vercel → Project Settings →
Environment Variables**, add this public value and redeploy:

```text
VITE_API_ORIGIN=https://your-random-name.trycloudflare.com
```

In the local `.env`, allow the exact Vercel frontend origin:

```text
SAATHI_CORS_ORIGINS=https://your-project.vercel.app
```

Restart FastAPI after changing it. The `VITE_API_ORIGIN` value is deliberately
public: it is only the API tunnel address. Never add `DATABASE_URL`, Supabase
keys, Ollama credentials, or model paths to Vercel or any `VITE_*` variable.
The Quick Tunnel URL changes after a restart, so update `VITE_API_ORIGIN` and
redeploy when that happens.

## Private peer communities

Only patient accounts and explicitly provisioned community administrators can enter
`/community`. Each peer circle has at most 10 user members and 2 administrators;
new members are automatically assigned to the next available circle. Volunteers
and psychologists are excluded at the API layer as well as the user interface.

The sign-in page has **User** and **Admin** choices. For safety, public sign-up
cannot create administrator accounts. Promote an existing account from a trusted
development terminal instead:

```bash
npm run community:make-admin -- person@example.com
```

Administrators can remove a user member and delete messages in their own circle.

## Trusted HTTPS on any local network

Saathi uses OpenSSL to create a local development PKI. OpenSSL was chosen because
it produces standard PEM, DER and PFX files that work across browsers, Windows,
Android, iOS, macOS and Linux without a hosted certificate authority.

```bash
# Creates the Root CA once, refreshes the LAN server certificate when needed,
# starts Vite on 0.0.0.0:5175, and restarts it if the network changes.
npm run dev:https

# One-time: install the Root CA on this development computer.
# Windows/macOS/Linux administrator approval is required.
npm run trust:https

# Print device-install instructions without changing OS trust.
npm run https:trust-help

# Optional: temporarily let phones download the public CA certificate.
npm run https:serve-ca
```

The private Root CA key is stored in `certs/ca/` and is git-ignored. Never copy
or share `ca.key`, `server.key`, or `server.pfx`. The public CA files are
`certs/ca/ca.crt` (PEM) and `certs/ca/ca.cer` (DER).

Install `ca.cer` on every device which will open Saathi. On Android use
**Settings > Security > Install certificate > CA certificate**. On iPhone/iPad,
install the profile, then open **Settings > General > About > Certificate Trust
Settings** and enable full trust. Other laptops should install the CA in their
operating system's trusted root store.

The server certificate covers `localhost`, the current machine hostname,
`<hostname>.local`, `*.localhost`, loopback addresses and every non-link-local
IPv4 address found at startup. It is regenerated if an address changes or it
has fewer than 30 days remaining. When the network changes while Vite is
running, `npm run dev:https` renews the certificate and restarts Vite after its
30-second interface check.

Verify the current certificate:

```bash
openssl x509 -in certs/server.crt -noout -text | grep -A1 "Subject Alternative Name"
curl --cacert certs/ca/ca.crt https://localhost:5175
```

PowerShell equivalent for the first check is:

```powershell
openssl x509 -in certs/server.crt -noout -text | Select-String -Context 0,1 "Subject Alternative Name"
```

### Troubleshooting

- **Name mismatch:** stop Vite and run `npm run dev:https` again after joining a
  new Wi-Fi network. Use one of the printed URLs exactly.
- **Certificate is untrusted:** install `ca.cer` on that device and, on iOS,
  enable full trust. Restart the browser afterward.
- **`hostname.local` does not open:** college/hostel Wi-Fi often blocks mDNS.
  Use the printed HTTPS IP address instead; the certificate includes it.
- **Trust command fails:** run PowerShell/Terminal as Administrator (or use
  `sudo` on macOS/Linux) and rerun the command.
