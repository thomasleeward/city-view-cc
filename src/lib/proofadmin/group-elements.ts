import { z } from 'zod';

export const groupTagSchema = z.string().trim().min(1).max(80);
export const groupTagFilterSchema = z.object({
  source: z.enum(['manual','planningcenter']),
  organizationId: z.string().regex(/^\d{1,20}$/).optional(),
  tags: z.array(groupTagSchema).min(1).max(30).refine(tags => new Set(tags).size === tags.length),
}).strict().refine(filter => filter.source === 'planningcenter'
  ? Boolean(filter.organizationId && filter.tags.every(tag => /^\d{1,20}$/.test(tag)))
  : filter.organizationId === undefined);
export const groupsElementSchema = z.object({
  type: z.literal('groups_feed'),
  tagFilter: groupTagFilterSchema.optional(),
  pageSize: z.number().int().min(1).max(24).optional(),
}).strict();
export type GroupsElementOptions = z.infer<typeof groupsElementSchema>;
export type GroupTagFilter = z.infer<typeof groupTagFilterSchema>;

export function isGroupElement<T extends {type:string}>(element:T): element is Extract<T,GroupsElementOptions> {
  return element.type === 'groups_feed';
}

export type GroupCard = {
  id:string;
  name:string;
  description:string;
  image:string;
  imageAlt?:string;
  schedule:string;
  url:string;
  tags:string[];
};
