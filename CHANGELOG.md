# Changelog

## 0.1.0-alpha.4 - 2026-12-06

Both public packages now ship the same version.

### Changes

- `@nuxt-ui-genui/vue@0.1.0-alpha.4` has the same runtime as alpha.3. Its package metadata now includes the repository field required for npm provenance.
- `@nuxt-ui-genui/nuxt@0.1.0-alpha.4` pins `@nuxt-ui-genui/vue@0.1.0-alpha.4` and includes the dev-diagnostics gate fix. The unresolved-reference panel is shown only after streaming finishes, so transient partial parses no longer flash an error overlay during a response.
- Publishing is automated through `.github/workflows/publish.yml`. Publishing a GitHub Release tagged `v<version>` verifies the tag and every workspace version, runs `pnpm verify:release`, then publishes `@nuxt-ui-genui/vue` followed by `@nuxt-ui-genui/nuxt` under the `alpha` tag with provenance. Already-published versions are skipped on retry. `latest` remains a separate controlled step.
- The README demo recording was refreshed against OpenUI Cloud with `google/gemini-3.6-flash-free`: a vendor comparison card with a table, bar chart, and submitted form.

## 0.1.0-alpha.3 - 2026-12-03

Both public packages now ship the same version. No library code changed; this is a packaging and documentation release.

### Changes

- `@nuxt-ui-genui/vue@0.1.0-alpha.3` — same runtime as alpha.1, with the corrected install/dist-tag guidance in the shipped README.
- `@nuxt-ui-genui/nuxt@0.1.0-alpha.3` — pins `@nuxt-ui-genui/vue@0.1.0-alpha.3` (exact version, no `workspace:` specifier) so the pair installs in lockstep, and ships the corrected README.
- `latest` is repointed at these versions after publish. It cannot be deleted: npm rejects `DELETE .../dist-tags/latest` with `400 Bad Request`. Install from `@alpha`.

## 0.1.0-alpha.2 - 2026-12-03

`@nuxt-ui-genui/nuxt` only; `@nuxt-ui-genui/vue` stays at `0.1.0-alpha.1`.

### Fixes

- Ship a real version for the inter-package dependency. `@nuxt-ui-genui/nuxt@0.1.0-alpha.1` was published with `"@nuxt-ui-genui/vue": "workspace:*"` in `dependencies`; npm does not rewrite the pnpm workspace protocol, so every external install failed. The manifest now pins `0.1.0-alpha.1`.
- `scripts/verify-packages.mjs` fails when a published dependency (`dependencies`, `optionalDependencies`, `peerDependencies`) still uses a `workspace:` specifier, so the regression cannot ship again. `devDependencies` stay exempt.

### Verification

- Both packages installed from the public registry into fresh consumer apps and rendered a streamed/static OpenUI program in the browser: a Vite + Vue 3 app with custom renderers (`@nuxt-ui-genui/vue`), and a Nuxt 4 + Nuxt UI app using the module and built-in SFCs (`@nuxt-ui-genui/nuxt`). Zero console errors in both.

### Docs

- Correct the dist-tag guidance. npm requires a `latest` dist-tag and rejects deleting it (`400 Bad Request`), so the fix for a stale or broken `latest` is `npm dist-tag add <pkg>@<version> latest`, not `npm dist-tag rm`. `alpha` remains the only supported install pointer.

## 0.1.0-alpha.1 - 2026-11-22

First alpha release. API is unstable; publish under the `alpha` npm tag only.

### Features

- Selectable playground provider: `GENAI_PROVIDER=mock`, `GENAI_PROVIDER=openai-compatible`, or `GENAI_PROVIDER=openui-cloud`. Existing behavior when the variable is unset is unchanged.
- OpenUI Cloud mode uses the fixed Gateway base URL `https://api.thesys.dev/v1/embed`, requires `THESYS_API_KEY` on the server and an explicit `GENAI_MODEL`, and sends one `cloud: true` OpenUI system prompt per request.
- `/api/provider` reports the active provider and model without exposing credentials; the playground badge shows `openui cloud · <model>`.
- Package tarball and clean-consumer verification scripts, plus a GitHub Actions CI workflow that runs build, typecheck, tests, and release checks without secrets.
- `docs/release.md` compatibility matrix and alpha release checklist; `docs/openui-cloud-smoke.md` manual cloud procedure.

### Fixes

- Account for UTF-8 argument bytes and standalone CR when parsing streams.
- Ship `LICENSE` in all seven published tarballs and narrow the tested Nuxt/Nuxt UI peer floors in `components` and `nuxt`.

### Documentation

- Document provider selection, precedence, the demo-only warning, and the alpha/SSR limitations.
- Record the live OpenUI Cloud verification with `google/gemini-3.1-flash-lite-free` in the release notes.
