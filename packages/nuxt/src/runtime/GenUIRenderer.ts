/**
 * Compatibility re-export: the plain-Vue renderer now lives in the public
 * `@nuxt-ui-genui/vue` package. Kept here so `@nuxt-ui-genui/nuxt/runtime` and
 * the Nuxt-only tests keep resolving the same component object.
 */
export { GenUIRenderer, GenUIRenderer as default } from '@nuxt-ui-genui/vue'
