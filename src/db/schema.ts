import { pgEnum, pgTable, serial, varchar, integer, timestamp, jsonb, foreignKey, text } from 'drizzle-orm/pg-core';

export const matchStatus = pgEnum('match_status', ['scheduled', 'live', 'finished']);

export const matches = pgTable(
  'matches',
  {
    id: serial('id').primaryKey(),
    sport: varchar('sport', { length: 100 }).notNull(),
    homeTeam: varchar('home_team', { length: 255 }).notNull(),
    awayTeam: varchar('away_team', { length: 255 }).notNull(),
    status: matchStatus('status').default('scheduled').notNull(),
    startTime: timestamp('start_time').notNull(),
    endTime: timestamp('end_time'),
    homeScore: integer('home_score').default(0).notNull(),
    awayScore: integer('away_score').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  }
);

export const commentary = pgTable(
  'commentary',
  {
    id: serial('id').primaryKey(),
    matchId: integer('match_id').notNull(),
    minute: integer('minute'),
    sequence: integer('sequence').notNull(),
    period: varchar('period', { length: 50 }),
    eventType: varchar('event_type', { length: 100 }).notNull(),
    actor: varchar('actor', { length: 255 }),
    team: varchar('team', { length: 255 }),
    message: text('message').notNull(),
    metadata: jsonb('metadata'),
    tags: text('tags'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    matchIdFk: foreignKey({
      columns: [table.matchId],
      foreignColumns: [matches.id],
    }),
  })
);

export type Match = typeof matches.$inferSelect;
export type NewMatch = typeof matches.$inferInsert;
export type Commentary = typeof commentary.$inferSelect;
export type NewCommentary = typeof commentary.$inferInsert;
