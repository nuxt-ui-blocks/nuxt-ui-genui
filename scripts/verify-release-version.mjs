#!/usr/bin/env node
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packagesDir = join(root, 'packages')
const publicNames = ['@nuxt-ui-genui/vue', '@nuxt-ui-genui/nuxt']
const releaseTag = process.argv[2] ?? process.env.RELEASE_TAG ?? ''
const failures = []

function fail(message) {
  failures.push(message)
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

const manifests = readdirSync(packagesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const path = join(packagesDir, entry.name, 'package.json')
    return { path, manifest: readJson(path) }
  })

const versions = new Set(manifests.map(({ manifest }) => manifest.version))
if (versions.size !== 1) {
  fail(`package versions differ: ${[...versions].join(', ')}`)
}
const version = manifests[0]?.manifest.version
if (!version) fail('no package version found')

if (!/^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(releaseTag)) {
  fail(`release tag must look like vX.Y.Z or vX.Y.Z-prerelease (got "${releaseTag}")`)
} else if (version && releaseTag !== `v${version}`) {
  fail(`release tag ${releaseTag} does not match package version ${version}`)
}

const byName = new Map(manifests.map((entry) => [entry.manifest.name, entry]))
for (const name of publicNames) {
  if (!byName.has(name)) fail(`missing public package ${name}`)
}
for (const { path, manifest } of manifests) {
  const isPublic = publicNames.includes(manifest.name)
  if (isPublic && manifest.private === true) fail(`${manifest.name} must not be private`)
  if (!isPublic && manifest.private !== true) fail(`${manifest.name} must stay private`)
  if (isPublic) {
    const repository = manifest.repository
    if (!repository || repository.url !== 'git+https://github.com/nuxt-ui-blocks/nuxt-ui-genui.git') {
      fail(`${manifest.name} needs the nuxt-ui-genui repository metadata for provenance`)
    }
    if (!repository.directory?.startsWith('packages/')) {
      fail(`${manifest.name} repository.directory must point at its package folder`)
    }
    for (const [dependency, range] of Object.entries({
      ...manifest.dependencies,
      ...manifest.peerDependencies,
    })) {
      if (range === 'workspace:*' || range.startsWith('workspace:')) {
        fail(`${manifest.name} runtime dependency ${dependency} still uses ${range}`)
      }
    }
  }
  console.log(`[verify-release-version] ${manifest.name}@${manifest.version} (${path})`)
}

const vue = byName.get('@nuxt-ui-genui/vue')?.manifest
const nuxt = byName.get('@nuxt-ui-genui/nuxt')?.manifest
if (vue && nuxt && nuxt.dependencies?.['@nuxt-ui-genui/vue'] !== vue.version) {
  fail(
    `@nuxt-ui-genui/nuxt must depend on exact @nuxt-ui-genui/vue ${vue.version}, got ${nuxt.dependencies?.['@nuxt-ui-genui/vue']}`,
  )
}

if (failures.length) {
  for (const message of failures) console.error(`[verify-release-version] FAIL ${message}`)
  process.exit(1)
}

console.log(`[verify-release-version] ok ${releaseTag}`)
