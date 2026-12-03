import {z} from 'zod';
import {imageUrl} from './contract';

const surface = z.enum(['light', 'dark']);
export const brandLogosSchema = z.object({
  light: imageUrl,
  dark: imageUrl.optional(),
  useSame: z.boolean().optional(),
  headerSurface: surface.optional(),
  footerSurface: surface.optional(),
  footerPlacement: z.enum(['default', 'above', 'below', 'hidden']).optional(),
  footerAlignment: z.enum(['left', 'center', 'right']).optional(),
}).strict();
export type BrandLogos = z.infer<typeof brandLogosSchema>;

export function brandLogoSource(
  logos: BrandLogos | undefined,
  location: 'header' | 'footer',
  defaultSurface: 'light' | 'dark',
) {
  if (!logos) return;
  const tone = (location === 'header' ? logos.headerSurface : logos.footerSurface) ?? defaultSurface;
  return tone === 'dark' && logos.useSame === false && logos.dark ? logos.dark : logos.light || undefined;
}
