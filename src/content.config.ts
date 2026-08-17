import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const metric = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
});

const work = defineCollection({
  loader: glob({ base: './src/content/work', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string().min(1),
    // The one-line argument, not a description. Shown on the home page.
    thesis: z.string().min(1).max(160),
    period: z.string().min(1),
    role: z.string().min(1),
    status: z.enum(['production', 'research', 'prototype', 'archived']),
    stack: z.array(z.string().min(1)).min(1),
    // Exactly the two figures that carry the argument on the home page.
    headline: z.tuple([metric, metric]),
    metrics: z.array(metric).default([]),
    featured: z.boolean().default(false),
    // Sort key for the work index; lower wins.
    order: z.number().int(),
    description: z.string().min(40).max(180),
    href: z.url().optional(),
    // Author-only checklist. Never rendered.
    verify: z.array(z.string()).default([]),
  }),
});

const notes = defineCollection({
  loader: glob({ base: './src/content/notes', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string().min(1),
    date: z.coerce.date(),
    // A "changed my mind" entry states both positions up front.
    before: z.string().min(1),
    after: z.string().min(1),
    description: z.string().min(40).max(180),
  }),
});

export const collections = { work, notes };
