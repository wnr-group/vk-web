# Deploy VK Web

VK Web runs as a Next.js application. **Supabase hosts PostgreSQL and both Storage buckets on either deployment path.** Choose Vercel for Git-triggered deployments, or AWS Lightsail if your team wants to operate an Ubuntu server. Both paths use the same application, Prisma migrations, payment flow, and environment variable names.

1. [Prepare Supabase](#1-prepare-supabase) and [collect the environment values](#2-environment-reference).
2. Follow **one** hosting path, [Vercel](#3-deploy-on-vercel) or [AWS Lightsail](#4-deploy-on-aws-lightsail).
3. [Create the first admin](#5-create-the-first-admin), [connect Razorpay](#6-connect-and-test-razorpay), and [verify the release](#7-verify-update-and-recover).

Use a separate Supabase project and Razorpay Test Mode credentials for staging. A build of this repository can **write to the database and upload catalogue media**, even when nobody visits the deployment. Keep production database and Storage credentials scoped to the production deployment.

## 1. Prepare Supabase

1. Create or select a Supabase project. Choose its region, save the database password in your password manager, and record its project reference. Use this same project for all four database and Storage values below.
2. Open **Connect → Connection string**. Copy the **transaction pooler** URI (port `6543`) for `DATABASE_URL` and the **session pooler** URI (port `5432`) for `DIRECT_URL`. The latter works for Prisma migrations from an IPv4 host. Copy the exact host and username shown in your project. Replace the password placeholder with the URL-encoded database password. For example, `@` in the password becomes `%40`. Keep the connection’s TLS settings. [Supabase connection options](https://supabase.com/docs/guides/database/connecting-to-postgres)
3. Copy the **Project URL** from **Connect** or the project’s API settings. In **Settings → API Keys**, create or reveal a server **secret key**. The URL and secret key are used by VK’s Storage code. Staff and buyer logins are managed by VK itself. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
4. Under **Storage → Buckets**, create the two buckets below before the first build. For an existing project, check their settings in place. The production catalogue importer reads and writes the media bucket. Prisma migrations create the application tables. [Supabase bucket creation](https://supabase.com/docs/guides/storage/buckets/creating-buckets)

| Exact bucket name | Access | Contents and settings |
| --- | --- | --- |
| `product-images` | Public reads | Catalogue photos, logos, banners, and site videos. Allow the image and video formats used by your content, including WebP and MP4. VK signs or authorizes writes server-side. |
| `private-files` | Private | Order attachments and quote documents. Set the per-file limit to **10 MiB** (`10485760` bytes) and allowed MIME types to `image/jpeg`, `image/png`, `application/pdf`. VK creates signed links for authorized access. |

The release command runs `prisma migrate deploy`, then `scripts/import-catalogue.ts`, then `next build`. The importer uses `scripts/catalogue/products.json`, artwork in `tests/seed-images/`, and database markers to skip previously completed imports. Keep these files available to the build. The demo seed creates sample accounts and content. Use the release command for production setup.

## 2. Environment reference

On **Vercel**, enter each value separately in **Project → Settings → Environment Variables**. On **Lightsail**, put the same values in `/etc/vk-web/app.env` as `NAME=value`, one per line, with no `export`. Use quotes around values containing spaces or `#` in the file. Store credentials outside Git. Next.js embeds `NEXT_PUBLIC_*` values in the frontend at build time. VK also passes the Razorpay key ID to Checkout. Keep the Razorpay API secret, webhook secret, Supabase secret key, database credentials, and SMTP password server-side.

### Database, Storage and sessions

| Variable | When to set | Where to get the value |
| --- | --- | --- |
| `DATABASE_URL` | Required at build and runtime | Supabase **Connect → Transaction pooler**. Shape: `postgresql://postgres.PROJECT_REF:ENCODED_PASSWORD@POOLER_HOST:6543/postgres`. |
| `DIRECT_URL` | Required for the documented release path | Supabase **Connect → Session pooler**. Shape: `postgresql://postgres.PROJECT_REF:ENCODED_PASSWORD@POOLER_HOST:5432/postgres`. Both URIs must target the same database. |
| `SUPABASE_URL` | Required at build and runtime | Project URL from step 1, such as `https://PROJECT_REF.supabase.co`. Supply the origin without `/rest/v1` or `/storage/v1`. |
| `SUPABASE_SECRET_KEY` | Required for catalogue upload, server writes and signed links | Project **Settings → API Keys → Secret keys**. Use the `sb_secret_…` key server-side. The database password is a separate credential. |
| `SITE_URL` | Required for correct public links | Your canonical public HTTPS origin, e.g. `https://shop.example.com`. Used in order tracking, invoices and email links. Use the staging origin on staging. |
| `AUTH_SECRET` | Required for login | Generate a value per environment with `openssl rand -hex 32`. Keep it stable across releases and instances. Changing it invalidates existing sessions. |
| `STORAGE_BROWSER_ORIGIN` | Recommended for hosted uploads | Use the same origin as `SUPABASE_URL` to send signed uploads/downloads directly to Supabase. An empty value routes them through the app’s Storage rewrites. Set before the build so the browser security policy permits the origin. |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | Optional | Leave unset to derive `SUPABASE_URL/storage/v1/object/public/product-images`. For a media CDN, use the public base that serves those same object keys. Rebuild after changing it. |
| `COOKIE_SECURE` | Usually leave unset | Production defaults to secure HTTPS cookies. An explicit production value is `true`. The local Docker configuration uses an HTTP-only development override. |
| `SUPABASE_PUBLISHABLE_KEY` | Leave unset | Listed in `.env.example`. The deployed app does not currently read it. If another client later needs one, it is available in Supabase **Settings → API Keys → Publishable keys**. |

### Payments

| Variable | Production value and source |
| --- | --- |
| `RAZORPAY_KEY_ID` | From Razorpay **Live Mode → Accounts & Settings → API Keys → Generate Key** on an activated account. Use Test Mode’s key ID on staging. |
| `RAZORPAY_KEY_SECRET` | Save the secret issued with that key ID. Keep the ID and secret from the same account and mode. |
| `RAZORPAY_WEBHOOK_SECRET` | Generate a separate value with `openssl rand -hex 32`. Enter exactly the same value here and in that environment’s Razorpay webhook configuration. |
| `PAYMENTS_SIMULATOR` | Set `false` on production, including Lightsail. Use Razorpay Test Mode to test the real integration. |
| `PAYMENTS_SIMULATOR_SECRET` | Leave unset on production. For a simulator-only local/demo environment, generate a dedicated random secret, set `PAYMENTS_SIMULATOR=true`, and omit the Razorpay credentials. |

All three `RAZORPAY_*` values are required to open a real gateway checkout. The catalogue and enquiry flows can run before you enable payments. [Razorpay API keys](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/)

### Email and form protection

For receipts, tracking emails, and password resets, verify your sending domain with an SMTP provider, publish the DNS records it supplies, then open its **SMTP credentials** page. Use the transport settings provided for that account.

| Variable | Value and source |
| --- | --- |
| `SMTP_HOST` | SMTP relay hostname from the provider. The mailer skips delivery when this is absent. |
| `SMTP_PORT` | Provider’s port, commonly `587` for STARTTLS or `465` for implicit TLS. |
| `SMTP_SECURE` | `false` for port 587 with STARTTLS, `true` for port 465 with implicit TLS. Match the provider’s settings. |
| `SMTP_USER` | SMTP username from the credentials page. |
| `SMTP_PASSWORD` | SMTP password or SMTP-specific key supplied by the provider. |
| `SMTP_FROM_EMAIL` | Verified sender address, e.g. `orders@example.com`. |
| `SMTP_FROM_NAME` | Display name chosen by VK, e.g. `Lakshmi Wood Carvings`. |
| `ADMIN_NOTIFY_EMAIL` | Monitored VK staff mailbox for new orders and payment exceptions. Recipients saved in VK admin notification settings take precedence. |
| `EMAIL_PROVIDER` | Leave unset. This example-file entry is unused by the current mailer. `SMTP_HOST` enables SMTP delivery. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional. In Cloudflare **Turnstile**, add a widget, allow the site hostname, and copy the public site key. Supply it at build time. |
| `TURNSTILE_SECRET_KEY` | Private secret from the same widget. Configure both Turnstile keys together or leave both unset. [Turnstile widget setup](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/) |

Vercel supplies `VERCEL_ENV` automatically. On Lightsail, systemd sets `NODE_ENV=production`, `HOSTNAME=127.0.0.1`, and `PORT=3000` below. Local Compose and browser-test settings such as `E2E_ADMIN_PASSWORD`, `BASE_URL`, and `MAILPIT_URL` belong to the test harness. Neither hosting path needs AWS access keys to use Supabase.

## 3. Deploy on Vercel

1. Push the intended release to your Git repository, including its Prisma migration directories, and import the repository as a new Vercel project. For a commercial storefront, select a plan that permits commercial use. [Vercel plan guidance](https://vercel.com/docs/plans/hobby)
2. Set **Framework Preset** to **Next.js**, **Root Directory** to the repository root, and **Node.js** to **24.x**. Use `npm ci --include=dev` as the install command and `npm run vercel-build` as the build command. Keep the preset’s output directory. Build tools include Prisma, `tsx`, TypeScript, and Tailwind. The repo’s `vercel.json` requests function region `hnd1`. Check that it suits the chosen Supabase region.
3. Add the environment values from section 2 **before building**. Select **Production** for the live set. Give **Preview** its own staging database, buckets, origin, webhook secret, and test API keys. Every preview using this build command can apply migrations to its configured database. [Vercel environment variables](https://vercel.com/docs/environment-variables)
4. Deploy. Read the build log for Prisma migration status, catalogue import and media upload, then successful Next.js compilation. On a fresh project the media import can take time. If the build times out during initial import, run the same migration and import from a trusted full checkout with that target’s environment, then redeploy. Completed import markers are reused.
5. Under **Settings → Domains**, add your store hostname. At your DNS provider enter the exact records Vercel displays. Wait for domain verification and HTTPS. Set `SITE_URL` to that origin and redeploy if the value changed. Use a stable staging hostname for Test Mode webhooks and permit Razorpay to reach that endpoint through any preview protection. Continue to section 5. [Vercel domain setup](https://vercel.com/docs/domains/working-with-domains/add-domain)

## 4. Deploy on AWS Lightsail

This path uses an **Ubuntu LTS, OS-only Lightsail instance**, Node.js 24, systemd, and Caddy for HTTPS. Supabase stays external. The repository’s Compose configuration points to local Supabase, a test mail server, and the payment simulator. The steps below build from a full checkout and run Next.js standalone output.

### Create the instance and route the domain

1. In **Lightsail → Create instance**, choose a region near your Supabase project, Linux/Unix, an Ubuntu LTS OS-only image, and a bundle with public IPv4 and enough RAM and disk for a Next.js production build and catalogue assets. Save the SSH key and connect as `ubuntu`. [Create a Lightsail instance](https://docs.aws.amazon.com/lightsail/latest/userguide/how-to-create-amazon-lightsail-instance-virtual-private-server-vps.html)
2. Create a **static IPv4 address** in Lightsail Networking and attach it to the instance. At your domain’s DNS provider, add an `A` record for the store hostname pointing to that address. Publish an `AAAA` record only if IPv6 also routes to the instance. [Lightsail static IP](https://docs.aws.amazon.com/lightsail/latest/userguide/lightsail-create-static-ip.html)
3. Allow public TCP **80** and **443** in the Lightsail firewall and any Ubuntu firewall. Restrict SSH **22** to your administration source. Port `3000` stays on loopback. The server needs outbound access to Supabase Postgres on `6543` and `5432`, HTTPS for Storage and Razorpay, and the SMTP port you selected. [Lightsail firewall](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-firewall-and-port-mappings-in-amazon-lightsail.html)
4. On the instance, provision Git, OpenSSL, CA certificates, Node.js **24.x** with npm, and Caddy with its systemd service. Use a Node executable accessible to the service account. Verify with `git --version`, `node --version`, `npm --version`, `command -v node`, and `caddy version`. Use the Node path reported here in the service unit below. [Node.js downloads](https://nodejs.org/en/download) · [Caddy installation](https://caddyserver.com/docs/install)

### Prepare a release and its configuration

Run these examples in Bash as `ubuntu`. Give that user read access to the Git repository, such as a read-only deploy key for a private repository. Replace `YOUR_GIT_URL` and `YOUR_RELEASE_TAG_OR_COMMIT` before running the commands.

```bash
sudo install -d -o ubuntu -g ubuntu -m 0750 /srv/vk-web /srv/vk-web/releases
sudo install -d -o root -g ubuntu -m 0750 /etc/vk-web
# First setup only. Preserve this file on subsequent releases.
sudo install -o root -g ubuntu -m 0640 /dev/null /etc/vk-web/app.env
sudoedit /etc/vk-web/app.env
```

Fill the file from section 2. Set `SITE_URL` to the HTTPS domain and `PAYMENTS_SIMULATOR=false`. Keeping this file outside the checkout also prevents `.env.local` from accidentally supplying development credentials. Use a fresh release directory for each build so the running server can keep serving its existing static files during compilation.

```bash
set -e
VK_RELEASE="/srv/vk-web/releases/$(date -u +%Y%m%dT%H%M%SZ)"
git clone YOUR_GIT_URL "$VK_RELEASE"
cd "$VK_RELEASE"
git checkout --detach YOUR_RELEASE_TAG_OR_COMMIT
npm ci --include=dev

# Supply the same environment to migrations, the media importer, and the Next.js build.
node --env-file=/etc/vk-web/app.env node_modules/prisma/build/index.js migrate deploy
node --env-file=/etc/vk-web/app.env --conditions=react-server --import=tsx scripts/import-catalogue.ts
node --env-file=/etc/vk-web/app.env node_modules/next/dist/bin/next build

# Next.js standalone output needs the static assets alongside server.js.
mkdir -p .next/standalone/.next
cp -a .next/static .next/standalone/.next/
cp -a public .next/standalone/
test -f .next/standalone/server.js
test -f .next/standalone/public/brand/og.jpg
ln -sfnT "$VK_RELEASE" /srv/vk-web/current
```

The build uses the lockfile and the same migration/import/build sequence as Vercel. `NEXT_PUBLIC_*`, the media origin, and Storage rewrites are resolved during the build. Rebuild the release after changing these values. [Next.js standalone deployment](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)

### Start the service and enable HTTPS

Create `/etc/systemd/system/vk-web.service` using `sudoedit`. Replace `/usr/bin/node` if `command -v node` returned a different absolute path.

```ini
[Unit]
Description=VK Web storefront
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ubuntu
Group=ubuntu
WorkingDirectory=/srv/vk-web/current/.next/standalone
Environment=NODE_ENV=production
Environment=HOSTNAME=127.0.0.1
Environment=PORT=3000
ExecStart=/usr/bin/node --env-file=/etc/vk-web/app.env server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now vk-web
curl --fail http://127.0.0.1:3000/api/health
```

In `/etc/caddy/Caddyfile`, configure the following site block using your actual hostname. On a shared server, retain any other site blocks. DNS must already point to the instance and ports 80/443 must be reachable for automatic HTTPS. [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https)

```caddyfile
shop.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
curl --fail https://shop.example.com/api/health
```

## 5. Create the first admin

Run this **once after migrations**, from a trusted Bash terminal in the release checkout with Node.js and project dependencies available. On Lightsail, use the release directory and `/etc/vk-web/app.env`. For Vercel, use a trusted local checkout of the same revision and a private env file containing the target `DATABASE_URL`. If the checkout is fresh, run `npm ci --include=dev` there first so the staff CLI and generated Prisma client are available. Use the intended production operator’s actual name, email, valid Indian mobile number, and a generated password. The hidden prompt keeps the password out of shell history. Run on a trusted machine since the CLI receives it as an argument.

```bash
VK_ENV_FILE=/etc/vk-web/app.env  # For Vercel, substitute your private local env file path.
read -r -s -p 'Initial VK admin password: ' VK_ADMIN_PASSWORD
printf '\n'
node --env-file="$VK_ENV_FILE" --import=tsx scripts/staff.ts \
  --name 'Store Admin' --phone 'YOUR_10_DIGIT_MOBILE' \
  --email 'admin@example.com' --role ADMIN --password "$VK_ADMIN_PASSWORD"
unset VK_ADMIN_PASSWORD
```

Sign in at `/staff/login`, open `/admin`, and review shop settings, seller and GST details, shipping, prices, stock, and notification recipients. The catalogue import and admin creation are separate operations. The first staff account uses VK’s `users` table.

## 6. Connect and test Razorpay

1. On **staging**, configure the Test Mode API pair, a staging webhook secret, and `PAYMENTS_SIMULATOR=false`. In the matching Razorpay dashboard mode, enable **automatic capture**. [Razorpay capture settings](https://razorpay.com/docs/payments/payments/capture-settings/)
2. Under **Accounts & Settings → Webhooks**, add `https://YOUR-STAGING-DOMAIN/api/webhooks/razorpay`. Enter the staging webhook secret and select `payment.captured`, `order.paid`, and `payment.failed`. Set a monitored alert email. Razorpay needs a publicly reachable HTTPS endpoint and the original signed request body. [Razorpay webhook setup](https://razorpay.com/docs/webhooks/setup-edit-payments/)
3. Buy a fixed-price furnished item using Razorpay Test Mode. Expect **Checking your payment** if the browser returns first. Confirm that Razorpay shows **Captured**, the webhook delivery succeeds, and VK admin shows the same payment ID and INR amount, a confirmed order and one stock deduction. Check the customer’s invoice link and receipt email. Try a cancelled checkout and verify stock is released. To test a refund, issue it in Razorpay first, then use **Mark refunded** in VK admin.
4. For launch, repeat the setup in **Live Mode** with the production hostname, API pair and a fresh webhook secret. Apply the environment changes to the production release. Reconcile the first live capture with its VK order. A production host change also requires updating `SITE_URL`, the webhook destination and the Turnstile hostname if enabled.

## 7. Verify, update and recover

| Check | Expected result or first place to look |
| --- | --- |
| `GET /api/health` | Returns `{"status":"ok"}`. This checks HTTP availability. Open a catalogue page and an admin order to exercise database access. |
| Public and private Storage | A catalogue photo loads from `product-images`. Upload a test PDF via the custom order form on staging, then open it through an authorized link. If large uploads fail, check `STORAGE_BROWSER_ORIGIN`, rebuild, and check bucket limits. |
| Login and email | Staff login survives a refresh over HTTPS. Send a staging receipt or password reset. In VK admin, check the email log, sender verification, and that links begin with the correct `SITE_URL`. |
| Build fails during migration or import | Check the two connection strings, encoded password, pooler ports and target project. For media errors verify the public bucket, server key and `tests/seed-images/` in the release checkout. |
| Checkout stays pending | Look up the payment in the matching Razorpay mode. Check capture status and webhook delivery. A `401` from VK points to signature or secret mismatch. Correct the endpoint or secret and retry delivery for the original event before asking the customer to pay again. |
| Lightsail returns 502 or certificate errors | Run `systemctl status vk-web caddy`, `journalctl -u vk-web -n 100` and `journalctl -u caddy -n 100`. Test loopback health first, then DNS and public ports. On Vercel, use the deployment build log and runtime logs. |

**For later releases**, verify in staging first. Vercel builds the production branch with `npm run vercel-build`. On Lightsail repeat the fresh release build, switch `current`, then run `sudo systemctl restart vk-web` and check both health URLs. Keep the previous successful release until the new one is verified. Bake updated public variables into the build. A Lightsail restart picks up server-only credential changes from `app.env`.

**For an existing store upgrading the payment code**, the release includes `20261206000000_checkout_reservations`. Arrange a maintenance window for checkout and inventory-changing order operations across migration and rollout so old application instances cannot write stale reservations after the backfill. Confirm the migration appears in the deploy log. Use production migrations for releases; the repository’s end-to-end test script resets a local database.

**For rollback**, first establish that the previous application supports the current database schema and payment reservations. Redeploy a compatible release on Vercel or repoint `current` to its release directory on Lightsail and restart. An application rollback leaves Supabase data and migrations in place. For a schema incompatibility, keep checkout paused and deploy a corrective migration before resuming traffic. Maintain recovery copies for both PostgreSQL and the Storage objects themselves.
