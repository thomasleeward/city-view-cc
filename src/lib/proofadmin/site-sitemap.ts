import type {MetadataRoute} from 'next';
import {contentSchema,pagePath} from './contract';

export function websiteSitemap(origin: string, documents: unknown[], staticPaths: string[] = [], blogEnabled = false): MetadataRoute.Sitemap {
  const paths = new Set(staticPaths);
  for (const raw of documents) {
    const content = contentSchema.safeParse(raw).data;
    if (content?.kind !== 'page') continue;
    const path = content.blogPost ? `/blog/${content.slug}` : pagePath(content);
    if (content.seo?.hideFromSearch || content.seo?.canonicalPath && (content.seo.canonicalPath.replace(/\/$/, '') || '/') !== path || content.blogPost && !blogEnabled) {
      paths.delete(path);
    } else {
      paths.add(path);
    }
  }
  return Array.from(paths, path => ({url: new URL(path, origin).href})).sort((a, b) => a.url.localeCompare(b.url));
}
