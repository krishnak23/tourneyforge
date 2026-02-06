import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type CreateTournamentRequest, type AddParticipantRequest, type UpdateMatchRequest, type InsertTournament, type InsertParticipant } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

// ============================================
// TOURNAMENTS
// ============================================

export function useTournaments() {
  return useQuery({
    queryKey: [api.tournaments.list.path],
    queryFn: async () => {
      const res = await fetch(api.tournaments.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch tournaments");
      return api.tournaments.list.responses[200].parse(await res.json());
    },
  });
}

export function useTournament(id: number) {
  return useQuery({
    queryKey: [api.tournaments.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.tournaments.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch tournament");
      return api.tournaments.get.responses[200].parse(await res.json());
    },
    enabled: !isNaN(id),
  });
}

export function useCreateTournament() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateTournamentRequest) => {
      const validated = api.tournaments.create.input.parse(data);
      const res = await fetch(api.tournaments.create.path, {
        method: api.tournaments.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create tournament");
      return api.tournaments.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.tournaments.list.path] });
      toast({ title: "Success", description: "Tournament created successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}

export function useUpdateTournament() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertTournament> & { status?: string }) => {
      const url = buildUrl(api.tournaments.update.path, { id });
      const res = await fetch(url, {
        method: api.tournaments.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update tournament");
      return api.tournaments.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.tournaments.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.tournaments.get.path, data.id] });
      toast({ title: "Success", description: "Tournament updated" });
    },
  });
}

export function useDeleteTournament() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.tournaments.delete.path, { id });
      const res = await fetch(url, { 
        method: api.tournaments.delete.method,
        credentials: "include" 
      });
      if (!res.ok) throw new Error("Failed to delete tournament");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.tournaments.list.path] });
      toast({ title: "Deleted", description: "Tournament removed" });
    },
  });
}

// ============================================
// PARTICIPANTS
// ============================================

export function useAddParticipant() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ tournamentId, data }: { tournamentId: number; data: AddParticipantRequest }) => {
      const url = buildUrl(api.tournaments.addParticipant.path, { id: tournamentId });
      const res = await fetch(url, {
        method: api.tournaments.addParticipant.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to add participant");
      return api.tournaments.addParticipant.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.tournaments.get.path, variables.tournamentId] });
      toast({ title: "Added", description: "Participant added to tournament" });
    },
  });
}

export function useRemoveParticipant() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ tournamentId, participantId }: { tournamentId: number; participantId: number }) => {
      const url = buildUrl(api.tournaments.removeParticipant.path, { id: tournamentId, participantId });
      const res = await fetch(url, { 
        method: api.tournaments.removeParticipant.method,
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to remove participant");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.tournaments.get.path, variables.tournamentId] });
      toast({ title: "Removed", description: "Participant removed" });
    },
  });
}

// ============================================
// BRACKETS & MATCHES
// ============================================

export function useGenerateBracket() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (tournamentId: number) => {
      const url = buildUrl(api.tournaments.generateBracket.path, { id: tournamentId });
      const res = await fetch(url, { 
        method: api.tournaments.generateBracket.method,
        credentials: "include"
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to generate bracket");
      }
      return api.tournaments.generateBracket.responses[200].parse(await res.json());
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: [api.tournaments.get.path, id] });
      toast({ title: "Bracket Generated", description: "Let the games begin!" });
    },
    onError: (err) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });
}

export function useUpdateMatch() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateMatchRequest }) => {
      const url = buildUrl(api.matches.update.path, { id });
      const res = await fetch(url, {
        method: api.matches.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update match");
      return api.matches.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      // Invalidate the tournament that contains this match
      queryClient.invalidateQueries({ queryKey: [api.tournaments.get.path, data.tournamentId] });
      toast({ title: "Match Updated", description: "Score recorded" });
    },
  });
}
