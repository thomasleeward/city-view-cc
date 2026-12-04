import { z } from 'zod';

export const postElementTypes = ['all_posts', 'recent_posts'] as const;
export const postElementLabels = { all_posts: 'All Posts', recent_posts: 'Recent Posts' };
export const POST_CHARACTER_LIMIT = 500;
export const POST_TAG_LIMIT = 10;
export const postAuthorSchema = z.string().trim().min(1).max(80);
export const postTagSchema = z.string().trim().min(1).max(40);
const filter = { author: postAuthorSchema.optional(), tag: postTagSchema.optional() };
export const allPostsSchema = z.object({ type: z.literal('all_posts'), teamId: z.uuid().optional(), ...filter }).strict();
export const recentPostsSchema = z.object({
  type: z.literal('recent_posts'), ...filter,
  count: z.number().int().min(1).max(6).optional(),
  display: z.enum(['grid', 'scroll']).optional(),
  autoScroll: z.boolean().optional(),
}).strict();

export type PostElementOptions = z.infer<typeof allPostsSchema> | z.infer<typeof recentPostsSchema>;

export function isPostElement(type: string): type is typeof postElementTypes[number] {
  return type === 'all_posts' || type === 'recent_posts';
}

export function isPostLayoutElement<T extends { type: string }>(element: T): element is Extract<T, PostElementOptions> {
  return isPostElement(element.type);
}

export function rowHasPostElement(row: { columns: { elements: { type: string }[] }[] }) {
  return row.columns.some(column => column.elements.some(element => isPostElement(element.type)));
}

export type PostPhoto = { src: string; alt: string };
export type PublicPost = { id: string; author: string; body: string; tags: string[]; postedAt: string; photo?: PostPhoto };
export type PostChoices = { authors: string[]; tags: string[] };
