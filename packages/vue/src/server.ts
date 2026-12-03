/**
 * Server-safe surface of the public Vue library, exposed as
 * `@nuxt-ui-genui/vue/server`.
 *
 * It re-exports the serializable core helpers (library factories, system
 * prompt generation, stream helpers and the common `GenUIStreamAdapter`s)
 * together with the Nitro server helpers (chat handler, tool handler, tool
 * proxy provider). Nothing here imports a Vue component, an SFC or the
 * client-only `@openuidev/vue-lang` renderer, so it is safe to use from a
 * Nitro route or any other server runtime.
 *
 * `GenUIToolSpec` is intentionally taken from `@nuxt-ui-genui/server` (the
 * server-side shape) to avoid colliding with core's prompt-tool type.
 */
export {
  GenUILibraryError,
  defineGenUIComponent,
  placeholderRenderer,
  createGenUILibrary,
  generateGenUISystemPrompt,
  readTextChunks,
  parseSSEChunks,
  parseNDJSONChunks,
  responseTextChunks,
  extractDelta,
  extractChunk,
  parseSSEChunksDetailed,
  parseNDJSONChunksDetailed,
  responseChunks,
  toTextStreamResponse,
  plainTextAdapter,
  sseAdapter,
  ndjsonAdapter,
  autoAdapter
} from '@nuxt-ui-genui/core'
export type {
  GenUILibraryErrorCode,
  GenUIComponentConfig,
  GenUILibraryConfig,
  GenUIPromptOptions,
  GenUIStreamChunk,
  GenUIStreamAdapter,
  GenUILibrary,
  GenUILibraryLike,
  GenUILibrarySpec,
  GenUIComponentGroup
} from '@nuxt-ui-genui/core'
export * from '@nuxt-ui-genui/server'
