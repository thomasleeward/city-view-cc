import type {Metadata} from 'next';
import {imageUrl, pageSeoSchema, searchDescriptionSchema, sharingSchema} from './contract';

export function faviconUrl(value: unknown, origin: string) {
  const parsed = imageUrl.safeParse(value);
  return parsed.success && parsed.data ? new URL(parsed.data, origin).href : '';
}

export function resolveSharing(data: {configuration?: any; documents: any[]} | null, path: string | undefined, fallback: Metadata, origin: string, siteName: string, fallbackImage = ''): Metadata {
  const cfg = data?.configuration;
  const favicon = faviconUrl(cfg?.favicon, origin);
  const page = path ? data?.documents.find(p => p.kind === 'page' && (!p.blogPost || cfg?.blog?.enabled) && ('/' + (p.blogPost ? 'blog/' : p.group ? `${p.group}/` : '') + (p.slug === 'home' && !p.group ? '' : p.slug)) === path) : undefined;
  const defaults = sharingSchema.safeParse(cfg?.sharing ?? {}).data ?? {};
  const custom = sharingSchema.safeParse(page?.sharing ?? {}).data ?? {};
  const seo = pageSeoSchema.safeParse(page?.seo ?? {}).data ?? {};
  const defaultSeo = searchDescriptionSchema.safeParse(cfg?.searchMetadata ?? {}).data ?? {};
  const name = cfg?.settings?.church_name || siteName;
  const inheritedTitle = (path === '/' ? defaults.title?.trim() || name : undefined) || page?.name || defaults.title?.trim() || (typeof fallback.title === 'string' ? fallback.title : name);
  const pageDescription = page?.blogPost?.excerpt || page?.description;
  const title = seo.title?.trim() || (path === '/' ? defaultSeo.title?.trim() : undefined) || custom.title?.trim() || inheritedTitle;
  const description = seo.description?.trim() || (path === '/' ? defaultSeo.description?.trim() : undefined) || custom.description?.trim() || pageDescription || defaultSeo.description?.trim() || defaults.description?.trim() || fallback.description || undefined;
  const socialTitle = custom.title?.trim() || (path === '/' ? defaults.title?.trim() : undefined) || title;
  const socialDescription = custom.description?.trim() || pageDescription || defaults.description?.trim() || description;
  const cover = sharingSchema.safeParse({image: page?.blogPost?.image ?? ''}).data?.image;
  const image = custom.image || cover || defaults.image || fallbackImage;
  const alt = (custom.image ? custom.imageAlt : cover ? page.blogPost.imageAlt : defaults.imageAlt) || socialTitle;
  const images = image ? [{url: new URL(image, origin).href, alt}] : [];
  const canonical = seo.canonicalPath || path;
  return {
    ...fallback,
    ...(favicon ? {icons: {icon: favicon, shortcut: favicon, apple: favicon}} : {}),
    metadataBase: new URL(origin), title: {absolute: title}, description,
    ...(canonical ? {alternates: {...fallback.alternates, canonical}} : {}),
    ...(seo.hideFromSearch ? {robots: {index: false, follow: true}} : {}),
    openGraph: {type: page?.blogPost ? 'article' : 'website', siteName: name, title: socialTitle, description: socialDescription, ...(canonical ? {url: new URL(canonical, origin).href} : {}), images},
    twitter: {card: images.length ? 'summary_large_image' : 'summary', title: socialTitle, description: socialDescription, images},
  };
}
