import { createAgent } from '@lucid-agents/core';
import { createAgentApp } from '@lucid-agents/hono';
import { http } from '@lucid-agents/http';
import { payments, paymentsFromEnv } from '@lucid-agents/payments';
import { z } from 'zod';
import { validateIban, lookupBic } from './validate';

export { validateIban, lookupBic } from './validate';

const agent = await createAgent({
  name: 'iban-bic-lookup',
  version: '1.0.0',
  description: 'IBAN validation and BIC/SWIFT bank lookup API',
})
  .use(http())
  .use(payments({ config: paymentsFromEnv() }))
  .build();

const { app, addEntrypoint } = await createAgentApp(agent);

// IBAN validation - $0.002/call
addEntrypoint({
  key: 'iban',
  description: 'Validate an IBAN and get bank details',
  price: '0.002',
  input: z.object({ iban: z.string().min(1) }),
  output: z.object({
    iban: z.string(),
    valid: z.boolean(),
    formatted: z.string().nullable(),
    country: z.string().nullable(),
    countryCode: z.string().nullable(),
    checkDigits: z.string().nullable(),
    bban: z.string().nullable(),
    bank: z.object({
      bic: z.string(),
      name: z.string().nullable(),
      branch: z.string().nullable(),
      city: z.string().nullable(),
    }).nullable(),
    sepaCompliant: z.boolean(),
    currency: z.string().nullable(),
    reason: z.string().nullable(),
    freshness: z.string(),
  }),
  handler: async (ctx) => {
    return { output: validateIban(ctx.input.iban) };
  },
});

// BIC lookup - $0.001/call
addEntrypoint({
  key: 'bic',
  description: 'Look up bank info by BIC/SWIFT code',
  price: '0.001',
  input: z.object({ bic: z.string().min(1) }),
  output: z.object({
    bic: z.string(),
    valid: z.boolean(),
    bank: z.object({
      name: z.string(),
      branch: z.string().nullable(),
      city: z.string().nullable(),
    }).nullable(),
    country: z.string().nullable(),
    countryCode: z.string().nullable(),
    reason: z.string().nullable(),
    freshness: z.string(),
  }),
  handler: async (ctx) => {
    return { output: lookupBic(ctx.input.bic) };
  },
});

// Combined validation - $0.002/call
addEntrypoint({
  key: 'validate',
  description: 'Validate both IBAN and BIC',
  price: '0.002',
  input: z.object({
    iban: z.string().optional(),
    bic: z.string().optional(),
  }),
  output: z.object({
    iban: z.any().nullable(),
    bic: z.any().nullable(),
    freshness: z.string(),
  }),
  handler: async (ctx) => {
    const ibanResult = ctx.input.iban ? validateIban(ctx.input.iban) : null;
    const bicResult = ctx.input.bic ? lookupBic(ctx.input.bic) : null;
    return {
      output: {
        iban: ibanResult,
        bic: bicResult,
        freshness: new Date().toISOString(),
      },
    };
  },
});

const port = Number(process.env.PORT ?? 3000);
const server = Bun.serve({ port, fetch: app.fetch });

console.log(`IBAN/BIC Lookup agent running at http://${server.hostname}:${server.port}`);
console.log(`  POST /entrypoints/iban/invoke - $0.002/call`);
console.log(`  POST /entrypoints/bic/invoke - $0.001/call`);
console.log(`  POST /entrypoints/validate/invoke - $0.002/call`);
console.log(`  GET  /health - free`);
