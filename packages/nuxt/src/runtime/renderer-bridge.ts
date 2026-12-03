/**
 * Compatibility re-export: the shared renderer bridge now lives in the public
 * `@nuxt-ui-genui/vue` package. Kept here so existing internal imports resolve.
 */
export { cleanDiagnosticNames, useRendererBridge } from '@nuxt-ui-genui/vue'
export type { RendererBridgeProps } from '@nuxt-ui-genui/vue'
