import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  formatChangeFailure,
  formatErrorDetail,
  formatManagementError,
  sanitizeDiagnostic,
  type DiagnosticChangeResult,
  type DiagnosticManagementError,
} from '../dist/diagnostic.js'

test('sanitizeDiagnostic strips ANSI escapes, redacts URLs and local paths, filters pnpm noise, deduplicates, and truncates', () => {
  const raw = [
    '\x1b[31mERR_PNPM_FETCH_404\x1b[0m GET https://user:secret@registry.example.com/pkg.tgz?token=abc#frag',
    'https://git+example.com/ignored',
    'git+https://alice:pw@github.com/org/repo.git?ref=main#sub',
    'Failed in "/Users/alice/my project/pkg" and \'/home/bob/app\' and `/tmp/test dir`',
    'Cannot read /Users/alice/Library/Application\\ Support/pkg from /opt/tools/bin and C:\\Users\\alice\\app',
    'Link file:///Users/alice/local/pkg or link:/var/tmp/pkg or ~/secret/config.yml',
    '✓ Lockfile passes validation',
    'Progress: resolved 10, reused 10, downloaded 0, added 0',
    'Packages: +2',
    '++',
    'Packages are cloned from the content-addressable store',
    'Content-addressable store is at: /Users/alice/store',
    'Virtual store is at: node_modules/.pnpm',
    'dependencies:',
    'devDependencies:',
    '+ foo 1.0.0',
    '- bar 2.0.0',
    'Done in 1.2s',
    'dsh: restored package.json',
    'Added 1 entry to minimumReleaseAgeExclude',
    'Added 3 entries to minimumReleaseAgeExclude',
    '╭─────────╮',
    '│ Update available! │',
    '╰─────────╯',
    'dup line\rdup line',
  ].join('\n')

  const result = sanitizeDiagnostic(raw, 2000)
  assert.ok(result !== undefined)
  assert.ok(!result.includes('\x1b['))
  assert.ok(result.includes('ERR_PNPM_FETCH_404 GET https://registry.example.com/pkg.tgz'))
  assert.ok(!result.includes('user:secret'))
  assert.ok(!result.includes('token=abc'))
  assert.ok(!result.includes('#frag'))
  assert.ok(result.includes('git+https://github.com/org/repo.git'))
  assert.ok(!result.includes('alice:pw'))
  assert.ok(!result.includes('ref=main'))
  assert.ok(!result.includes('#sub'))
  assert.ok(result.includes('Failed in <local-path> and <local-path> and <local-path>'))
  assert.ok(result.includes('Cannot read <local-path> from <local-path> and <local-path>'))
  assert.ok(result.includes('Link <local-path> or <local-path> or <local-path>'))
  assert.ok(!result.includes('Lockfile passes'))
  assert.ok(!result.includes('Progress:'))
  assert.ok(!result.includes('Packages:'))
  assert.ok(!result.includes('dependencies:'))
  assert.ok(!result.includes('Done in'))
  assert.ok(!result.includes('restored package.json'))
  assert.ok(!result.includes('minimumReleaseAgeExclude'))
  assert.ok(!result.includes('Update available!'))
  assert.equal(result.split('\n').filter(line => line === 'dup line').length, 1)

  assert.equal(sanitizeDiagnostic('   \nProgress: 1\nDone in 0.1s\n'), undefined)
  assert.equal(sanitizeDiagnostic('abcdef', 5), 'abcd…')
  assert.equal(sanitizeDiagnostic('abc   def', 6), 'abc…')
  assert.equal(sanitizeDiagnostic('abc', 3), 'abc')
  assert.equal(sanitizeDiagnostic('abcdef', 0), '…')
})

test('formatManagementError formats incompatible packages, platforms, diagnostics, and falls back to code', () => {
  assert.equal(formatManagementError(undefined), undefined)

  const full: DiagnosticManagementError = {
    code: 'incompatible-version',
    incompatible: [
      {
        name: '@scope/plugin',
        version: '1.2.3',
        requirements: { dsh: '>=0.4.0', node: '>=22' },
        runtimeVersion: '0.3.9',
      },
    ],
    platforms: ['darwin-arm64', 'linux-x64'],
    diagnostic: 'failed at /Users/alice/pkg',
  }
  assert.equal(
    formatManagementError(full),
    [
      '@scope/plugin@1.2.3: dsh >=0.4.0, node >=22 (DSH 0.3.9)',
      'platforms: darwin-arm64, linux-x64',
      'failed at <local-path>',
    ].join('\n'),
  )

  assert.equal(formatManagementError({ code: 'bundle-in-use' }), 'bundle-in-use')
})

test('formatChangeFailure deduplicates output against diagnostic and incompatible packages, includes pendingBuilds/platforms, and falls back to metadata', () => {
  const rich: DiagnosticChangeResult = {
    stage: 'install',
    application: 'failed',
    failedAt: 'pnpm',
    packageResult: {
      output: 'Progress: 1\n@scope/already@1.0.0: failed\nsame detail',
      incompatible: [
        {
          name: '@scope/already',
          version: '1.0.0',
          requirements: { dsh: '>=1.0.0' },
          runtimeVersion: '0.4.0',
        },
        {
          name: '@scope/extra',
          version: '2.0.0',
          requirements: { dsh: '>=0.5.0' },
          runtimeVersion: '0.4.0',
        },
      ],
    },
    error: {
      code: 'install-error',
      diagnostic: '  same detail  ',
      platforms: ['win32-x64'],
    },
    pendingBuilds: ['esbuild', 'sharp'],
  }
  assert.equal(
    formatChangeFailure(rich),
    [
      '@scope/already@1.0.0: failed',
      'same detail',
      '@scope/extra@2.0.0: dsh >=0.5.0 (DSH 0.4.0)',
      'allowBuilds: esbuild, sharp',
      'platforms: win32-x64',
    ].join('\n'),
  )

  assert.equal(
    formatChangeFailure({
      packageResult: { output: 'first line' },
      error: { code: 'operation-error', diagnostic: 'distinct /tmp/secret' },
    }),
    'first line\ndistinct <local-path>',
  )

  assert.equal(
    formatChangeFailure({
      stage: 'apply',
      application: 'failed',
      failedAt: 'loader',
      error: { code: 'stop-profile' },
    }),
    'apply · stop-profile · loader',
  )

  assert.equal(
    formatChangeFailure({
      packageResult: { kind: 'timeout' },
    }),
    'timeout',
  )

  assert.equal(formatChangeFailure({}), undefined)
})

test('formatErrorDetail includes Error cause and sanitizes non-Error values', () => {
  const err = new Error('install failed at /Users/alice/app', {
    cause: new Error('token leak https://u:p@example.com/x?k=v'),
  })
  assert.equal(
    formatErrorDetail(err),
    'install failed at <local-path>: token leak https://example.com/x',
  )
  assert.equal(formatErrorDetail(new Error('outer', { cause: 'ignored' })), 'outer')
  assert.equal(formatErrorDetail('plain /var/log/a.log'), 'plain <local-path>')
  assert.equal(formatErrorDetail('   '), undefined)
})

test('dist/diagnostic artifacts contain zero @deepseek-ai/ and zero react imports', async () => {
  const distDir = fileURLToPath(new URL('../dist', import.meta.url))
  for (const file of ['diagnostic.d.ts', 'diagnostic.js']) {
    const content = await readFile(join(distDir, file), 'utf8')
    assert.ok(!content.includes('@deepseek-ai/'), `dist/${file} leaked @deepseek-ai/`)
    assert.ok(!/(?:from|import\s*\(|require\s*\()\s*['"]react(?:\/|['"])/.test(content), `dist/${file} imported react`)
  }
})
