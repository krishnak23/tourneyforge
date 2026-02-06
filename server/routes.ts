import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // === Tournaments ===

  // List tournaments (Public for now, or filter by user if logged in)
  app.get(api.tournaments.list.path, async (req, res) => {
    // If authenticated, we could show only their tournaments, or all public ones
    // For now, let's show all tournaments but maybe mark which ones are yours
    const userId = (req.user as any)?.claims?.sub;
    const tournaments = await storage.getTournaments(userId);
    res.json(tournaments);
  });

  // Get single tournament details
  app.get(api.tournaments.get.path, async (req, res) => {
    const id = Number(req.params.id);
    const tournament = await storage.getTournament(id);
    if (!tournament) {
      return res.status(404).json({ message: "Tournament not found" });
    }
    const participants = await storage.getParticipants(id);
    const matches = await storage.getMatches(id);
    
    res.json({ ...tournament, participants, matches });
  });

  // Create Tournament (Protected)
  app.post(api.tournaments.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.tournaments.create.input.parse(req.body);
      const userId = (req.user as any).claims.sub;
      const tournament = await storage.createTournament({ ...input, createdById: userId });
      res.status(201).json(tournament);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Add Participant (Protected - Owner only ideally, but simplified for MVP)
  app.post(api.tournaments.addParticipant.path, isAuthenticated, async (req, res) => {
    try {
      const tournamentId = Number(req.params.id);
      const input = api.tournaments.addParticipant.input.parse(req.body);
      
      const tournament = await storage.getTournament(tournamentId);
      if (!tournament) return res.status(404).json({ message: "Tournament not found" });
      
      // Check ownership
      const userId = (req.user as any).claims.sub;
      if (tournament.createdById !== userId) {
        return res.status(403).json({ message: "Only the creator can add participants" });
      }

      const participant = await storage.addParticipant({ ...input, tournamentId });
      res.status(201).json(participant);
    } catch (err) {
       if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

   // Generate Bracket (Protected)
  app.post(api.tournaments.generateBracket.path, isAuthenticated, async (req, res) => {
    try {
      const tournamentId = Number(req.params.id);
      const tournament = await storage.getTournament(tournamentId);
      if (!tournament) return res.status(404).json({ message: "Tournament not found" });

      // Check ownership
      const userId = (req.user as any).claims.sub;
      if (tournament.createdById !== userId) {
        return res.status(403).json({ message: "Only the creator can generate brackets" });
      }

      const participants = await storage.getParticipants(tournamentId);
      if (participants.length < 2) {
        return res.status(400).json({ message: "Need at least 2 participants to generate a bracket" });
      }

      // Clear existing matches if any (simple reset)
      await storage.deleteMatchesByTournament(tournamentId);

      // Simple Single Elimination Logic
      // 1. Shuffle or use seeds (using simple order for now)
      // 2. Create matches for Round 1
      const shuffled = [...participants]; // Assume sorted by seed if provided, or shuffle here if random
      
      const matchesToCreate: any[] = [];
      const numParticipants = shuffled.length;
      
      // Basic Power of 2 check for MVP simplicity, handling byes is complex
      // For MVP, just pair them up sequentially. If odd, last one gets a bye (simplification: strict pairs for now)
      
      // Very basic bracket generation:
      // Round 1: P1 vs P2, P3 vs P4...
      
      for (let i = 0; i < numParticipants; i += 2) {
        if (i + 1 < numParticipants) {
           matchesToCreate.push({
             tournamentId,
             round: 1,
             matchNumber: (i / 2) + 1,
             player1Id: shuffled[i].id,
             player2Id: shuffled[i+1].id,
             status: 'scheduled'
           });
        } else {
           // Odd one out - auto advance? For MVP ignore or bye.
           // Let's just say "Bye" logic is: create a match with winner already set?
           // Or just leave them for next round? 
           // Simplest: Create match with empty P2 and auto-set P1 as winner.
           matchesToCreate.push({
             tournamentId,
             round: 1,
             matchNumber: (i / 2) + 1,
             player1Id: shuffled[i].id,
             player2Id: null,
             winnerId: shuffled[i].id, // Auto win
             status: 'completed',
             scoreP1: 1,
             scoreP2: 0
           });
        }
      }
      
      // Future rounds placeholders? 
      // For a real bracket, we need to know how many rounds.
      // MVP: Just generate Round 1. Winners of Round 1 will need to be manually paired or we need a proper tree structure.
      // Let's generate a proper tree structure if possible.
      // Next Match ID logic is needed for auto-advancement.

      const createdMatches = await storage.createMatches(matchesToCreate);
      
      // Update tournament status
      await storage.updateTournament(tournamentId, { status: "active" });

      res.json(createdMatches);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Failed to generate bracket" });
    }
  });


  // Update Match (Score/Winner)
  app.patch(api.matches.update.path, isAuthenticated, async (req, res) => {
    try {
      const matchId = Number(req.params.id);
      const input = api.matches.update.input.parse(req.body);
      
      const match = await storage.getMatch(matchId);
      if (!match) return res.status(404).json({ message: "Match not found" });

      const tournament = await storage.getTournament(match.tournamentId);
       // Check ownership
      const userId = (req.user as any).claims.sub;
      if (tournament?.createdById !== userId) {
        return res.status(403).json({ message: "Only the creator can update matches" });
      }

      const updatedMatch = await storage.updateMatch(matchId, input);
      
      // Check if we need to advance winner?
      // For MVP, we aren't linking matches automatically yet (nextMatchId is null).
      // User might have to manually create next round or we just track scores.

      res.json(updatedMatch);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Seed Data (on startup)
  try {
    const existingTournaments = await storage.getTournaments();
    if (existingTournaments.length === 0) {
      console.log("Seeding database...");
      // Create a demo user if we could, but auth users are external.
      // We'll just create a tournament without a creator for demo purposes (or effectively "public")
      // Actually, our schema allows null createdBy? No, let's check schema.
      // createdById: varchar("created_by_id").references(() => users.id),
      // It is nullable by default in drizzle unless .notNull() is specified.
      // In shared/schema.ts: createdById: varchar("created_by_id").references(() => users.id),
      // It is NOT marked .notNull(). So we can create one.

      const tournament = await storage.createTournament({
        name: "Replit Cup 2024",
        description: "The biggest tournament of the year. Winner takes all!",
        format: "single_elimination",
        status: "draft"
      });

      // Add participants
      const p1 = await storage.addParticipant({ name: "Team Alpha", seed: 1, tournamentId: tournament.id });
      const p2 = await storage.addParticipant({ name: "Team Beta", seed: 2, tournamentId: tournament.id });
      const p3 = await storage.addParticipant({ name: "Team Gamma", seed: 3, tournamentId: tournament.id });
      const p4 = await storage.addParticipant({ name: "Team Delta", seed: 4, tournamentId: tournament.id });
      
      console.log("Seeded tournament:", tournament.name);
    }
  } catch (err) {
    console.error("Seeding failed:", err);
  }

  return httpServer;
}
