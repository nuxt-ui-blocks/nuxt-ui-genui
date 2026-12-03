# @nuxt-ui-genui

Generative UI for Nuxt 4. Your model returns [OpenUI Lang](https://www.openui.com/docs/openui-lang/overview); this library renders it as allowlisted [Nuxt UI](https://ui.nuxt.com/) components such as cards, charts, tables, forms, and dialogs while the response streams in.

What you get:

- A strict component allowlist: the model picks from defined components, never raw JavaScript or Vue templates.
- A framework-agnostic chat client that speaks plain OpenUI Lang text over any HTTP endpoint or transport.
- First-class stream adapters (`plainText`, `sse`, `ndjson`, `auto`) plus a `GenUIStreamAdapter` seam for any backend protocol — plain HTTP, LangGraph, AG-UI, OpenUI Cloud, or the Vercel AI SDK.
- A reference "AI Operations Center" playground with live and deterministic modes.

The published surface is exactly two packages: `@nuxt-ui-genui/vue` (Vue 3 / Nuxt UI, any framework) and `@nuxt-ui-genui/nuxt` (Nuxt module + `<NuxtGenUI>`). Everything else is bundled into those two.

> **Alpha preview.** `@nuxt-ui-genui/vue` and `@nuxt-ui-genui/nuxt` are published under the **`alpha` tag**; install with `@alpha`. Current alpha: `vue@0.1.0-alpha.3`, `nuxt@0.1.0-alpha.3`. Never publish with `--tag latest`. npm requires a `latest` tag to exist and rejects any attempt to delete it (`400 Bad Request`), so one exists; keep it pinned to the newest good version and treat `alpha` as the only stable pointer. The API is unstable. This project targets **Nuxt 4 + Nuxt UI 4 only** and is built on the pre-1.0 `@openuidev/vue-lang` 0.4.x renderer. See the [release guide](docs/release.md) for the compatibility matrix and the alpha release checklist. The playground chat route is demo-only — no auth, authorization, rate limiting, or production middleware.

Verified for this alpha: `pnpm build`, `pnpm typecheck`, `pnpm test`, and `pnpm verify:release` pass, and both the dev server and the built production server were smoke-tested in a browser (streamed full card render, plain-text `/api/chat`, generated form submit to `/api/operations`, no console errors).

## How it works

1. Your library definition becomes a system prompt describing every allowed component and its props.
2. The user sends a message to your backend (`POST /api/chat` in the playground).
3. The backend calls a model, which responds with OpenUI Lang text (optionally after running server-authorized tools).
4. `@nuxt-ui-genui/vue` reads that response as plain text chunks via the selected stream adapter.
5. `<NuxtGenUI>` parses the program and renders each node with the matching Nuxt UI SFC as tokens arrive.

```
User prompt → /api/chat → model → OpenUI Lang text → chat client → renderer → Nuxt UI components
```

## Quick start

### Prerequisites

- Node.js 20.19+ (or 22.12+)
- pnpm 9+
- A Nuxt 4 app with Nuxt UI 4

Use the published alpha in your app:

```bash
npm install @nuxt-ui-genui/vue@alpha @nuxt-ui-genui/nuxt@alpha @nuxt/ui vue zod @openuidev/vue-lang
```

The `@alpha` suffix is required: `alpha` is the supported dist-tag. A `latest` tag also exists because npm requires one (it rejects deleting it with `400 Bad Request`), so never install from `latest` or omit the tag. With pnpm: `pnpm add @nuxt-ui-genui/vue@alpha @nuxt-ui-genui/nuxt@alpha @nuxt/ui zod @openuidev/vue-lang`.

To work from source instead:

```bash
git clone https://github.com/nuxt-ui-blocks/nuxt-ui-genui.git
cd nuxt-ui-genui
OPENUI_TELEMETRY_DISABLED=1 pnpm install --frozen-lockfile
pnpm build
pnpm dev
```

`pnpm dev` builds the packages and starts the playground at http://localhost:3000. Set `OPENUI_TELEMETRY_DISABLED=1` for all repo commands to silence lang-core install telemetry.

### Use the renderer in Nuxt

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt-ui-genui/nuxt', '@nuxt/ui']
})
```

```vue
<script setup lang="ts">
import { createNuxtUILibrary } from '@nuxt-ui-genui/vue'
import * as sfc from '@nuxt-ui-genui/vue/sfc'

const library = createNuxtUILibrary({ ...sfc })
</script>

<template>
  <NuxtGenUI
    :library="library"
    :response="program"
    :is-streaming="streaming"
    @action="onAction"
  />
</template>
```

The route behind `program` can answer with plain text, SSE, or NDJSON; the `auto` stream adapter reads all three from the response content type. Pass a different adapter to `createFetchTransport({ adapter })` when needed, or supply a custom `GenUIStreamAdapter`. Add `?format=ui-stream` to the playground route if you need the Vercel AI SDK UI-message-stream protocol instead.

### Plain Vue 3 hosts

Nuxt UI renderers need a Nuxt build. For a plain Vue SPA, Laravel + Inertia, or similar, register the client-only global component and supply your own renderers:

```ts
import { createApp } from 'vue'
import { createGenUI, createNuxtUILibrary } from '@nuxt-ui-genui/vue'
import MyCard from './MyCard.vue'

const library = createNuxtUILibrary({ renderers: { Card: MyCard } })
createApp(App).use(createGenUI()).mount('#app')
```

```vue
<GenUIRenderer :library="library" :response="program" @action="onAction" />
```

## Packages

Only two packages are published; all shared layers are bundled into them and kept private in the workspace.

| Package | Purpose |
| --- | --- |
| `@nuxt-ui-genui/vue` | The whole framework for Vue 3 and Nuxt UI: server-safe library creation, Zod 4 schemas, system prompts, 71 built-in component definitions, compiled Vue SFC renderers (`/sfc`), the chat client, stream adapters (`plainText`/`sse`/`ndjson`/`auto` + `GenUIStreamAdapter`), the plain-Vue `GenUIRenderer` + `createGenUI()` plugin, and server helpers (`/server`). No AI SDK dependency. |
| `@nuxt-ui-genui/nuxt` | Nuxt module with the auto-imported `<NuxtGenUI>`, plus a `/vue-plugin` compatibility entry. Depends on `@nuxt-ui-genui/vue`. |
| `apps/playground` | Reference AI Operations Center with live and deterministic modes (private; not published). |

Bundled, unpublished workspace layers: `core`, `components`, `chat`, `chat-ui`, `server`. There is no published `@nuxt-ui-genui/ai-sdk`; the playground demonstrates the Vercel AI SDK as an **optional demo transport** in `apps/playground/server/utils/ai-sdk-transport.ts`, never as a framework dependency.

## Component catalog

The model-facing allowlist has 71 definitions. Full contracts live in [the expanded components guide](docs/nuxt-ui-expanded-components.md) and [the full-parity design note](docs/superpowers/specs/2026-11-11-nuxt-genui-full-parity-design.md).

| Category | Examples |
| --- | --- |
| Content and layout | Card, Stats, StatsCard, TextContent, Accordion, Tabs, Timeline, Stepper, Tree, Carousel, ScrollArea, Splitter |
| Data and charts | DataTable, Table, Chart, Pagination, Breadcrumb, NavigationMenu |
| Forms | Form, Input, Textarea, InputNumber, Select, SelectMenu, InputMenu, Checkbox, CheckboxGroup, RadioGroup, Switch, Slider, PinInput, InputTags, ColorPicker, InputDate, InputTime, FileUpload |
| Feedback and overlays | Alert, Badge, Banner, Progress, ProgressGroup, Skeleton, Empty, Toast, Modal, Slideover, Popover, Drawer, CommandPalette, DropdownMenu, ContextMenu |
| Chat display | ChatPalette, ChatMessage, ChatMessages, ChatReasoning, ChatShimmer, ChatTool (display-only; the host owns the input) |
| Actions | Button, Buttons; action plans are forwarded to the host, and URL opening is handled by `<NuxtGenUI>` |

App chrome (sidebar, header, footer, auth, editors, theme controls) is intentionally host-owned and not model-facing.

## Live and deterministic demo

The playground is live by default. Configure it in `apps/playground/.env` (gitignored):

| Variable | Default | Meaning |
| --- | --- | --- |
| `GENAI_PROVIDER` | unset | Provider selection: `mock`, `openai-compatible`, or `openui-cloud`. Unset keeps the legacy behavior below. |
| `GENAI_API_KEY` | none | API key for the OpenAI-compatible endpoint. `THESYS_API_KEY` is used only as a fallback value. |
| `GENAI_BASE_URL` | `http://127.0.0.1:8317/v1` | OpenAI-compatible gateway. A Thesys endpoint is never assumed. |
| `GENAI_MODEL` | `gemini-3.5-flash-lite` | Model name sent to the gateway. For `openui-cloud`, `GENAI_MODEL` is required and uses `{provider}/{model}` ids (for example `openai/gpt-5`); no default is assumed. |
| `GENAI_MOCK` | unset | Set to `1` to stream fixed, deterministic programs with no network calls. |
| `THESYS_API_KEY` | none | Server-only OpenUI Cloud key for `GENAI_PROVIDER=openui-cloud`. Never sent to the browser. |

An explicit `GENAI_PROVIDER` overrides legacy `GENAI_MOCK`/`GENAI_LIVE`; with no provider variable, legacy behavior is unchanged. With no key and no mock, `/api/chat` returns 503 instead of silently serving demo data. The UI badge shows `live · <model>`, `mock · deterministic`, or `not configured`; with OpenUI Cloud configured it shows `openui cloud · <model>`. Only a generic local OpenAI-compatible gateway has been verified; hosted providers are not claimed as tested. See the [OpenUI Cloud smoke guide](docs/openui-cloud-smoke.md) for the optional manual check.

> **Demo only:** the playground chat route is a demo, not a production template — no auth, authorization, rate limiting, or production middleware.

## Integrating a backend

The published packages do not import any AI SDK. Point the chat client at a route that returns OpenUI Lang text:

```ts
import { createGenUIChat } from '@nuxt-ui-genui/vue'

const chat = createGenUIChat({ api: '/api/chat' })
chat.sendMessage({ text: 'show me the Q4 KPIs' })
```

`createFetchTransport` picks a stream adapter from the response content type by default (`auto`). Choose one explicitly or plug in your own:

```ts
import { createGenUIChat, createFetchTransport, sseAdapter, type GenUIStreamAdapter } from '@nuxt-ui-genui/vue'

const chat = createGenUIChat({
  transport: createFetchTransport({ api: '/api/chat', adapter: sseAdapter })
})

// Any protocol — LangGraph, AG-UI, OpenUI Cloud, the Vercel AI SDK — becomes
// OpenUI Lang by implementing one method:
const custom: GenUIStreamAdapter = {
  async *parse(response) {
    for await (const chunk of myBackendStream(response)) yield chunk
  }
}
```

Or skip HTTP entirely and hand `createGenUIChat` any async iterable of text, so LangGraph, Google ADK, Mastra, AG-UI, or a plain route can be the backend:

```ts
import { createGenUIChat, type GenUITransport } from '@nuxt-ui-genui/vue'

const transport: GenUITransport = async ({ messages, signal }) => {
  const run = await myAgent.stream(messages, { signal })
  for await (const chunk of run) yield chunk
}

const chat = createGenUIChat({ transport })
```

If you already use the Vercel AI SDK, the playground includes a self-contained **demo transport** (`apps/playground/server/utils/ai-sdk-transport.ts`) that turns an AI SDK UI-message stream into OpenUI Lang. Copy it into your own app if needed; it is deliberately not part of the published framework, so the two public packages stay AI-SDK-free. Nuxt UI chat components are typed against the AI SDK's `UIMessage`; `GenUIMessage` mirrors that shape, so a host crosses that one boundary with a cast.

## Host responsibilities and limits

- **Client-only:** the Vue OpenUI renderer is pre-1.0 and renders an empty wrapper under `renderToString`. Keep `ssr: false` until upstream supports SSR.
- **Actions:** buttons forward action plans to your host handler. Privileged or business actions must be authorized on the server.
- **Forms:** a form submits only the fields that are its children at submit time. Field renaming mid-stream is handled by the field hook.
- **Uploads:** supply `provideGenUIUploader({ upload })` to enable model-facing file fields; otherwise they render disabled. File contents do not reach the model.
- **Markdown:** model-authored markdown is sanitized in the browser and fails closed to escaped HTML without a DOM.
- **No dynamic code:** generated content stays inside the component allowlist. JavaScript and Vue templates are never evaluated.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Install workspace dependencies. |
| `pnpm build` | Build every package and the playground. |
| `pnpm build:packages` | Build only `packages/*`. |
| `pnpm typecheck` | Typecheck all workspace projects. |
| `pnpm test` | Build packages, then run all tests. |
| `pnpm dev` | Build packages, then start the playground. |
| `pnpm verify:release` | Build, audit both tarball manifests (`verify:packages`), then install them in a clean consumer and check exports (`verify:consumer`). |

A fresh checkout needs `pnpm install` and `pnpm build` before `pnpm typecheck` or `pnpm test`, because workspace consumers import built `dist` output.

## Learn more

- [OpenUI Lang overview](https://www.openui.com/docs/openui-lang/overview)
- [Expanded component contracts](docs/nuxt-ui-expanded-components.md)
- [Full-parity design note](docs/superpowers/specs/2026-11-11-nuxt-genui-full-parity-design.md)
- [SP1 design note](docs/superpowers/specs/2026-11-08-nuxt-genui-sp1-design.md)

## License

[MIT](LICENSE)
