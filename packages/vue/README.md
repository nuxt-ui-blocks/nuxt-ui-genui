# @nuxt-ui-genui/vue

Provider-agnostic generative UI for Vue and Nuxt UI. OpenUI Lang in, allowlisted Nuxt UI components out — no AI SDK or model client required.

> Alpha preview. APIs may change between alpha releases.

## Install

```sh
npm install @nuxt-ui-genui/vue@alpha @nuxt/ui vue zod @openuidev/vue-lang
```

Version `0.1.0-alpha.3` is published under the `alpha` tag; install with `@alpha`. npm requires a `latest` tag to exist and rejects deleting it (`400 Bad Request`), so one exists — never install from `latest`.

## What you get

- `createGenUILibrary` / `createNuxtUILibrary` — serializable component registries.
- Built-in renderers via `@nuxt-ui-genui/vue/sfc`.
- `createGenUIChat` plus `createFetchTransport` with pluggable stream adapters:
  `autoAdapter`, `plainTextAdapter`, `sseAdapter`, `ndjsonAdapter` — or your own
  `GenUIStreamAdapter { parse(response) }`.
- `GenUIRenderer` (render function, client-only upstream OpenUI renderer) and
  `createGenUI()` to register it globally in a plain Vue app.
- Server helpers via `@nuxt-ui-genui/vue/server`.

A transport may be any async iterable of OpenUI Lang text, so LangGraph, Google ADK, Mastra, AG-UI, OpenUI Cloud, the Vercel AI SDK and plain HTTP routes all fit the same interface.
