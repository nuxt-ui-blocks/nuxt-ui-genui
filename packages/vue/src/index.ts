/**
 * `@nuxt-ui-genui/vue` — the public, provider-agnostic generative UI entry.
 *
 * Everything here is plain Vue / OpenUI Lang: no AI SDK, no model client, no
 * cloud account. A host picks a backend by supplying a `GenUITransport` (or by
 * using `createFetchTransport` with a `GenUIStreamAdapter`).
 *
 * Library definitions, the chat client, the stream adapters, the Nuxt-free
 * renderer and the server helpers are all inlined into this package at build
 * time — the private workspace package names are not part of the public API.
 */

// Server-safe core: library specs, prompts, adapters and stream helpers.
export * from '@nuxt-ui-genui/core'

// Serializable component definitions and the library factory.
export * from '@nuxt-ui-genui/components'

// Framework-agnostic chat client and its transports.
export * from '@nuxt-ui-genui/chat'

// Nuxt-free renderer and its shared action / diagnostics bridge.
export { GenUIRenderer } from './GenUIRenderer'
export { bridgeAction } from './action-bridge'
export { createGenUI, type GenUIPluginOptions } from './plugin'
export { default as plugin } from './plugin'
export {
  useRendererBridge,
  cleanDiagnosticNames,
  type RendererBridgeProps
} from './renderer-bridge'
