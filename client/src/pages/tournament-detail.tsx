import { Layout } from "@/components/layout";
import { useTournament, useAddParticipant, useRemoveParticipant, useGenerateBracket, useUpdateTournament, useDeleteTournament } from "@/hooks/use-tournaments";
import { BracketView } from "@/components/bracket-view";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useRoute, useLocation } from "wouter";
import { Loader2, Trash2, Trophy, Users, PlayCircle, Settings, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export default function TournamentDetail() {
  const [match, params] = useRoute("/tournaments/:id");
  const id = parseInt(params?.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  
  const { data: tournament, isLoading } = useTournament(id);
  const deleteTournament = useDeleteTournament();
  const updateTournament = useUpdateTournament();
  const generateBracket = useGenerateBracket();

  if (isLoading) {
    return (
      <Layout>
        <div className="h-[80vh] flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!tournament) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Tournament not found</h1>
          <Button onClick={() => setLocation("/dashboard")}>Return to Dashboard</Button>
        </div>
      </Layout>
    );
  }

  const isOwner = user?.id === tournament.createdById;

  const handleStartTournament = () => {
    if (tournament.participants.length < 2) return;
    generateBracket.mutate(id, {
      onSuccess: () => {
        updateTournament.mutate({ id, status: 'active' });
      }
    });
  };

  const handleDelete = () => {
    deleteTournament.mutate(id, {
      onSuccess: () => setLocation("/dashboard")
    });
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" size="sm" className="mb-6 pl-0 hover:bg-transparent hover:text-primary" onClick={() => setLocation("/dashboard")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-display font-bold">{tournament.name}</h1>
              <Badge variant={
                tournament.status === 'active' ? "default" : 
                tournament.status === 'completed' ? "secondary" : "outline"
              }>
                {tournament.status.toUpperCase()}
              </Badge>
            </div>
            <p className="text-muted-foreground">{tournament.description || "Single Elimination Tournament"}</p>
          </div>

          {isOwner && (
            <div className="flex items-center gap-3">
              {tournament.status === 'draft' && (
                <Button 
                  onClick={handleStartTournament}
                  disabled={tournament.participants.length < 2 || generateBracket.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {generateBracket.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PlayCircle className="w-4 h-4 mr-2" />}
                  Start Tournament
                </Button>
              )}
              
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="icon">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete the tournament and all associated data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>

        <Tabs defaultValue="bracket" className="space-y-6">
          <TabsList className="bg-muted/50 p-1 rounded-lg">
            <TabsTrigger value="bracket" className="px-6 gap-2"><Trophy className="w-4 h-4" /> Bracket</TabsTrigger>
            <TabsTrigger value="participants" className="px-6 gap-2"><Users className="w-4 h-4" /> Participants</TabsTrigger>
            <TabsTrigger value="settings" className="px-6 gap-2"><Settings className="w-4 h-4" /> Details</TabsTrigger>
          </TabsList>

          <TabsContent value="bracket" className="min-h-[400px]">
            <div className="bg-card border border-border/50 rounded-xl p-4 md:p-8 shadow-inner bg-gradient-to-br from-card to-background">
              <BracketView matches={tournament.matches} canEdit={isOwner} />
            </div>
          </TabsContent>

          <TabsContent value="participants">
            <ParticipantsManager tournament={tournament} isOwner={isOwner} />
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Tournament Settings</CardTitle>
                <CardDescription>Format and basic information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <Label>Format</Label>
                  <Input value="Single Elimination" disabled />
                </div>
                <div className="grid gap-2">
                  <Label>Created On</Label>
                  <Input value={new Date(tournament.createdAt).toLocaleDateString()} disabled />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

function ParticipantsManager({ tournament, isOwner }: { tournament: any, isOwner: boolean }) {
  const [name, setName] = useState("");
  const addParticipant = useAddParticipant();
  const removeParticipant = useRemoveParticipant();

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    addParticipant.mutate({ 
      tournamentId: tournament.id, 
      data: { name: name.trim() } 
    }, {
      onSuccess: () => setName("")
    });
  };

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Participants ({tournament.participants.length})</CardTitle>
          <CardDescription>Players registered for this tournament</CardDescription>
        </CardHeader>
        <CardContent>
          {tournament.participants.length === 0 ? (
            <p className="text-muted-foreground italic py-8 text-center">No participants added yet.</p>
          ) : (
            <ul className="space-y-2">
              {tournament.participants.map((p: any, i: number) => (
                <li key={p.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-transparent hover:border-border transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded bg-primary/20 text-primary text-xs flex items-center justify-center font-bold">
                      {i + 1}
                    </span>
                    <span className="font-medium">{p.name}</span>
                  </div>
                  {isOwner && tournament.status === 'draft' && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => removeParticipant.mutate({ tournamentId: tournament.id, participantId: p.id })}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {isOwner && tournament.status === 'draft' && (
        <Card>
          <CardHeader>
            <CardTitle>Add Player</CardTitle>
            <CardDescription>Enter player or team name</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input 
                  id="name" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="e.g. Team Liquid" 
                />
              </div>
              <Button type="submit" className="w-full" disabled={addParticipant.isPending}>
                {addParticipant.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                Add Participant
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { Plus } from "lucide-react";
