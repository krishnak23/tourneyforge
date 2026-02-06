import { z } from 'zod';
import { insertTournamentSchema, tournaments, participants, matches } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  tournaments: {
    list: {
      method: 'GET' as const,
      path: '/api/tournaments',
      responses: {
        200: z.array(z.custom<typeof tournaments.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/tournaments/:id',
      responses: {
        200: z.custom<typeof tournaments.$inferSelect & { participants: typeof participants.$inferSelect[]; matches: typeof matches.$inferSelect[] }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tournaments',
      input: insertTournamentSchema,
      responses: {
        201: z.custom<typeof tournaments.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.internal, // Unauthorized
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/tournaments/:id',
      input: insertTournamentSchema.partial(),
      responses: {
        200: z.custom<typeof tournaments.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/tournaments/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    addParticipant: {
      method: 'POST' as const,
      path: '/api/tournaments/:id/participants',
      input: z.object({ name: z.string(), seed: z.number().optional() }),
      responses: {
        201: z.custom<typeof participants.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    removeParticipant: {
      method: 'DELETE' as const,
      path: '/api/tournaments/:id/participants/:participantId',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    generateBracket: {
      method: 'POST' as const,
      path: '/api/tournaments/:id/generate-bracket',
      responses: {
        200: z.array(z.custom<typeof matches.$inferSelect>()),
        400: z.object({ message: z.string() }), // E.g. not enough players
        404: errorSchemas.notFound,
      },
    },
  },
  matches: {
    update: {
      method: 'PATCH' as const,
      path: '/api/matches/:id',
      input: z.object({
        scoreP1: z.number().optional(),
        scoreP2: z.number().optional(),
        winnerId: z.number().optional().nullable(),
        status: z.enum(['scheduled', 'in_progress', 'completed']).optional(),
      }),
      responses: {
        200: z.custom<typeof matches.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
