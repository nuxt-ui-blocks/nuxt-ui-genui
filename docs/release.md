# Release: compatibility matrix and alpha checklist

This is an **alpha — not stable**. `@nuxt-ui-genui/vue` and `@nuxt-ui-genui/nuxt` are the first public-facing packages, published under the `alpha` tag; the API is unstable. Current alpha tag: `vue@0.1.0-alpha.4`, `nuxt@0.1.0-alpha.4`. Those two are the **only** published packages — everything else (`core`, `components`, `chat`, `chat-ui`, `server`) is an unpublished workspace layer bundled into them. Always publish with `--tag alpha`, never `--tag latest`. npm requires a `latest` dist-tag to exist and rejects deleting it (`400 Bad Request`), so a `latest` tag will exist; it must never be the install path people are told to use. `alpha` is the only supported pointer. GitHub Releases publish the `alpha` tag automatically through `.github/workflows/publish.yml`, which also moves `latest` to the released version so a plain `npm install` never lands on an old build.

## Compatibility matrix

| Dependency | Minimum | Verified by |
| --- | --- | --- |
| Node.js | >=20.19 | CI matrix (20.19.0, 22.x); verified locally on the same ranges. |
| pnpm | 9+ | Lockfile `pnpm-lock.yaml` is version 9.0; CI pins pnpm@9. |
| Nuxt | >=4.1 | Peer floor declared by both public packages (`nuxt >=4.1.0`, optional on `@nuxt-ui-genui/vue`). |
| Nuxt UI | >=4.12 | Peer floor `@nuxt/ui >=4.12.0` on `@nuxt-ui-genui/vue` (optional); all development runs `@nuxt/ui@4.12.0`. |
| Vue | >=3.5 | `vue` peer is `>=3.5.0` on both public packages; development runs 3.5.45. |
| `@openuidev/lang-core` | ^0.4.1 | Installed 0.4.1; a direct dependency of `@nuxt-ui-genui/vue`. |
| `@openuidev/vue-lang` | ^0.4.2 | Installed 0.4.2; a direct dependency of `@nuxt-ui-genui/vue`; pre-1.0 renderer — see SSR limitation. |
| Zod | 4 (`^4.0.0`) | Installed 4.6.7; a direct dependency of `@nuxt-ui-genui/vue`. |

### Peer ranges as declared (published packages only)

| Package | nuxt | @nuxt/ui | vue |
| --- | --- | --- | --- |
| `@nuxt-ui-genui/vue` | >=4.1.0 (optional) | >=4.12.0 (optional) | >=3.5.0 |
| `@nuxt-ui-genui/nuxt` | >=4.1.0 (optional) | – | >=3.5.0 |

## SSR limitation

The Vue OpenUI renderer is pre-1.0 and renders an empty wrapper under `renderToString` — it mounts only client-side. The playground is configured `ssr: false` for this reason; hosts must keep `ssr: false` until SSR is verified upstream.

## Provider verification status

- **Generic OpenAI-compatible gateway: verified.** The default local gateway (`http://127.0.0.1:8317/v1`, with `GENAI_BASE_URL`/`GENAI_API_KEY`) is verified: dev and prod servers answer 200 and a real streaming run renders the full card with no reload.
- **OpenUI Cloud: verified on one model.** The OpenUI Cloud path (`GENAI_PROVIDER=openui-cloud`; gateway base URL `https://api.thesys.dev/v1/embed`, endpoint `POST .../chat/completions`) was exercised against the live gateway with `GENAI_MODEL=google/gemini-3.1-flash-lite-free` on 2026-11-22. The provider badge, `/api/provider`, and a streamed `/api/chat` response were checked in the dev server through chrome-devtools MCP: the dashboard cards and chart rendered, with no console errors or failed requests. The key was loaded by Nitro from a gitignored `.env`; no key value is stored in any repo file. Only this one model and provider path were tested — other models are not claimed as verified. The manual procedure is in [docs/openui-cloud-smoke.md](docs/openui-cloud-smoke.md).
- No other hosted provider is claimed as tested.

## Alpha release checklist (in order)

Set `OPENUI_TELEMETRY_DISABLED=1` before every command in this checklist (PowerShell: `$env:OPENUI_TELEMETRY_DISABLED='1'`).

1. Bump `version` in the two public packages `packages/vue/package.json` and `packages/nuxt/package.json` (currently both `0.1.0-alpha.4`). The five private layers keep a matching version but are never published.
   Keep the inter-package dependency current too: `packages/nuxt` must depend on the published `@nuxt-ui-genui/vue` **version**, never `workspace:*`. npm does not rewrite the pnpm `workspace:` protocol, so a published manifest keeps the raw specifier and every external install of the module fails — that is exactly what broke `@nuxt-ui-genui/nuxt@0.1.0-alpha.1`. `scripts/verify-packages.mjs` now fails on any `workspace:` specifier in `dependencies`, `optionalDependencies`, or `peerDependencies` (`devDependencies` are exempt).
2. Add the release entry to the root `CHANGELOG.md`.
3. `pnpm build` — exit 0.
4. `pnpm verify:release` — `build + verify:packages + verify:consumer`; all steps must exit 0.
5. Mock-mode smoke: start the playground with `GENAI_MOCK=1` (e.g. `GENAI_MOCK=1 OPENUI_TELEMETRY_DISABLED=1 pnpm dev`) — the Operations Center badge reads `mock · deterministic` and one prompt streams a program.
6. Manual cloud smoke: per [docs/openui-cloud-smoke.md](docs/openui-cloud-smoke.md) — user creates the key, sets `apps/playground/.env` (gitignored; key never committed), runs `pnpm dev`, the badge reads `openui cloud · <model>`, and one prompt renders a streamed program. Completed for 0.1.0-alpha.1 with `google/gemini-3.1-flash-lite-free`; repeat when changing models or provider paths.
7. Obtain **explicit approval** from the user before publishing. Publishing needs an interactive npm OTP / web-auth from the user (a prior attempt failed with `npm error code EOTP`); the assistant never reads or logs tokens.
8. Publish through the GitHub Release workflow. Create a GitHub Release whose tag is exactly `v<version>` (for example `v0.1.0-alpha.4`) on the release commit. Publishing the release triggers [`.github/workflows/publish.yml`](../.github/workflows/publish.yml), which:
   - checks the tag against every workspace package version with `scripts/verify-release-version.mjs`;
   - runs `pnpm verify:release`;
   - publishes `@nuxt-ui-genui/vue` first, then `@nuxt-ui-genui/nuxt`, with `--tag alpha --access public --provenance`;
   - skips a package version that is already published, so a retried release is safe.

   You can also run the workflow manually from the Actions tab with the same tag. Confirm with `npm view @nuxt-ui-genui/vue@alpha version` and `npm view @nuxt-ui-genui/nuxt@alpha version`. **Never** use `--tag latest` or omit the tag (omitting it publishes to `latest`). A git tag is optional and only created if the user asks for one.

   Manual fallback (for the first release or when workflow publishing is unavailable): publish ONLY the two public packages from inside each package dir, in this order (nuxt depends on vue):
   1. `cd packages/vue && npm publish --tag alpha --access public --provenance`
   2. `cd packages/nuxt && npm publish --tag alpha --access public --provenance`
9. Keep `latest` harmless. npm **requires** a `latest` dist-tag and returns `400 Bad Request` for any `DELETE .../dist-tags/latest`, so it cannot be removed. The release workflow moves `latest` to the released version after both packages publish, using the same OIDC identity (it needs **Allow npm dist-tag** on both Trusted Publisher configs). If that permission is missing the run fails at the dist-tag step even though publishing succeeded; fix it manually with `npm dist-tag add @nuxt-ui-genui/<pkg>@<version> latest` and use `npm view @nuxt-ui-genui/<pkg> dist-tags --json` to check. Never make `latest` the documented install path: `alpha` is the supported pointer.

## Automated publishing setup (one-time)

The release workflow authenticates with npm Trusted Publishing (OIDC), not a long-lived `NPM_TOKEN`. Configure it **separately for both packages** on npmjs.com:

1. Open the package settings for `@nuxt-ui-genui/vue` and then `@nuxt-ui-genui/nuxt`.
2. Under Trusted Publisher, choose GitHub Actions.
3. Set organization/user `nuxt-ui-blocks`, repository `nuxt-ui-genui`, workflow filename `publish.yml`, and leave the environment empty.
4. Allow direct `npm publish` (not only staged publishing), and turn on **Allow npm dist-tag** so the workflow can move `latest`. The dist-tag permission is separate and off by default; without it the publish steps still succeed but the dist-tag step fails. `npm dist-tag` over OIDC needs npm CLI 11.21.0+ (the workflow installs `npm@^11.21.0`) and Node 22.14.0+.

The workflow needs `contents: read` and `id-token: write`. Provenance also requires the `repository` field in both public manifests; `scripts/verify-release-version.mjs` fails if it is missing. Draft releases do not trigger publishing — publish the GitHub Release when the tag and package versions match.

## Rollback notes

Publishing is approval-gated in step 8 above. To undo a local, unpublished alpha release:

- Revert the version bumps and changelog entry (`git revert` the release commit).
- Restore the lockfile if it changed: `git checkout -- pnpm-lock.yaml`, then `pnpm install`.

To roll back an accidentally published package: unpublish via npm within the unpublish window and delete the local `alpha` tags. All release changes are local commits — nothing was pushed, merged, or published without explicit approval.

### Stale or broken `latest` dist-tag

`latest` cannot be deleted (npm returns `400 Bad Request`). Move it instead:

```sh
npm dist-tag add @nuxt-ui-genui/vue@<good-version> latest
npm dist-tag add @nuxt-ui-genui/nuxt@<good-version> latest
npm view @nuxt-ui-genui/vue dist-tags --json
npm view @nuxt-ui-genui/nuxt dist-tags --json
```

`dist-tag add` is a write operation and needs the user's OTP/web-auth.

## Reminder

**No push, publish, or live OpenUI Cloud request happens without explicit user approval.** This document is a release checklist, not a license to publish.
