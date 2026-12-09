import type {CSSProperties} from 'react';
import {z} from 'zod';

export const cardBorderSchema = z.object({
  width: z.number().int().min(0).max(12),
  color: z.string().regex(/^#[\da-f]{6}$/i),
}).strict();

const cardSize = z.object({
  width: z.number().int().min(120).max(1200).optional(),
  height: z.number().int().min(80).max(1200).optional(),
}).strict();

export const cardDimensionsSchema = cardSize.extend({mobile: cardSize.optional()}).strict();
export const imageAlignmentSchema = z.enum(['left', 'center', 'right']);
export type ImageAlignment = z.infer<typeof imageAlignmentSchema>;

export const imageDimensionsSchema = z.object({
  width: z.number().int().min(1).max(2400).optional(),
  height: z.number().int().min(1).max(2400).optional(),
  lockAspectRatio: z.boolean().optional(),
}).strict();

export type CardBorder = z.infer<typeof cardBorderSchema>;
export type CardDimensions = z.infer<typeof cardDimensionsSchema>;
export type ImageDimensions = z.infer<typeof imageDimensionsSchema>;

export function cardMediaStyle(border?: CardBorder): CSSProperties {
  if (!border) return {};
  return {border: border.width ? `${border.width}px solid ${border.color}` : 'none'};
}

export function cardGroupMediaProps(size?: CardDimensions, carousel = false) {
  const {width, height, mobile} = size ?? {};
  const pixels = (value?: number) => value === undefined ? undefined : `${value}px`;
  return {
    'data-proof-card-sizing': width || height || mobile?.width || mobile?.height ? '' : undefined,
    'data-proof-card-width': width ? '' : undefined,
    'data-proof-card-height': height ? '' : undefined,
    'data-proof-card-mobile-width': mobile?.width ? '' : undefined,
    'data-proof-card-mobile-height': mobile?.height ? '' : undefined,
    'data-proof-card-carousel': carousel ? '' : undefined,
    style: {
      '--proof-card-width': pixels(width),
      '--proof-card-height': pixels(height),
      '--proof-card-mobile-width': pixels(mobile?.width),
      '--proof-card-mobile-height': pixels(mobile?.height),
    } as CSSProperties,
  };
}

export function hasImageDimensions(size?: ImageDimensions) {
  return size?.width !== undefined || size?.height !== undefined;
}

export function imageMediaStyle(size?: ImageDimensions, alignment?: ImageAlignment): CSSProperties {
  const placement: CSSProperties = alignment ? {
    display: 'block',
    marginInlineStart: alignment === 'left' ? 0 : 'auto',
    marginInlineEnd: alignment === 'right' ? 0 : 'auto',
  } : {};
  if (!hasImageDimensions(size)) return placement;
  const {width, height, lockAspectRatio = true} = size!;
  if (width && height && !lockAspectRatio) {
    return {...placement, display: 'block', width, height: 'auto', maxWidth: '100%', aspectRatio: `${width} / ${height}`, objectFit: 'cover'};
  }
  return {
    ...placement,
    display: 'block',
    width: width ?? 'auto',
    height: width ? 'auto' : height,
    maxWidth: '100%',
    objectFit: 'contain',
  };
}
