import { defineBuildConfig } from 'unbuild'

/**
 * `@nuxt-ui-genui/vue` is the single public entry for plain Vue hosts.
 *
 * The workspace layers it is assembled from (core, components, chat, server)
 * are private and are declared as *devDependencies* here so that unbuild's
 * `inlineDependencies` bundles them into this package's `dist`. A consumer
 * therefore installs one package and never needs the private workspace names.
 *
 * Third-party runtime modules (Vue, Nuxt UI, OpenUI, zod, ...) stay external.
 * Declarations are NOT bundled by rollup-plugin-dts: the private layers ship
 * mkdist `.d.ts` files whose `export *` + `.js`-extension re-exports make the
 * dts bundler fail. `vue-tsc` emits our declarations separately and
 * `scripts/copy-vendor.mjs` copies the private declaration trees and rewrites
 * their workspace specifiers to relative paths.
 */
export default defineBuildConfig({
  entries: ['src/index', 'src/server'],
  declaration: false,
  rollup: {
    emitCJS: false,
    inlineDependencies: true,
    output: {
      entryFileNames: '[name].js'
    }
  },
  externals: [
    'vue',
    'zod',
    'dompurify',
    'marked',
    '@internationalized/date',
    '@openuidev/lang-core',
    '@openuidev/vue-lang',
    '@nuxt/ui',
    /^@nuxt\/ui\//
  ],
  failOnWarn: false
})
