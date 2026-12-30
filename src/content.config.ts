import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const blogs = defineCollection({
  loader: glob({ base: './src/content/blogs', pattern: '*.md' }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    date: z.coerce.date(),
    topic: z.string().trim().min(1),
    cover: z.string().startsWith('/images/').nullish().or(z.literal('')),
    draft: z.boolean().default(false),
  }),
})

export const collections = { blogs }
