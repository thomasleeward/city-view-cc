import {cardBorderSchema, cardDimensionsSchema, imageAlignmentSchema,imageDimensionsSchema} from './media-presentation';
import {groupsElementSchema} from './group-elements';
import {allPostsSchema,recentPostsSchema,rowHasPostElement} from './post-elements';
import {timedRedirectSchema} from './timed-redirect';
import {sectionBackgroundSchema} from './section-background';
import {walkLayoutElements} from './layout-traversal';
import {eventTagFilterSchema} from './event-tag-filter';
import {rowHasEventElement} from './event-elements';
import {sermonElementTypes,rowHasSermonElement} from './sermon-elements';
import { z } from "zod";
import { isReservedRoutePath } from "./routes";

// Structured rich text includes paragraph and formatting metadata as well as copy.
const text = z
  .string()
  .max(60000)
  .refine(
    (value) => value.startsWith("richtext:v1:") || value.length <= 12000,
    "Text must be 12,000 characters or fewer.",
  );
const label = z.string().trim().min(1).max(160);
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const safeUrl = z
  .string()
  .max(2000)
  .refine((value) => {
    if (!value) return true;
    if (
      value.includes("\\") ||
      Array.from(value).some((character) => character.charCodeAt(0) <= 32)
    )
      return false;
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    if (/^#[a-zA-Z][\w-]*$/.test(value)) return true;
    try {
      return ["https:", "mailto:", "tel:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Use a website path, HTTPS address, email link, or phone link.");
export const imageUrl = safeUrl.refine(
  (value) => !value || value.startsWith("/") || value.startsWith("https://"),
  "Choose an image or enter an HTTPS image URL.",
);
export const videoUrl = z.string().max(2000).refine(value => {
  if (!value) return true;
  if (!safeUrl.safeParse(value).success || !(value.startsWith('/videos/') || value.startsWith('https://'))) return false;
  try { return /\.mp4$/i.test(new URL(value, 'https://website.example').pathname); } catch { return false; }
}, 'Upload an MP4 video, choose a saved video, or enter an HTTPS MP4 URL.');
export const appearanceSchema = z.object({
  background: color.default("#f5f1e9"),
  text: color.default("#1b1c20"),
  accent: color.default("#ff8575"),
  image: imageUrl.default(""),
  video: videoUrl.default(""),
  overlay: color.default("#000000"),
  opacity: z.number().min(0).max(1).default(0),
  focalX: z.number().min(0).max(100).default(50),
  focalY: z.number().min(0).max(100).default(50),
});
export const actionSchema = z
  .object({
    label: text,
    colors: z.object({ background: color.optional(), text: color.optional() }).optional(),
    appearance: z.object({variant:z.enum(["solid","outline"]).optional(),borderColor:color.optional(),borderWidth:z.union([z.literal(1),z.literal(2)]).optional()}).strict().optional(),
    kind: z.enum(["url", "screen"]),
    value: z.string().max(2000),
  })
  .superRefine((action, ctx) => {
    if (action.kind === "screen" && !id.safeParse(action.value).success)
      ctx.addIssue({
        code: "custom",
        message: "Choose a Screen.",
        path: ["value"],
      });
    if (action.kind === "url" && !safeUrl.safeParse(action.value).success)
      ctx.addIssue({
        code: "custom",
        message:
          "Use a website path, HTTPS address, email link, or phone link.",
        path: ["value"],
      });
  });
export const cardSchema = z.object({
  border: cardBorderSchema.optional(),
  id,
  title: text,
  description: text,
  image: imageUrl,
  imageAlt: z.string().max(500),
  appearance: appearanceSchema,
  action: actionSchema,
  compactTitle: z.boolean().default(false),
  subtitle: text.optional(),
  details: z.array(text).max(20).optional(),
  hidden: z.boolean().optional(),
  video: imageUrl.optional(),
  seriesDates: z.object({start: z.union([z.literal(''),z.iso.date()]), end: z.union([z.literal(''),z.iso.date()])}).strict().optional(),
});
export const sectionTypes = [
  "hero",
  "intro",
  "visit",
  "card_group",
  "pathway",
  "events",
  "sermon",
  "cta",
  "text",
  "image_left",
  "image_right",
  "full_bleed",
  "pastors",
  "marquee",
] as const;
export const nativeGroupPresentation:Record<string,string>={'slideshow':'slides','sermon-series':'series','ministries':'ministries','team':'team','beliefs':'beliefs','connect-groups':'groups','serve-teams':'teams','gospel':'beliefs'};
export const nativeSectionSchema = z.object({
  template: z.enum(['city-view-home-0','city-view-home-1','city-view-home-2','city-view-home-3','city-view-home-4','city-view-home-5','city-view-about-0','city-view-about-1','city-view-about-2','city-view-about-3','city-view-get-connected-0','city-view-get-connected-1','city-view-get-connected-2','city-view-get-connected-3','city-view-get-connected-4','city-view-get-connected-5','city-view-sermon-archive-0','city-view-sermon-archive-1']),
  fields: z.array(z.object({id, label, type: z.enum(['text','richtext','image','url']), value: text}).strict().superRefine((v,c)=>{
    if((v.type==='url'&&!safeUrl.safeParse(v.value).success)||(v.type==='image'&&!imageUrl.safeParse(v.value).success)) c.addIssue({code:'custom',path:['value'],message:'Enter a valid image or link address.'});
  })).max(60),
  groups: z.array(z.object({key:id,label,id}).strict()).max(10),
}).strict();
const answerElementSchemas = [
  z.object({id,type:z.literal('map'),address:z.string().trim().max(500).refine(value=>!value.startsWith('richtext:v1:')&&!/[\u0000-\u001f\u007f]/.test(value),'Use a plain address on one line.').default(''),height:z.number().int().min(160).max(800).default(320),showDirections:z.boolean().default(true),showAddress:z.boolean().optional(),directionsStyle:z.enum(['link','button']).optional()}).strict(),
  z.object({id,type:z.literal("video"),source:videoUrl, label:z.string().max(500).default("")}).strict(),
  z.object({id,type:z.literal("card_group"),groupId:z.string().max(100)}).strict(),
  z.object({id, type:z.literal("text"), text, textStyle:z.enum(["body","eyebrow","heading","hero_heading"]).optional(),mobileFontSize:z.number().int().min(12).max(96).optional()}).strict(),
  z.object({id, type:z.literal("image"), image:imageUrl, alignment:imageAlignmentSchema.optional(), dimensions:imageDimensionsSchema.optional(), alt:z.string().max(500), fill:z.boolean().default(false), focalX:z.number().min(0).max(100).default(50), focalY:z.number().min(0).max(100).default(50)}).strict(),
  z.object({id, type:z.literal("button"), alignment:z.enum(["left","center","right"]).optional(), action:actionSchema}).strict(),
] as const;
export const accordionAnswerElementSchema=z.discriminatedUnion("type",answerElementSchemas);
const spacingPixel=z.number().int().min(0).max(240).optional();
const rowSpacingValues={above:spacingPixel,below:spacingPixel,gap:spacingPixel,inset:spacingPixel};
const columnPaddingValues={top:spacingPixel,right:spacingPixel,bottom:spacingPixel,left:spacingPixel};
export const rowSpacingSchema=z.object({...rowSpacingValues,mobile:z.object(rowSpacingValues).strict().optional()}).strict();
export const columnPaddingSchema=z.object({...columnPaddingValues,mobile:z.object(columnPaddingValues).strict().optional(),alignToSectionEdge:z.boolean().optional(),mobileAlignToSectionEdge:z.boolean().optional()}).strict();
export const customColumnWidthsSchema = z.array(z.number().int().min(8).max(92)).min(2).max(6)
  .refine(widths => widths.reduce((total, width) => total + width, 0) === 100, 'Column widths must total 100%.');
export const accordionAnswerLayoutSchema=z.object({
 rows:z.array(z.object({id,columnWidths:z.enum(['50-50','40-60','60-40','33-67','67-33']).optional(),customColumnWidths:customColumnWidthsSchema.optional(),verticalAlign:z.enum(['top','center','bottom']).optional(),spacing:rowSpacingSchema.optional(),columns:z.array(z.object({id,padding:columnPaddingSchema.optional(),elements:z.array(accordionAnswerElementSchema).max(10)}).strict()).min(1).max(4)}).strict()).min(1).max(4),
 gap:z.number().int().min(0).max(80).default(24),padding:z.number().int().min(0).max(160).default(0),paddingX:z.number().int().min(0).max(160).optional(),paddingY:z.number().int().min(0).max(160).optional(),fullWidth:z.boolean().default(false),
}).strict();
export type AccordionAnswerLayout=z.infer<typeof accordionAnswerLayoutSchema>;
export type AccordionAnswerElement=z.infer<typeof accordionAnswerElementSchema>;
export const accordionItemSchema = z.object({
 id,title:z.string().trim().min(1).max(200).refine(value=>!value.startsWith('richtext:v1:'),'Accordion titles must be plain text.'),body:text,grid:accordionAnswerLayoutSchema.optional(),
}).strict();
export const layoutElementSchema = z.discriminatedUnion("type", [
 ...answerElementSchemas,
 allPostsSchema.extend({id}),recentPostsSchema.extend({id}), groupsElementSchema.extend({id}),
  z.object({id,type:z.enum(sermonElementTypes)}).strict(),
  z.object({id,type:z.literal('featured_events'),tagFilter:eventTagFilterSchema.optional(),count:z.number().int().min(1).max(12).optional(),order:z.enum(['soonest','latest']).optional(),emptyMessage:z.string().max(500).optional(),viewAllAction:actionSchema.refine(action=>action.kind==='screen'||/^\/(?:[a-zA-Z0-9_-]+\/?)*$/.test(action.value),'Choose a same-site page or Screen.').optional()}).strict(),
  z.object({id,type:z.literal('all_events'),tagFilter:eventTagFilterSchema.optional(),pageSize:z.number().int().min(1).max(24).optional(),order:z.enum(['soonest','latest']).optional(),emptyMessage:z.string().max(500).optional()}).strict(),
 z.object({id,type:z.literal('accordion'),labelStyle:z.enum(['default','heading']).optional(),items:z.array(accordionItemSchema).min(1).max(20),allowMultiple:z.boolean().default(false),openFirst:z.boolean().default(false)}).strict(),
]);
export const layoutSchema = z.object({
  rows:z.array(z.object({id,columnWidths:z.enum(['50-50','40-60','60-40','33-67','67-33']).optional(),customColumnWidths:customColumnWidthsSchema.optional(),verticalAlign:z.enum(['top','center','bottom']).optional(),spacing:rowSpacingSchema.optional(), columns:z.array(z.object({id,padding:columnPaddingSchema.optional(), elements:z.array(layoutElementSchema).max(20)}).strict()).min(1).max(6)}).strict()).min(1).max(20),
  gap:z.number().int().min(0).max(80).default(24),
  padding:z.number().int().min(0).max(160).default(48),
  paddingX:z.number().int().min(0).max(160).optional(),
  paddingY:z.number().int().min(0).max(160).optional(),
  fullWidth:z.boolean().default(false),
}).strict().superRefine((layout,ctx)=>{
  for(const [index,row] of layout.rows.entries())if(row.columns.length!==1&&rowHasSermonElement(row))ctx.addIssue({code:'custom',path:['rows',index,'columns'],message:'Sermon elements require a single-column row.'});
  for(const [index,row] of layout.rows.entries())if(row.columns.length!==1&&rowHasEventElement(row))ctx.addIssue({code:'custom',path:['rows',index,'columns'],message:'Event collections require a single-column row.'});
  for(const [index,row] of layout.rows.entries())if(row.columns.length!==1&&rowHasPostElement(row))ctx.addIssue({code:'custom',path:['rows',index,'columns'],message:'Post collections require a single-column row.'});
  const ids:string[]=[];let answerLeaves=0;
  for(const row of layout.rows){ids.push(row.id);for(const column of row.columns){ids.push(column.id);for(const element of column.elements){ids.push(element.id);if(element.type==='accordion')for(const item of element.items){ids.push(item.id);if(item.grid)for(const answerRow of item.grid.rows){ids.push(answerRow.id);for(const answerColumn of answerRow.columns){ids.push(answerColumn.id);for(const leaf of answerColumn.elements){ids.push(leaf.id);answerLeaves++;}}}}}}}
  if(answerLeaves>120)ctx.addIssue({code:'custom',message:'Accordion answers may contain at most 120 elements across this layout.'});
  if(new Set(ids).size!==ids.length)ctx.addIssue({code:"custom",message:"Rows, columns, elements and accordion items must have unique IDs."});
});
export type SectionLayout = z.infer<typeof layoutSchema>;
export type LayoutElement = z.infer<typeof layoutElementSchema>;

export const blockSchema = z.object({
  dimensions: imageDimensionsSchema.optional(),
  presentation:z.object({paddingX:z.number().int().min(0).max(160).optional(),paddingY:z.number().int().min(0).max(160).optional(),background:color.optional(),text:color.optional()}).strict().optional(),
  id,
  grid: layoutSchema.optional(),
  showAction: z.boolean().optional(),
  type: z.enum([
    "layout",
    "text",
    "heading",
    "list",
    "callout",
    "feature",
    "image",
    "button",
    "card_group",
    "spacer",
  ]),
  layout: z
    .enum(["plain", "lead", "card", "image-left", "image-right"])
    .default("plain"),
  text: text.default(""),
  image: imageUrl.default(""),
  alt: z.string().max(500).default(""),
  caption: text.default(""),
  groupId: z.string().max(100).default(""),
  size: z.number().int().min(16).max(240).default(64),
  action: actionSchema.default({
    label: "Learn more",
    kind: "url",
    value: "/",
  }),
}).superRefine((block,ctx)=>{if(block.type==='layout'&&!block.grid)ctx.addIssue({code:'custom',message:'A layout section needs rows and columns.'});if(block.grid&&block.type!=='layout')ctx.addIssue({code:'custom',message:'Rows and columns require a layout section.'});});

export const sectionSchema = z.object({
  backgroundMedia:sectionBackgroundSchema.optional(),
  layout: layoutSchema.optional(),
  native: nativeSectionSchema.optional(),
  id,
  type: z.enum(sectionTypes),
  anchor: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/).max(100).optional(),
  details: z.object({
    names: text.optional(),
    quote: text.optional(),
    serviceTimes: z.union([text, z.array(text).max(20)]).optional(),
    location: text.optional(),
    marqueeText: text.optional(),
    speaker: text.optional(),
    panelBackground: color.optional(),
    panelText: color.optional(),
  }).strict().optional(),
  name: label,
  hidden: z.boolean().default(false),
  eyebrow: text.default(""),
  title: text.default(""),
  body: text.default(""),
  image: imageUrl.default(""),
  imageAlt: z.string().max(500).default(""),
  appearance: appearanceSchema,
  appearanceCustomized: z.boolean().default(false),
  buttons: z.array(actionSchema).max(3).default([]),
  facts: z.array(text).max(8).default([]),
  groupId: z.string().max(100).default(""),
  items: z
    .array(z.object({ title: text, body: text, action: actionSchema, color }))
    .max(8)
    .default([]),
});
const common = {
  name: label,
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100),
};
export const editablePageSlugs = ["home"] as const;
export const pageGroups: { slug: string; name: string }[] = [];
export const pageGroupSchema = z.object({
  name: label,
  slug: common.slug.refine(
    (slug) =>
      slug !== "all" &&
      (slug === "missionary" || !isReservedRoutePath(`/${slug}`)),
    "That group URL is reserved. Choose another.",
  ),
});
export type PageGroup = z.infer<typeof pageGroupSchema>;
export const sharingSchema = z.object({title:z.string().max(160).optional(),description:z.string().max(500).optional(),image:imageUrl.optional(),imageAlt:z.string().max(300).optional()}).strict();
export const searchDescriptionSchema = z.object({
  title: z.string().max(160).optional(),
  description: z.string().max(500).optional(),
}).strict();
export const pageSeoSchema = searchDescriptionSchema.extend({
  hideFromSearch: z.boolean().optional(),
  canonicalPath: z.string().max(500).regex(/^\/(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)?\/?$/, 'Use a site path such as /visit.').refine(path => !path.startsWith('//')).optional(),
});
export type PageSeo = z.infer<typeof pageSeoSchema>;
export const contentSchema = z
  .discriminatedUnion("kind", [
    z.object({
      ...common,
      kind: z.literal("page"),
      sharing: sharingSchema.optional(),
      seo: pageSeoSchema.optional(),
      timedRedirect:timedRedirectSchema.optional(),
      blogPost: z.object({author:z.string().trim().max(160),categories:z.array(z.string().trim().min(1).max(80)).max(12),date:z.iso.date(),excerpt:z.string().max(600),image:imageUrl, imageAlt:z.string().max(300),body:text}).strict().optional(),
      linkPage: z.object({logo: imageUrl.default(""),logoAlt:z.string().max(200).default("")}).optional(),
      description: z.string().max(2000).optional(),
      group: pageGroupSchema.shape.slug.optional(),
      sections: z.array(sectionSchema).min(1).max(40),
    }),
    z.object({
      ...common,
      kind: z.literal("screen"),
      backgroundKind: z.enum(["image", "color"]).optional(),
      title: text,
      eyebrow: text,
      intro: text,
      appearance: appearanceSchema,
      blocks: z.array(blockSchema).max(40),
    }),
    z.object({
      ...common,
      kind: z.literal("card_group"),
      cardDimensions: cardDimensionsSchema.optional(),
      description: text,
      presentation: z.enum(["slides","ministries","team","beliefs","groups","teams","series"]).optional(),
      cardSize: z.enum(["small", "medium", "large"]).optional(),
      cards: z.array(cardSchema).max(100),
    }),
  ])
  .superRefine((content, ctx) => {
    const list =
      content.kind === "page"
        ? content.sections
        : content.kind === "screen"
          ? content.blocks
          : content.cards;
    if (new Set(list.map((item) => item.id)).size !== list.length)
      ctx.addIssue({
        code: "custom",
        message: "Items must have unique identifiers.",
      });
    if (content.kind === "page") {
      if(content.timedRedirect&&(content.linkPage||content.blogPost))ctx.addIssue({code:'custom',path:['timedRedirect'],message:'Timed redirects are available on ordinary Pages only.'});
      if(content.linkPage&&(content.group||content.slug==="home"||content.sections.length!==1||content.sections[0].hidden||!content.sections[0].layout||content.sections[0].layout.rows.length!==1||content.sections[0].layout.rows[0].columns.length!==1))ctx.addIssue({code:"custom",message:"Invalid Link Page layout."});
      const anchors = content.sections.map(s => s.anchor ?? s.id);
      if (new Set(anchors).size !== anchors.length) ctx.addIssue({ code: "custom", message: "Section links must be unique within a page." });
      if (
        !content.group &&
        isReservedRoutePath(`/${content.slug}`) &&
        !editablePageSlugs.includes(
          content.slug as (typeof editablePageSlugs)[number],
        )
      )
        ctx.addIssue({
          code: "custom",
          message: "This page route is not supported by the editor.",
        });
      if (
        !content.group &&
        content.slug === "home" &&
        (content.sections[0]?.type !== "hero" ||
          content.sections[0]?.hidden ||
          content.sections.filter((s) => s.type === "hero").length !== 1)
      )
        ctx.addIssue({
          code: "custom",
          message: "Keep one visible hero as the first section.",
        });
      if (!content.group && content.slug === "home")
        for (const type of ["events", "sermon", "pathway"] as const)
          if (content.sections.filter((s) => s.type === type && !(type==='events'&&s.layout)).length > 1)
            ctx.addIssue({
              code: "custom",
              message: `Only one ${type} section is allowed.`,
            });
    }
  });
export type Content = z.infer<typeof contentSchema>;
export function isFixedPage(
  page: Pick<PageContent, "group" | "slug">,
): boolean {
  void page;
  return false;
}
export type ScreenContent = Extract<Content, { kind: "screen" }>;
export type GroupContent = Extract<Content, { kind: "card_group" }>;
export type PageContent = Extract<Content, { kind: "page" }>;
export function pageKey(page: Pick<PageContent, "group" | "slug">): string {
  return "blogPost" in page && page.blogPost ? `blog/${page.slug}` : page.group ? `${page.group}/${page.slug}` : page.slug;
}
export function pagePath(page: Pick<PageContent, "group" | "slug">): string {
  return page.group || page.slug !== "home" ? `/${pageKey(page)}` : "/";
}
export type Section = z.infer<typeof sectionSchema>;
export type Appearance = z.infer<typeof appearanceSchema>;
export type ContentAction = z.infer<typeof actionSchema>;
export type ContentRecord = {
  id: string;
  version: number;
  draft: Content;
  published: Content | null;
  archived: boolean;
  updatedAt: string;
};
export type PublicContent = {
  home: PageContent;
  pages: Record<string, PageContent>;
  screens: Record<string, ScreenContent>;
  groups: Record<string, GroupContent>;
};
export const palette = [
  "#1b1c20",
  "#f5f1e9",
  "#ffffff",
  "#1d385a",
  "#ff8575",
  "#10b5ba",
  "#ffd451",
  "#a7ce97",
  "#456faa",
];
export const sectionLabels: Record<Section["type"], string> = {
  hero: "Hero",
  intro: "Welcome / introduction",
  visit: "Visit invitation",
  card_group: "Card collection",
  pathway: "Discipleship steps",
  events: "Events",
  sermon: "Latest sermon",
  cta: "Call to action",
  text: "Centered text",
  image_left: "Image on left",
  image_right: "Image on right",
  full_bleed: "Full-width image",
  pastors: "Pastors",
  marquee: "Scrolling text banner",
};
export function references(
  content: Content,
): { id: string; kind: "screen" | "card_group" | "page" }[] {
  const result: { id: string; kind: "screen" | "card_group" | "page" }[] = [];
  if(content.kind==='page'&&content.timedRedirect?.enabled&&content.timedRedirect.destination.kind==='page'&&content.timedRedirect.destination.value)result.push({id:content.timedRedirect.destination.value,kind:'page'});
  const action = (a: ContentAction) => {
    if (a.kind === "screen") result.push({ id: a.value, kind: "screen" });
  };
  if (content.kind === "card_group")
    content.cards.forEach((card) => action(card.action));
  if (content.kind === "screen")
    content.blocks.forEach((block) => {
      if(block.grid)for(const element of walkLayoutElements(block.grid)){if(element.type==='button')action(element.action);if(element.type==='featured_events'&&element.viewAllAction)action(element.viewAllAction);if(element.type==='card_group'&&element.groupId)result.push({id:element.groupId,kind:'card_group'});}
      if (block.type === "card_group")
        result.push({ id: block.groupId, kind: "card_group" });
      if (block.type === "button" || block.showAction || ["feature", "callout"].includes(block.type)) action(block.action);
    });
  if (content.kind === "page")
    content.sections.forEach((section) => {
      section.native?.groups.forEach(group => result.push({id:group.id,kind:"card_group"}));
      if (section.type === "card_group")
        result.push({ id: section.groupId, kind: "card_group" });
      if(section.layout)for(const element of walkLayoutElements(section.layout)){if(element.type==="button")action(element.action);if(element.type==='featured_events'&&element.viewAllAction)action(element.viewAllAction);if(element.type==="card_group"&&element.groupId)result.push({id:element.groupId,kind:"card_group"});}
      section.buttons.forEach(action);
      section.items.forEach((item) => action(item.action));
    });
  return result;
}
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length)
    return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
export function makeSection(type: Section["type"], itemId: string): Section {
  return sectionSchema.parse({
    id: itemId,
    type,
    name: sectionLabels[type],
    title: "Make room for *something new.*",
    body: "Add your content here.",
    appearance: appearanceSchema.parse({}),
  });
}
