import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useHead as unheadUseHead, useSeoMeta as unheadUseSeoMeta } from '@unhead/vue'
import { createHead, renderSSRHead } from '@unhead/vue/server'
import type { VueHeadClient } from '@unhead/vue'
import type { ModuleConfig } from '~/types/module'

let activeHead: VueHeadClient

vi.mock('#app', () => ({
  useHead: (input: Parameters<typeof unheadUseHead>[0]) =>
    unheadUseHead(input, { head: activeHead }),
  useSeoMeta: (input: Parameters<typeof unheadUseSeoMeta>[0]) =>
    unheadUseSeoMeta(input, { head: activeHead }),
}))

import {
  buildModuleStructuredData,
  buildOrganizationStructuredData,
  buildWebsiteStructuredData,
  useOrganizationStructuredData,
  useStructuredData,
  useWebsiteStructuredData,
} from '~/composables/useSEO'

async function extractJsonLdScripts(head: VueHeadClient): Promise<Record<string, unknown>[]> {
  const { headTags } = await renderSSRHead(head)
  const matches = [...headTags.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  return matches.map(([, body]) => JSON.parse(body) as Record<string, unknown>)
}

describe('SEO JSON-LD structured data', () => {
  beforeEach(() => {
    activeHead = createHead()
  })

  it('emits valid site-level Organization and WebSite JSON-LD without broken SearchAction or missing logo', async () => {
    useWebsiteStructuredData()
    useOrganizationStructuredData()

    const blocks = await extractJsonLdScripts(activeHead)
    expect(blocks).toHaveLength(2)

    const website = buildWebsiteStructuredData()
    expect(website['@context']).toBe('https://schema.org')
    expect(website['@type']).toBe('WebSite')
    expect(website.name).toBe('Machine Learning 101')
    expect(website.url).toBe('https://machinelearning101.com')
    expect(website.potentialAction).toBeUndefined()

    const org = buildOrganizationStructuredData()
    expect(org['@context']).toBe('https://schema.org')
    expect(org['@type']).toBe('Organization')
    expect(org.name).toBe('Machine Learning 101')
    const logoPath = String(org.logo).replace('https://machinelearning101.com/', '')
    expect(existsSync(resolve(process.cwd(), 'public', logoPath))).toBe(true)
  })

  it('builds valid Course JSON-LD for every module config.json in content/modules', async () => {
    const modulesRoot = resolve(process.cwd(), 'content/modules')
    const domains = readdirSync(modulesRoot)
    let count = 0

    for (const domain of domains) {
      const domainDir = join(modulesRoot, domain)
      for (const mod of readdirSync(domainDir)) {
        const configPath = join(domainDir, mod, 'config.json')
        if (!existsSync(configPath)) continue
        const config = JSON.parse(readFileSync(configPath, 'utf-8')) as ModuleConfig
        const schema = buildModuleStructuredData(config)

        expect(schema['@context']).toBe('https://schema.org')
        expect(schema['@type']).toBe('Course')
        expect(schema.name).toBe(config.name)
        expect(typeof schema.description).toBe('string')
        expect(String(schema.description).length).toBeGreaterThan(10)
        expect(schema.educationalLevel).toBe(config.difficulty)
        expect(schema.teaches).toEqual(config.learningObjectives)
        expect(schema.timeRequired).toBe(`PT${config.estimatedTime}M`)
        expect(schema.url).toBe(`https://machinelearning101.com/modules/${config.domain}/${config.id}`)
        expect(schema.provider).toEqual({
          '@type': 'Organization',
          name: 'Machine Learning 101',
          sameAs: 'https://machinelearning101.com',
        })
        count++
      }
    }

    expect(count).toBeGreaterThanOrEqual(57)

    const sample = JSON.parse(
      readFileSync(resolve(modulesRoot, 'regression/linear-regression/config.json'), 'utf-8'),
    ) as ModuleConfig
    useStructuredData(() => buildModuleStructuredData(sample, { description: 'Custom summary' }), 'module-structured-data')
    const [emitted] = await extractJsonLdScripts(activeHead)
    expect(emitted['@type']).toBe('Course')
    expect(emitted.name).toBe('Linear Regression')
    expect(emitted.description).toBe('Custom summary')
  })
})
