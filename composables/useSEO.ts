/**
 * SEO Composable
 * 
 * Provides utilities for managing SEO meta tags, Open Graph, Twitter Cards,
 * and structured data (JSON-LD) across the application.
 * 
 * Requirements: 12.6 - SEO optimization with proper meta tags
 */

import { toValue, type MaybeRefOrGetter } from 'vue'
import { useHead, useSeoMeta } from '#app'
import type { UseSeoMetaInput } from '@unhead/vue'
import type { ModuleConfig } from '~/types/module'

export interface SEOConfig {
  title: string
  description: string
  keywords?: string
  image?: string
  url?: string
  type?: 'website' | 'article' | 'profile'
  author?: string
  publishedTime?: string
  modifiedTime?: string
  section?: string
  tags?: string[]
  noindex?: boolean
  nofollow?: boolean
}

export interface StructuredDataConfig {
  '@context': string
  '@type': string
  [key: string]: any
}

/**
 * Default SEO configuration
 */
const DEFAULT_SEO = {
  siteName: 'Machine Learning 101',
  siteUrl: 'https://machinelearning101.com',
  defaultImage: 'https://machinelearning101.com/og-image.png',
  // twitterHandle: '@mlsimplified',
  locale: 'en_US',
}

/**
 * Main SEO composable
 */
export function useSEO(config: SEOConfig) {
  const fullTitle = config.title.includes('Machine Learning 101') 
    ? config.title 
    : `${config.title} - Machine Learning 101`
  
  const canonicalUrl = config.url 
    ? `${DEFAULT_SEO.siteUrl}${config.url}` 
    : DEFAULT_SEO.siteUrl
  
  const imageUrl = config.image || DEFAULT_SEO.defaultImage

  // Set meta tags using useSeoMeta
  useSeoMeta({
    title: fullTitle,
    description: config.description,
    keywords: config.keywords,
    
    // Open Graph
    ogTitle: fullTitle,
    ogDescription: config.description,
    ogImage: imageUrl,
    ogUrl: canonicalUrl,
    ogType: config.type || 'website',
    ogSiteName: DEFAULT_SEO.siteName,
    ogLocale: DEFAULT_SEO.locale,
    
    // Twitter Card
    // twitterCard: 'summary_large_image',
    // twitterSite: DEFAULT_SEO.twitterHandle,
    // twitterCreator: DEFAULT_SEO.twitterHandle,
    // twitterTitle: fullTitle,
    // twitterDescription: config.description,
    // twitterImage: imageUrl,
    
    // Article specific (if type is article)
    ...(config.type === 'article' && {
      articleAuthor: config.author,
      articlePublishedTime: config.publishedTime,
      articleModifiedTime: config.modifiedTime,
      articleSection: config.section,
      articleTag: config.tags,
    }),
    
    // Robots
    ...(config.noindex && { robots: 'noindex, nofollow' }),
    // `config.author` is a single string while unhead types `articleAuthor` as
    // a list; keep the runtime value unchanged.
  } as unknown as UseSeoMetaInput)

  // Set canonical URL and other head elements
  useHead({
    title: fullTitle,
    link: [
      {
        rel: 'canonical',
        href: canonicalUrl,
      },
    ],
  })
}

/**
 * Add structured data (JSON-LD) to the page
 */
export function useStructuredData(
  data: MaybeRefOrGetter<StructuredDataConfig | StructuredDataConfig[] | null | undefined>,
  key?: string,
) {
  useHead(() => {
    const resolved = toValue(data)
    if (!resolved) {
      return {}
    }

    const structuredData = Array.isArray(resolved) ? resolved : [resolved]

    return {
      script: structuredData.map((item, index) => ({
        ...(key ? { key: structuredData.length > 1 ? `${key}-${index}` : key } : {}),
        type: 'application/ld+json',
        innerHTML: JSON.stringify(item),
      })),
    }
  })
}

function resolveSiteUrl(url: string): string {
  return url.startsWith('http://') || url.startsWith('https://')
    ? url
    : `${DEFAULT_SEO.siteUrl}${url}`
}

function deriveModuleDescription(config: ModuleConfig): string {
  const objectives = config.learningObjectives.slice(0, 2).map(item => item.replace(/\.+$/, ''))
  if (objectives.length > 0) {
    return `${objectives.join('. ')}.`
  }
  return `Interactive ${config.name} module on ${DEFAULT_SEO.siteName}.`
}

/**
 * Build Course structured data from a module's config.json metadata
 */
export function buildModuleStructuredData(
  config: ModuleConfig,
  options?: { description?: string; url?: string },
): StructuredDataConfig {
  const moduleUrl = options?.url || `/modules/${config.domain}/${config.id}`

  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: config.name,
    description: config.description || options?.description || deriveModuleDescription(config),
    provider: {
      '@type': 'Organization',
      name: DEFAULT_SEO.siteName,
      sameAs: DEFAULT_SEO.siteUrl,
    },
    url: resolveSiteUrl(moduleUrl),
    educationalLevel: config.difficulty,
    ...(config.learningObjectives.length > 0 && { teaches: config.learningObjectives }),
    ...(config.estimatedTime > 0 && { timeRequired: `PT${config.estimatedTime}M` }),
    ...(config.keywords && config.keywords.length > 0 && { keywords: config.keywords.join(', ') }),
  }
}

/**
 * Generate breadcrumb structured data
 */
export function useBreadcrumbStructuredData(items: Array<{ name: string; url: string }>) {
  const breadcrumbList: StructuredDataConfig = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: resolveSiteUrl(item.url),
    })),
  }
  
  useStructuredData(breadcrumbList)
}

/**
 * Generate course/learning module structured data
 */
export function useCourseStructuredData(config: {
  name: string
  description: string
  provider: string
  url: string
  difficulty?: string
  teaches?: string[]
  timeRequired?: string
  keywords?: string[]
}) {
  const courseData: StructuredDataConfig = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: config.name,
    description: config.description,
    provider: {
      '@type': 'Organization',
      name: config.provider,
      sameAs: DEFAULT_SEO.siteUrl,
    },
    url: resolveSiteUrl(config.url),
    ...(config.difficulty && { educationalLevel: config.difficulty }),
    ...(config.teaches && config.teaches.length > 0 && { teaches: config.teaches }),
    ...(config.timeRequired && { timeRequired: config.timeRequired }),
    ...(config.keywords && config.keywords.length > 0 && { keywords: config.keywords.join(', ') }),
  }
  
  useStructuredData(courseData)
}

/**
 * Build organization structured data
 */
export function buildOrganizationStructuredData(): StructuredDataConfig {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: DEFAULT_SEO.siteName,
    url: DEFAULT_SEO.siteUrl,
    logo: `${DEFAULT_SEO.siteUrl}/android-icon-192x192.png`,
    sameAs: ['https://github.com/marvelefe/machinelearning101'],
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'hello@machinelearning101.com',
      contactType: 'Customer Service',
    },
  }
}

/**
 * Generate organization structured data
 */
export function useOrganizationStructuredData() {
  useStructuredData(buildOrganizationStructuredData())
}

/**
 * Build website structured data
 */
export function buildWebsiteStructuredData(options?: { searchUrlTemplate?: string }): StructuredDataConfig {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: DEFAULT_SEO.siteName,
    url: DEFAULT_SEO.siteUrl,
    description: 'Learn machine learning through interactive visualizations and hands-on experimentation',
    ...(options?.searchUrlTemplate && {
      potentialAction: {
        '@type': 'SearchAction',
        target: options.searchUrlTemplate,
        'query-input': 'required name=search_term_string',
      },
    }),
  }
}

/**
 * Generate website structured data
 */
export function useWebsiteStructuredData(options?: { searchUrlTemplate?: string }) {
  useStructuredData(buildWebsiteStructuredData(options))
}

/**
 * Generate FAQ structured data
 */
export function useFAQStructuredData(faqs: Array<{ question: string; answer: string }>) {
  const faqData: StructuredDataConfig = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
  
  useStructuredData(faqData)
}
