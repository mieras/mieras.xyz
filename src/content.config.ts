import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const footer = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/footer' }),
});

const feed = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/feed' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
  }),
});

const main = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/main' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    contact: z.string(),
    linkedin: z.string().optional(),
    address: z.string().optional(),
    instagram: z.string().optional(),
    cvLabel: z.string().optional(),
    clientsTitle: z.string(),
    clientNames: z.array(z.string()),
    skillsTitle: z.string(),
    skills: z.array(z.string()),
    subtitleALabel: z.string().optional(),
    subtitleAText: z.string().optional(),
    contentAbout: z.string().optional(),
    services: z.string().optional(),
  }),
});

const marquee = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,json}', base: './src/content/marquee' }),
  schema: z.array(z.object({
    order: z.number(),
    text: z.string(),
    href: z.string().optional(),
    backgroundColor: z.string(),
    textColor: z.string().optional(),
    speed: z.number().optional(),
  })),
});

const work = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,json}', base: './src/content/work' }),
  schema: ({ image }) => z.array(z.object({
    order: z.number(),
    title: z.string(),
    /** What it is, one sentence */
    summary: z.string(),
    /** Story, two short sentences each. Leave out what is unknown, it is then hidden */
    why: z.string().optional(),
    how: z.string().optional(),
    result: z.string().optional(),
    /** Facts, also hidden when left out */
    client: z.string().optional(),
    via: z.string().optional(),
    services: z.array(z.string()),
    year: z.string().optional(),
    url: z.string().url().optional(),
    size: z.enum(['large', 'wide', 'tall', 'small']),
    backgroundColor: z.string(),
    textColor: z.string(),
    /** Tile and first slide */
    video: z.string(),
    poster: z.string(),
    /** Extra slides, 16:10 */
    media: z.array(z.object({ image: image(), alt: z.string() })).default([]),
  })),
});

const addressSchema = z.object({
  streetAddress: z.string(),
  addressLocality: z.string(),
  addressRegion: z.string(),
  postalCode: z.string(),
  addressCountry: z.string(),
});

const seo = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,json}', base: './src/content/seo' }),
  schema: z.object({
    person: z.object({
      name: z.string(),
      jobTitle: z.string(),
      gender: z.string().optional(),
      email: z.string(),
      birthDate: z.string().optional(),
      birthPlace: z.string().optional(),
      url: z.string(),
      address: addressSchema,
    }),
    organization: z.object({
      name: z.string(),
      url: z.string(),
      metaTitle: z.string().optional(),
      metaDescription: z.string().optional(),
      sameAs: z.array(z.string()).optional(),
      logo: z.string().optional(),
      description: z.string(),
      email: z.string(),
      hasMap: z.string().optional(),
      latitude: z.string().optional(),
      longitude: z.string().optional(),
      openingHours: z.array(z.string()).optional(),
      address: addressSchema,
    }),
  }),
});

const titled = z.object({ title: z.string(), body: z.string() });

const services = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,json}', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    /** Search result and browser tab; keep under 60 characters with the name */
    metaTitle: z.string().optional(),
    subtitle: z.string(),
    metaDescription: z.string(),
    cta: z.object({ label: z.string(), subject: z.string() }),
    intro: z.string(),
    heading: z.string(),
    heroCta: z.string(),
    stackTitle: z.string(),
    stackIntro: z.string(),
    stack: z.array(z.object({
      name: z.string(),
      role: z.string(),
      url: z.string().url(),
      body: z.string(),
      specs: z.array(z.string()),
    })),
    featuresTitle: z.string(),
    featuresIntro: z.string(),
    features: z.array(titled),
    processTitle: z.string(),
    processIntro: z.string(),
    process: z.array(titled),
    estimatorTitle: z.string(),
    estimatorIntro: z.string(),
    leadWeeks: z.number(),
    typesTitle: z.string(),
    types: z.array(z.object({
      id: z.string(),
      name: z.string(),
      for: z.string(),
      package: z.string(),
      care: z.string(),
      addons: z.record(z.string(), z.number()).optional(),
    })),
    packagesTitle: z.string(),
    packages: z.array(z.object({
      id: z.string(),
      name: z.string(),
      for: z.string(),
      price: z.number(),
      weeks: z.tuple([z.number(), z.number()]),
      care: z.string(),
      featured: z.boolean().optional(),
      items: z.array(z.string()),
    })),
    addonsTitle: z.string(),
    addons: z.array(z.object({
      id: z.string(),
      name: z.string(),
      body: z.string(),
      once: z.number().optional(),
      monthly: z.number().optional(),
      weeks: z.number().optional(),
      quantity: z.boolean().optional(),
      note: z.string().optional(),
    })),
    addonsNote: z.string(),
    careTitle: z.string(),
    careIntro: z.string(),
    detailsTitle: z.string(),
    detailsIntro: z.string(),
    detailsTiming: z.array(z.string()),
    detailsPrivacy: z.string(),
    detailsSubmit: z.string(),
    detailsSuccess: z.string(),
    detailsError: z.string(),
    plans: z.array(z.object({
      id: z.string(),
      name: z.string(),
      for: z.string(),
      monthly: z.number(),
      yearly: z.number(),
      // Only selectable with this starting point (type id), e.g. Personal → personal
      onlyFor: z.string().optional(),
      items: z.array(z.string()),
    })),
    stripsTitle: z.string(),
    stripsIntro: z.string(),
    strips: z.array(z.object({ name: z.string(), strips: z.number(), price: z.number() })),
    stripsNote: z.string(),
    faqTitle: z.string(),
    faqIntro: z.string(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })),
    finePrint: z.array(z.string()),
  }),
});

const terms = defineCollection({
  loader: glob({ pattern: '**/*.{yaml,json}', base: './src/content/terms' }),
  schema: z.object({
    title: z.string(),
    metaDescription: z.string(),
    version: z.string(),
    updated: z.coerce.date(),
    intro: z.string(),
    printLabel: z.string(),
    sections: z.array(z.object({ title: z.string(), items: z.array(z.string()) })),
  }),
});

export const collections = { work, footer, feed, main, marquee, seo, services, terms };
