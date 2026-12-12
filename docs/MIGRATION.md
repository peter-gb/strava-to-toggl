# Migration: dashboard-managed -> GitHub-managed

Goal: the repo becomes the source of truth. Secrets stay in Cloudflare and are untouched.
Do these in order. Stop and ask Claude Code if anything differs from what is written here.

## 1. Get the KV namespace id
Cloudflare dashboard -> Storage & databases -> Workers KV -> `strava-toggl-state` -> copy the ID.
Or in a terminal: `npx wrangler login` then `npx wrangler kv namespace list`.
Paste it into `wrangler.toml` replacing `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`. (The id is not a secret.)

## 2. Confirm the Worker name
`wrangler.toml` has `name = "strava-toggl"`. It must match the Worker in the dashboard exactly, otherwise wrangler creates a second Worker and the webhook URL will not hit it.

## 3. First deploy manually
```bash
npm ci
npm test
npx wrangler login
npx wrangler deploy
```
Secrets persist across deploys. If the dashboard warns that variables are managed in code, that is expected: only plain-text variables are affected; secrets remain.

## 4. Test it live
Create a manual activity in Strava (short walk). Within about a minute an entry should appear in Toggl. Watch logs with `npm run tail`. Delete the test entry/activity afterwards.

## 5. Enable CI deploys
1. Cloudflare dashboard -> My Profile -> API Tokens -> Create Token -> template **Edit Cloudflare Workers**. Copy it once.
2. Account id: Workers & Pages overview page, right-hand side.
3. GitHub repo -> Settings -> Secrets and variables -> Actions -> New repository secret: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Push to `main`; the Deploy workflow runs tests and deploys.

## Rollback
GitHub: revert the commit on `main` (deploy runs again). Cloudflare: Worker -> Deployments -> roll back to a previous version.
