import { cp, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Make the private workspace layers resolvable from this public package.
 *
 * unbuild inlines their *runtime* code into `dist/index.js` and `dist/server.js`
 * (see build.config.ts), but rollup-plugin-dts cannot bundle their mkdist
 * declarations (`.js`-extension re-exports + nested `export *`). So `vue-tsc`
 * emits our own declarations separately, and this script copies the private
 * declaration trees into `dist/vendor/` and rewrites their workspace
 * specifiers to relative paths.
 *
 * The built-in Nuxt UI renderers stay as raw `.vue` files (mkdist shape): they
 * are re-exported via the `./sfc`, `./upload`, `./form-context` and `./markdown`
 * subpaths, whose relative sibling imports must be kept intact.
 */
const here = path.dirname(fileURLToPath(import.meta.url))
const packageRoot = path.resolve(here, '..')
const distDir = path.join(packageRoot, 'dist')
const vendorDir = path.join(distDir, 'vendor')

const layers = ['core', 'components', 'chat', 'server']
for (const layer of layers) {
  await cp(path.resolve(packageRoot, `../${layer}/dist`), path.join(vendorDir, layer), {
    recursive: true,
    force: true
  })
}

/** Known subpaths of the vendored private packages. */
const subpathTargets = {
  'components/sfc': 'components/components/index.js',
  'components/upload': 'components/upload-context.js',
  'components/form-context': 'components/form-context.js',
  'components/markdown': 'components/markdown.js'
}

/**
 * Only rewrite real module specifiers. `@nuxt-ui-genui/components` also occurs
 * as a literal `vendor` marker in form-schema.js and inside JSDoc comments —
 * those must be left alone.
 */
const specifierPattern = /((?:\bfrom\s+|\bimport\s+)(['"]))@nuxt-ui-genui\/([a-z-]+)(\/[^'"]*)?\2/g

function rewriteSpecifiers(source, file) {
  const fileDir = path.dirname(file)
  return source.replace(specifierPattern, (_match, prefix, quote, name, subpath) => {
    const key = subpath ? `${name}${subpath}` : name
    const target = path.join(vendorDir, subpathTargets[key] ?? `${name}/index.js`)
    let relative = path.relative(fileDir, target).replace(/\\/g, '/')
    if (!relative.startsWith('.')) relative = `./${relative}`
    return `${prefix}${relative}${quote}`
  })
}

const extensions = ['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.vue']
async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(file)
    else yield file
  }
}

let rewritten = 0
let scanned = 0
for await (const file of walk(distDir)) {
  if (!extensions.some(ext => file.endsWith(ext))) continue
  scanned++
  const original = await readFile(file, 'utf8')
  if (!original.includes('@nuxt-ui-genui/')) continue
  const updated = rewriteSpecifiers(original, file)
  if (updated !== original) {
    await writeFile(file, updated)
    rewritten++
  }
}

console.log(
  `[@nuxt-ui-genui/vue] vendored ${layers.join(', ')}; rewrote workspace specifiers in ${rewritten} of ${scanned} files`
)
