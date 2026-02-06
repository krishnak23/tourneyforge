import { db } from "./db";
import {
  users, tournaments, participants, matches,
  type User, type InsertUser,
  type Tournament, type InsertTournament,
  type Participant, type InsertParticipant,
  type Match, type InsertMatch,
  type UpdateMatchRequest
} from "@shared/schema";
import { eq, and, asc } from "drizzle-orm";
import { authStorage } from "./replit_integrations/auth/storage";

export interface IStorage {
  // Auth methods (proxied)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: InsertUser): Promise<User>;

  // Tournament methods
  getTournaments(userId?: string): Promise<Tournament[]>;
  getTournament(id: number): Promise<Tournament | undefined>;
  createTournament(tournament: InsertTournament): Promise<Tournament>;
  updateTournament(id: number, updates: Partial<InsertTournament>): Promise<Tournament>;
  deleteTournament(id: number): Promise<void>;

  // Participant methods
  getParticipants(tournamentId: number): Promise<Participant[]>;
  addParticipant(participant: InsertParticipant): Promise<Participant>;
  removeParticipant(id: number): Promise<void>;

  // Match methods
  getMatches(tournamentId: number): Promise<Match[]>;
  createMatches(matches: InsertMatch[]): Promise<Match[]>;
  updateMatch(id: number, updates: UpdateMatchRequest): Promise<Match>;
  getMatch(id: number): Promise<Match | undefined>;
  deleteMatchesByTournament(tournamentId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Auth Delegates
  async getUser(id: string): Promise<User | undefined> {
    return authStorage.getUser(id);
  }
  async upsertUser(user: InsertUser): Promise<User> {
    return authStorage.upsertUser(user);
  }

  // Tournaments
  async getTournaments(userId?: string): Promise<Tournament[]> {
    if (userId) {
      return await db.select().from(tournaments).where(eq(tournaments.createdById, userId));
    }
    return await db.select().from(tournaments);
  }

  async getTournament(id: number): Promise<Tournament | undefined> {
    const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, id));
    return tournament;
  }

  async createTournament(tournament: InsertTournament): Promise<Tournament> {
    const [newTournament] = await db.insert(tournaments).values(tournament).returning();
    return newTournament;
  }

  async updateTournament(id: number, updates: Partial<InsertTournament>): Promise<Tournament> {
    const [updated] = await db.update(tournaments)
      .set(updates)
      .where(eq(tournaments.id, id))
      .returning();
    return updated;
  }

  async deleteTournament(id: number): Promise<void> {
    await db.delete(tournaments).where(eq(tournaments.id, id));
  }

  // Participants
  async getParticipants(tournamentId: number): Promise<Participant[]> {
    return await db.select().from(participants)
      .where(eq(participants.tournamentId, tournamentId))
      .orderBy(asc(participants.seed));
  }

  async addParticipant(participant: InsertParticipant): Promise<Participant> {
    const [newParticipant] = await db.insert(participants).values(participant).returning();
    return newParticipant;
  }

  async removeParticipant(id: number): Promise<void> {
    await db.delete(participants).where(eq(participants.id, id));
  }

  // Matches
  async getMatches(tournamentId: number): Promise<Match[]> {
    return await db.query.matches.findMany({
      where: eq(matches.tournamentId, tournamentId),
      with: {
        player1: true,
        player2: true,
        winner: true
      },
      orderBy: [asc(matches.round), asc(matches.matchNumber)]
    });
  }

  async createMatches(newMatches: InsertMatch[]): Promise<Match[]> {
    if (newMatches.length === 0) return [];
    return await db.insert(matches).values(newMatches).returning();
  }

  async updateMatch(id: number, updates: UpdateMatchRequest): Promise<Match> {
    const [updated] = await db.update(matches)
      .set(updates)
      .where(eq(matches.id, id))
      .returning();
    return updated;
  }

  async getMatch(id: number): Promise<Match | undefined> {
    return await db.query.matches.findFirst({
      where: eq(matches.id, id),
      with: {
        player1: true,
        player2: true,
        winner: true
      }
    });
  }

  async deleteMatchesByTournament(tournamentId: number): Promise<void> {
    await db.delete(matches).where(eq(matches.tournamentId, tournamentId));
  }
}

export const storage = new DatabaseStorage();
