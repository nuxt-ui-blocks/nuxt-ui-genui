/**
 * Compatibility re-export: the plain-Vue plugin now lives in the public
 * `@nuxt-ui-genui/vue` package. `@nuxt-ui-genui/nuxt/vue-plugin` remains as an
 * alias for hosts that already import it from here.
 */
export { createGenUI, GenUIRenderer, type GenUIPluginOptions } from '@nuxt-ui-genui/vue'
import { plugin } from '@nuxt-ui-genui/vue'
export default plugin
