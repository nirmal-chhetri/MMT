# Deploy MMT on Cloudflare Pages

MMT publishes a static site from GitHub. Cloudflare serves the generated files over HTTPS. File processing stays in the browser. A complete local checkout still works without a network connection.

The Cloudflare Pages project is `mmt`. Its public address is [https://mmt-tools.pages.dev](https://mmt-tools.pages.dev/). For routine releases from `main`, use the existing project and follow [Ongoing releases](#ongoing-releases).

## Before connecting GitHub

1. Review the release changes. The release commit must include `scripts/verify-seo.mjs`, `scripts/lib/tool-examples.mjs`, the updated build scripts, tests and regenerated catalog and shards.
2. Push the release branch, review its diff, and wait for the GitHub **MMT CI** checks. Merge the approved version into `main`. Record the commit ID. Confirm that `scripts/build.mjs` on GitHub reads `MMT_PUBLIC_URL`.
3. Use the [Cloudflare dashboard](https://dash.cloudflare.com/) with two-factor authentication. In **Workers & Pages**, choose **Create application**, continue to **Pages**, then **Import an existing Git repository**. Authorize the GitHub integration for `nirmal-chhetri/MMT` only. See [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/).

## Build settings

| Setting | Value |
| --- | --- |
| Project name | An available name you intend to keep |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank for the repository root |
| Build output directory | `dist` |
| Environment variable for both environments | `NODE_VERSION=24` |
| Production public URL | `MMT_PUBLIC_URL` set to the exact final HTTPS origin after the first smoke test |
| Preview public URL | Leave `MMT_PUBLIC_URL` unset |

Use this single build command in Pages. A failed check stops publication.

```sh
node scripts/build.mjs && node scripts/validate-catalog.mjs --require-dist --strict-ranks && node scripts/verify-seo.mjs
```

The existing bundled workers ship in Git. The static site build requires no database, payment account, private token, server process or package installation. Never publish the repository root. See [build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) and [Node version selection](https://developers.cloudflare.com/pages/configuration/build-image/).

## First deployment and public launch

1. Deploy once with the public URL unset. This creates a reachable, unindexed build with reserved placeholder canonical URLs. Anyone with the URL can view it. Keep sensitive material out of the project.
2. Open the project’s stable address from the Cloudflare dashboard. Test search, a PDF tool, an image tool and a direct tool link on a phone. The stable address is different from a preview link containing a deployment hash.
3. Choose the permanent origin. Use the assigned HTTPS project URL if launching for free. If using a domain you own, add it through **Custom domains**, follow the [DNS instructions](https://developers.cloudflare.com/pages/configuration/custom-domains/) and wait for HTTPS to work. Preserve existing mail and DNS records.
4. In the **Production** environment only, set `MMT_PUBLIC_URL` to that exact origin including `https://`. Redeploy the approved commit. A change to an environment variable requires a new build. Never use a branch URL, a localhost address, a sample domain or a hostname belonging to another site.
5. When using a custom domain, [redirect the stable pages.dev address](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/) to it, preserving paths and query strings. Choose one canonical hostname.

## Release checks

- Verify the deployed commit matches the reviewed GitHub commit. Confirm the homepage, `/categories/pdf/` and `/tools/pdf-merge/` return HTTP 200 on HTTPS and have the expected canonical links.
- Confirm the final production pages have neither a robots noindex tag nor an X-Robots-Tag noindex header. [Preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/) should remain unindexed.
- Check `/robots.txt` and `/sitemap.xml` for the exact production origin. An invented tool URL must return HTTP 404. Verify [security headers](https://developers.cloudflare.com/pages/configuration/headers/) including the content security policy.
- With a tool open and ready, disconnect the network and run a synthetic example. For Merge PDF, combine two sample PDFs, save and check page order. Inspect the browser network panel for unexpected requests.
- Follow the [search launch checklist](seo.md) and submit the production sitemap after the domain is stable.

## Ongoing releases

After a merge to `main`, open **Workers & Pages → mmt → Deployments**. Check that the production commit matches the latest commit on GitHub. Open **Details** and confirm that the catalog and SEO checks passed for the production URL.

If a push does not start a build, check **GitHub Settings → Applications → Installed GitHub Apps → Cloudflare Workers and Pages → Configure**. Under **Only select repositories**, make sure `nirmal-chhetri/MMT` is listed. Preserve any other selections. In Pages, confirm the repository, production branch and automatic deployments under **Settings → Build**. See [Cloudflare’s Git troubleshooting guide](https://developers.cloudflare.com/pages/configuration/git-integration/troubleshooting/) if the connection warning persists.

Use pull requests, require passing GitHub checks before merging to main, and test each Pages preview. Git integration deploys independently of GitHub Actions. Protect the production branch against direct pushes if available. For a broken release, [roll back in Pages](https://developers.cloudflare.com/pages/configuration/rollbacks/) to a known-good production deployment for the same domain, then correct the source on GitHub before the next deployment.

## AdSense launch

The exact production origin `https://mmt-tools.pages.dev` already publishes
the owner's public verification ID in `ads.txt` and the homepage AdSense
meta tag. Choose either method in AdSense. The fallback in `scripts/build.mjs`
cannot activate ads. An explicit publisher ID overrides it. To remove all
verification on this origin, remove the fallback and unset the publisher ID.

Use Cloudflare Pages **production** variables only. Keep the existing HTTPS
`MMT_PUBLIC_URL` unless the public domain changes. Leave preview variables unset.

1. Create an [AdSense account](https://www.google.com/adsense/start/), complete
   account details and add the public hostname under Sites. Confirm Google accepts
   the hostname before changing any DNS or canonical URLs.
2. For [site review](https://support.google.com/adsense/answer/7584263), choose
   the ads.txt method. Set only `MMT_ADSENSE_PUB_ID` to the public publisher
   ID (pub- followed by 16 digits). Rebuild and deploy. Check that /ads.txt
   returns Google's exact seller line and no ads.js is loaded. Verify and request review.
3. For Search Console, use `MMT_GOOGLE_SITE_VERIFICATION` for the HTML tag's
   content value if needed. After deployment verify ownership and submit
   /sitemap.xml once. Keep existing index submissions. Track indexing separately from ad approval.
4. Once the site is Ready, leave Auto ads off. Create a fixed 250 × 250 display
   unit. Configure a [Google-certified CMP](https://support.google.com/adsense/answer/13554116)
   with a standalone HTTPS script that installs the TCF API before ads.js runs.
   Enable a persistent privacy choices control and configure applicable regional
   opt-outs. Check the provider's additional CSP requirements and privacy disclosures.
5. Set `MMT_ADSENSE_SLOT` to the 10-digit data-ad-slot value and
   `MMT_CMP_SCRIPT_URL` to that script URL together. Rebuild and deploy.
   The directory and nine categories each have one manual unit. Tool and policy
   pages must have no ad or CMP scripts.
6. In a fresh browser profile check desktop and narrow mobile layouts, CMP
   controls, console CSP errors, network requests and AdSense reporting. Test
   refusal, withdrawal and Global Privacy Control. Where GDPR applies the
   loader checks purpose 1 and Google vendor 755 consent. Where the CMP
   reports GDPR does not apply, configure any other restrictions in the CMP
   and ad account. Never click your own ads. A missing TCF API blocks ad loading.

To stop serving, unset the slot and CMP URL and redeploy. Keep the publisher ID
for verification or remove it as well to drop ads.txt.

## Self-host with Docker

Build and serve the static site locally or on your own server with zero runtime dependencies and strict zero-network CSP headers (`docker/nginx.conf`):

```sh
docker build -t mmt-tools .
docker run --rm -p 8080:8080 mmt-tools
```

Open `http://127.0.0.1:8080/` in your browser. The default build uses `https://mmt.invalid` (`noindex`) for safe private self-hosting. For a public self-hosted origin, pass `--build-arg MMT_PUBLIC_URL=https://tools.example` during `docker build`. The container runs unprivileged on port `8080` and serves all 1,162 tools offline after load.
