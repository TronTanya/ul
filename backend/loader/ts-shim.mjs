/**
 * Loader: резолвит extensionless импорты на .ts файлы и алиас @shared/.
 * Типы снимает Node: --experimental-strip-types
 */
import { statSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

function fileExists(path) {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

function resolveTsFile(absoluteBase) {
  const candidates = [
    absoluteBase,
    `${absoluteBase}.ts`,
    `${absoluteBase}.tsx`,
    join(absoluteBase, 'index.ts'),
    join(absoluteBase, 'index.tsx'),
  ]
  for (const candidate of candidates) {
    if (fileExists(candidate)) return pathToFileURL(candidate).href
  }
  return null
}

const SHARED_DIR = fileURLToPath(new URL('../../shared/', import.meta.url))

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@shared/')) {
    specifier = pathToFileURL(join(SHARED_DIR, specifier.slice('@shared/'.length))).href
  }
  if (
    !specifier.startsWith('.') &&
    !specifier.startsWith('/') &&
    !specifier.startsWith('file:')
  ) {
    return nextResolve(specifier, context)
  }

  const knownExt = extname(specifier)
  if (
    knownExt &&
    knownExt !== '.ts' &&
    knownExt !== '.tsx' &&
    knownExt !== '.js' &&
    knownExt !== '.mjs' &&
    knownExt !== '.json'
  ) {
    return nextResolve(specifier, context)
  }

  const parentPath = context.parentURL
    ? dirname(fileURLToPath(context.parentURL))
    : process.cwd()

  let absolute
  if (specifier.startsWith('file:')) {
    absolute = fileURLToPath(specifier)
  } else if (specifier.startsWith('/')) {
    absolute = specifier
  } else {
    absolute = join(parentPath, specifier)
  }

  if (
    (absolute.endsWith('.ts') || absolute.endsWith('.tsx')) &&
    fileExists(absolute)
  ) {
    return { shortCircuit: true, url: pathToFileURL(absolute).href }
  }

  const withoutExt = absolute.replace(/\.tsx?$/, '')
  const resolved = resolveTsFile(withoutExt)
  if (resolved) {
    return { shortCircuit: true, url: resolved }
  }

  return nextResolve(specifier, context)
}
