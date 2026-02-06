import { pgTable, text, serial, integer, boolean, timestamp, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";

// Export auth models so they are included in the schema
export * from "./models/auth";

// === TABLE DEFINITIONS ===

export const tournaments = pgTable("tournaments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  format: text("format").notNull().default("single_elimination"), // single_elimination, round_robin
  status: text("status").notNull().default("draft"), // draft, active, completed
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const participants = pgTable("participants", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  seed: integer("seed"), // 1, 2, 3...
  createdAt: timestamp("created_at").defaultNow(),
});

export const matches = pgTable("matches", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: 'cascade' }),
  round: integer("round").notNull(), // 1 (Final), 2 (Semis), etc. or 1, 2, 3 increasing
  matchNumber: integer("match_number").notNull(), // Unique index within the round
  player1Id: integer("player1_id").references(() => participants.id), // Nullable for TBD
  player2Id: integer("player2_id").references(() => participants.id),
  winnerId: integer("winner_id").references(() => participants.id),
  scoreP1: integer("score_p1").default(0),
  scoreP2: integer("score_p2").default(0),
  status: text("status").default("scheduled"), // scheduled, in_progress, completed
  nextMatchId: integer("next_match_id"), // Pointer to the next match in the bracket
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const tournamentsRelations = relations(tournaments, ({ one, many }) => ({
  creator: one(users, {
    fields: [tournaments.createdById],
    references: [users.id],
  }),
  participants: many(participants),
  matches: many(matches),
}));

export const participantsRelations = relations(participants, ({ one, many }) => ({
  tournament: one(tournaments, {
    fields: [participants.tournamentId],
    references: [tournaments.id],
  }),
}));

export const matchesRelations = relations(matches, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [matches.tournamentId],
    references: [tournaments.id],
  }),
  player1: one(participants, {
    fields: [matches.player1Id],
    references: [participants.id],
    relationName: "player1_match"
  }),
  player2: one(participants, {
    fields: [matches.player2Id],
    references: [participants.id],
    relationName: "player2_match"
  }),
  winner: one(participants, {
    fields: [matches.winnerId],
    references: [participants.id],
    relationName: "winner_match"
  }),
}));

// === BASE SCHEMAS ===

export const insertTournamentSchema = createInsertSchema(tournaments).omit({ id: true, createdAt: true, createdById: true });
export const insertParticipantSchema = createInsertSchema(participants).omit({ id: true, createdAt: true });
export const insertMatchSchema = createInsertSchema(matches).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===

export type Tournament = typeof tournaments.$inferSelect;
export type InsertTournament = z.infer<typeof insertTournamentSchema>;

export type Participant = typeof participants.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;

export type Match = typeof matches.$inferSelect & {
  player1?: Participant | null;
  player2?: Participant | null;
  winner?: Participant | null;
};
export type InsertMatch = z.infer<typeof insertMatchSchema>;

export type CreateTournamentRequest = InsertTournament;
export type UpdateTournamentRequest = Partial<InsertTournament> & { status?: string };

export type AddParticipantRequest = { name: string; seed?: number };
export type UpdateMatchRequest = {
  scoreP1?: number;
  scoreP2?: number;
  winnerId?: number | null;
  status?: string;
};

export type TournamentResponse = Tournament & { participantCount?: number };
export type TournamentDetailResponse = Tournament & { participants: Participant[]; matches: Match[] };
