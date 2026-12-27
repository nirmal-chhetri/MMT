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
