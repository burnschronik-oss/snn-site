# The Stoner Post submissions

A free-plan Cloudflare Worker. It accepts a submission from https://thestonerpost.com (and, during the move, https://snn.burnschronikstudios.com) and emails it to burnschronik@gmail.com through Email Routing. No R2, no KV, no paid features. The public endpoint stays https://snn-submit.burnschronik.workers.dev.

## Deploy

1. `cd worker`
2. `npx wrangler login`, or export `CLOUDFLARE_API_TOKEN` for the account that owns burnschronikstudios.com.
3. `npx wrangler deploy`
4. Copy the workers.dev URL.
5. In the site repo, set `submitEndpoint` in `content/site.json` to that URL and push to `main`.

Until that value is set, the site keeps the prefilled mailto fallback.

## What the deploy uses

- Worker name: `snn-submit`
- Binding name: `EMAIL`
- Binding type: `send_email`
- `destination_address`: `burnschronik@gmail.com` (already a verified Email Routing destination)
- From address, in code: `snn@burnschronikstudios.com`
- Route: the workers.dev URL Wrangler prints. No custom domain is required.

Email Routing must already allow mail from `snn@burnschronikstudios.com` on the burnschronikstudios.com zone. This repo does not turn that on.
