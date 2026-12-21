# Hosting on Railway

The site is plain files. Railway builds it with Railpack, which spots `index.html`
and serves the folder with the Caddy web server using the `Caddyfile` here
(security headers, caching, 404 page, www → main address). `railway.json` sets the
builder and a `/health` check. Nothing else is needed: no Node, no build step.

## 1. Put the files in GitHub
In the repo `bishal-portfolio`, the site lives in the folder `bishal-portfolio/`.
Make sure that folder contains `Caddyfile`, `railway.json` and `404.html` next to
`index.html` (upload them with **Add file → Upload files** and commit).

## 2. Create the Railway service
1. railway.com → **New Project → Deploy from GitHub repo** → pick `bishal-portfolio`
   (allow the Railway GitHub app to see the repo if asked).
2. Open the service → **Settings → Source → Root Directory**: `/bishal-portfolio`
   (the folder that holds `index.html`). Save; it redeploys.
3. Check **Deployments**: the build log should mention the static site / Caddy, and
   the deployment turns green.
4. **Settings → Networking → Public Networking → Generate Domain**. Open the
   `…up.railway.app` address and click through the pages.

## 3. Connect bishalbhatta.name.np
1. **Settings → Networking → + Custom Domain** → `bishalbhatta.name.np`.
   If Railway asks for a port, choose the one it suggests (the server listens on `PORT`).
2. Railway shows two records: a **CNAME** (value like `xxxx.up.railway.app`) and a
   **TXT** record for verification. Add **both** exactly as shown.
3. `bishalbhatta.name.np` is a root domain, and a CNAME at the root needs a DNS
   provider with CNAME flattening. The simple route: add the domain to a free
   **Cloudflare** account, then change the nameservers at the .np registrar
   (register.com.np) to the two Cloudflare nameservers. In Cloudflare DNS add the
   CNAME `@` → Railway's value (set the cloud to **DNS only**, grey) and the TXT record.
4. Wait for Railway's green tick (usually minutes, up to 72 hours). HTTPS is automatic.
5. Optional `www`: add `www.bishalbhatta.name.np` as a second custom domain
   (needs the Hobby plan). The Caddyfile already redirects www to the main address.

## 4. Update sign-in and form settings
- **Supabase → Authentication → URL Configuration**: Site URL
  `https://bishalbhatta.name.np`; Redirect URLs `https://bishalbhatta.name.np/**`
  (add `https://<your-app>.up.railway.app/**` too while testing on the Railway address).
- **Google Cloud → Credentials → your OAuth client → Authorised JavaScript origins**:
  `https://bishalbhatta.name.np` (and the railway.app address while testing).
  The redirect URI stays the Supabase callback URL.
- **Contact form**: send one real message from the live site and click the
  activation link FormSubmit emails to imbishalbhatta@gmail.com.

## Cost
New accounts get a one-time trial credit. Keeping the site online with your own
domain needs the Hobby plan (about $5/month, which includes $5 of usage; a small
static site like this stays inside it). Check railway.com/pricing for current terms.

## Updating the site
Commit changes to the repo; Railway redeploys automatically.
