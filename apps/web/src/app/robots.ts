import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard', '/inbox', '/conversations', '/visitors', '/settings', '/api/'],
      },
    ],
    sitemap: 'https://chatkit.threestack.io/sitemap.xml',
  }
}
