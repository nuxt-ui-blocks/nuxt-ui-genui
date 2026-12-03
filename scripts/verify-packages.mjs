#!/usr/bin/env node
// Tarball auditor — Task 5 ("Release validation scripts and CI").
//
// The alpha publish set is EXACTLY two public packages:
//   - @nuxt-ui-genui/vue
//   - @nuxt-ui-genui/nuxt
// Shared layers (core/components/chat/chat-ui/server) are `private: true` and
// bundled into the public artifacts; they are workspace-only and must never
// appear in a registry tarball. This script skips private packages and fails
// if the public set is anything other than the two names above.
//
// For each public `packages/*` entry:
//   - runs `npm pack --dry-run --json` with `cwd` at the package directory;
//   - asserts the tarball file list has at least one `dist/` file and a
//     `package.json`;
//   - asserts no file path starts with `src/`, `test/`, or `node_modules/`;
//   - asserts no file path or the packed `package.json` content contains
//     `.env` or the literal `THESYS_API_KEY`;
//   - asserts no runtime dependency (`dependencies`, `optionalDependencies`,
//     `peerDependencies`) uses the pnpm-only `workspace:` protocol. npm does
//     not rewrite it, so a published manifest keeps the raw specifier and every
//     external install fails. This shipped once in
//     `@nuxt-ui-genui/nuxt@0.1.0-alpha.1` (`"@nuxt-ui-genui/vue": "workspace:*"`)
//     and is the reason this check exists — `devDependencies` are exempt
//     because they never reach the registry;
//   - asserts every `exports` target listed in the package.json exists in the
//     tarball file list (wildcard targets: at least one file under the prefix).
//
// Prints one line per package; exits 1 on the first failure.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const PUBLIC_PACKAGES = ["@nuxt-ui-genui/nuxt", "@nuxt-ui-genui/vue"];
const FORBIDDEN_PATH_PREFIXES = ["src/", "test/", "node_modules/"];
const FORBIDDEN_PATH_SUBSTRINGS = [".env", "THESYS_API_KEY"];
// Runtime dependency maps that are copied verbatim into the published manifest.
// `devDependencies` are deliberately excluded: `workspace:*` is valid there and
// never reaches the registry.
const PUBLISHED_DEPENDENCY_FIELDS = ["dependencies", "optionalDependencies", "peerDependencies"];

function workspaceSpecifiers(pkgJson) {
  const found = [];
  for (const field of PUBLISHED_DEPENDENCY_FIELDS) {
    const deps = pkgJson[field];
    if (!deps || typeof deps !== "object") continue;
    for (const [name, spec] of Object.entries(deps)) {
      if (typeof spec === "string" && spec.startsWith("workspace:")) {
        found.push(`${field}.${name} = "${spec}"`);
      }
    }
  }
  return found;
}

function normalizePath(p) {
  return String(p).replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\/+/, "");
}

function packageDirs() {
  const packagesRoot = path.join(root, "packages");
  let entries;
  try {
    entries = readdirSync(packagesRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  const dirs = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const pkgPath = path.join(packagesRoot, entry.name, "package.json");
    let pkg;
    try {
      pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    } catch {
      continue;
    }
    // Only real, non-private packages are publish candidates.
    if (pkg && pkg.private === true) continue;
    if (pkg && typeof pkg.name === "string" && pkg.name && typeof pkg.version === "string" && pkg.version) {
      dirs.push({ dir: path.join(packagesRoot, entry.name), pkgPath, name: pkg.name });
    }
  }
  dirs.sort((a, b) => a.name.localeCompare(b.name));
  return dirs;
}

// Run `npm pack --dry-run --json` with cwd at the package dir; return the file list.
function npmPackFiles(pkg) {
  const res = spawnSync("npm", ["pack", "--dry-run", "--json"], {
    cwd: pkg.dir,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (res.error) {
    throw new Error(`npm pack failed to start in ${pkg.dir}: ${res.error.message}`);
  }
  if (res.status !== 0) {
    throw new Error(`npm pack failed in ${pkg.dir} (exit ${res.status}): ${(res.stderr || res.stdout || "").trim().slice(-500)}`);
  }
  const parsed = JSON.parse(res.stdout);
  const files = [];
  for (const entry of Array.isArray(parsed) ? parsed : [parsed]) {
    if (typeof entry === "string") {
      files.push(normalizePath(entry));
      continue;
    }
    if (entry && Array.isArray(entry)) {
      for (const f of entry) files.push(normalizePath(f));
      continue;
    }
    if (entry && Array.isArray(entry.files)) {
      for (const f of entry.files) {
        if (typeof f === "string") files.push(normalizePath(f));
        else if (f && typeof f.path === "string") files.push(normalizePath(f.path));
      }
    }
  }
  return files;
}

function collectExportTargets(exports) {
  const targets = new Set();
  const walk = (node) => {
    if (typeof node === "string") {
      targets.add(node);
    } else if (node && typeof node === "object") {
      for (const value of Object.values(node)) walk(value);
    }
  };
  walk(exports);
  return [...targets];
}

function checkPackage(pkg) {
  const files = npmPackFiles(pkg);
  const problems = [];

  if (!files.some(f => f.startsWith("dist/"))) {
    problems.push("no dist/ file in the tarball file list");
  }
  if (!files.includes("package.json")) {
    problems.push("no package.json in the tarball file list");
  }

  for (const file of files) {
    if (FORBIDDEN_PATH_PREFIXES.some(prefix => file.startsWith(prefix))) {
      problems.push(`forbidden path prefix: ${file}`);
    }
    for (const needle of FORBIDDEN_PATH_SUBSTRINGS) {
      if (file.includes(needle)) {
        problems.push(`forbidden string in file path: ${file} (contains ${needle})`);
      }
    }
  }

  const pkgJsonContent = readFileSync(pkg.pkgPath, "utf8");
  for (const needle of FORBIDDEN_PATH_SUBSTRINGS) {
    if (pkgJsonContent.includes(needle)) {
      problems.push(`forbidden string in package.json content: ${needle}`);
    }
  }

  let pkgJson;
  try {
    pkgJson = JSON.parse(pkgJsonContent);
  } catch {
    problems.push("package.json is not valid JSON");
    pkgJson = {};
  }
  for (const offender of workspaceSpecifiers(pkgJson)) {
    problems.push(`workspace: protocol in a published dependency (npm does not rewrite it, so external installs fail): ${offender}`);
  }
  for (const target of collectExportTargets(pkgJson.exports)) {
    const t = normalizePath(target);
    const star = t.indexOf("*");
    if (star === 0) continue;
    const literal = star === -1 ? t : t.slice(0, star);
    const ok = star === -1 ? files.includes(t) : files.some(f => f.startsWith(literal));
    if (!ok) {
      problems.push(`exports target not in tarball file list: ${t}`);
    }
  }
  return problems;
}

function main() {
  const dirs = packageDirs();
  const names = dirs.map(d => d.name).sort((a, b) => a.localeCompare(b));
  const expected = [...PUBLIC_PACKAGES].sort((a, b) => a.localeCompare(b));
  if (names.length !== expected.length || names.some((n, i) => n !== expected[i])) {
    console.error(`[verify-packages] FAIL: public package set is [${names.join(", ")}], expected [${expected.join(", ")}]`);
    process.exit(1);
  }
  let failed = false;
  for (const pkg of dirs) {
    try {
      const problems = checkPackage(pkg);
      if (problems.length > 0) {
        for (const problem of problems) {
          console.error(`[verify-packages] FAIL ${pkg.name}: ${problem}`);
        }
        failed = true;
        break;
      }
      console.log(`[verify-packages] ok ${pkg.name}`);
    } catch (error) {
      console.error(`[verify-packages] FAIL ${pkg.name}: ${error.message}`);
      failed = true;
      break;
    }
  }
  process.exit(failed ? 1 : 0);
}

main();
