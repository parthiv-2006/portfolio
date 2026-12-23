import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      published: z.boolean().default(true),
      title: z.string(),
      shortTitle: z.string(),
      summary: z.string(),
      problem: z.string(),
      decision: z.string(),
      description: z.string().max(160),
      role: z.string(),
      team: z.string(),
      timeline: z.string(),
      result: z.string(),
      figure: z.enum(['foundry', 'leaseguard']),
      figureCaption: z.string(),
      ogImage: z.string(),
      liveUrl: z.string().url().optional(),
      codeUrl: z.string().url().optional(),
      images: z
        .array(z.object({ src: image(), alt: z.string(), caption: z.string() }))
        .default([]),
    }),
});

export const collections = { work };
