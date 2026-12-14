import { readFileSync } from 'node:fs'
import { satisfies } from 'semver'
import { describe, expect, it } from 'vitest'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

describe('published package contract', () => {
  it('declares the independent bundle and web client', () => {
    expect(manifest).toMatchObject({
      name: 'dsh-thinkbar',
      dsh: {
        bundle: { patch: './cordis.patch.yml' },
        client: {
          platform: 'web',
          inject: [
            '@deepseek-ai/dsh-client-ui-conversation',
            '@deepseek-ai/dsh-client-ui-model-selection',
          ],
        },
      },
    })
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/)
    expect(manifest).not.toHaveProperty('private')
  })

  it('exposes only built public entrypoints', () => {
    expect(manifest.exports).toEqual({
      '.': {
        types: './lib/types/index.d.ts',
        default: './lib/index.js',
      },
      './client': {
        types: './lib/types/client/index.d.ts',
        default: './lib/client.cjs',
      },
      './package.json': './package.json',
    })
    expect(JSON.stringify(manifest)).not.toContain('workspace:')
    expect(JSON.stringify(manifest)).not.toContain('./invariant')
    expect(JSON.stringify(manifest)).not.toContain('./src/')
  })

  it('keeps both UI peers aligned with the DSH minimum', () => {
    expect(manifest.engines.dsh).toBe('>=0.3.0-rc.2')
    expect(manifest.peerDependencies).toEqual({
      '@deepseek-ai/cordis': '~4.1.0 || ~4.2.0',
      '@deepseek-ai/dsh-client-ui-conversation': manifest.engines.dsh,
      '@deepseek-ai/dsh-client-ui-model-selection': manifest.engines.dsh,
      react: '^18.2.0 || ^19.0.0',
      'react-dom': '^18.2.0 || ^19.0.0',
    })
    expect(manifest.peerDependenciesMeta).toEqual({
      '@deepseek-ai/dsh-client-ui-conversation': { optional: true },
      '@deepseek-ai/dsh-client-ui-model-selection': { optional: true },
    })
  })

  it.each([
    ['0.2.2-rc.1', false],
    ['0.3.0-rc.1', false],
    ['0.3.0-rc.2', true],
    ['0.3.0', true],
    ['0.4.0-rc.1', true],
    ['1.0.0', true],
  ] as const)('evaluates DSH %s against the minimum', (version, allowed) => {
    expect(satisfies(version, manifest.engines.dsh, { includePrerelease: true })).toBe(allowed)
  })
})
