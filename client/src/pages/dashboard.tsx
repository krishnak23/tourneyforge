import { Layout } from "@/components/layout";
import { useTournaments, useCreateTournament } from "@/hooks/use-tournaments";
import { Button } from "@/components/ui/button";
import { Plus, Loader2, Calendar, Users, Trophy } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const createTournamentSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters"),
  description: z.string().optional(),
  format: z.string().default("single_elimination"),
});

export default function Dashboard() {
  const { data: tournaments, isLoading } = useTournaments();
  const [open, setOpen] = useState(false);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Your Tournaments</h1>
            <p className="text-muted-foreground mt-1">Manage and track your events</p>
          </div>
          
          <CreateTournamentDialog open={open} onOpenChange={setOpen} />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : tournaments?.length === 0 ? (
          <div className="text-center py-20 bg-card border border-border/50 rounded-2xl">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
              <Trophy className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-2">No tournaments yet</h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              Get started by creating your first tournament bracket. It only takes a minute.
            </p>
            <Button onClick={() => setOpen(true)}>Create Tournament</Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournaments?.map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

function TournamentCard({ tournament }: { tournament: any }) {
  return (
    <Link href={`/tournaments/${tournament.id}`} className="block h-full">
      <div className="bg-card border border-border hover:border-primary/50 rounded-xl p-6 h-full transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer flex flex-col">
        <div className="flex justify-between items-start mb-4">
          <div className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">
            {tournament.format.replace('_', ' ')}
          </div>
          <span className={cn(
            "text-xs font-bold px-2 py-1 rounded uppercase tracking-wider",
            tournament.status === 'draft' ? "bg-gray-500/10 text-gray-400" :
            tournament.status === 'active' ? "bg-green-500/10 text-green-400 animate-pulse" :
            "bg-blue-500/10 text-blue-400"
          )}>
            {tournament.status}
          </span>
        </div>

        <h3 className="text-xl font-bold mb-2 line-clamp-1">{tournament.name}</h3>
        <p className="text-muted-foreground text-sm mb-6 line-clamp-2 flex-1">
          {tournament.description || "No description provided."}
        </p>

        <div className="flex items-center gap-4 text-sm text-muted-foreground pt-4 border-t border-border/50">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            <span>{format(new Date(tournament.createdAt), 'MMM d, yyyy')}</span>
          </div>
          {/* Need backend to return participant count in list view for this to be dynamic */}
          <div className="flex items-center gap-1.5 ml-auto">
            <Users className="w-4 h-4" />
            <span>Manage</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function CreateTournamentDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const createTournament = useCreateTournament();
  
  const form = useForm<z.infer<typeof createTournamentSchema>>({
    resolver: zodResolver(createTournamentSchema),
    defaultValues: {
      name: "",
      description: "",
      format: "single_elimination",
    },
  });

  const onSubmit = (values: z.infer<typeof createTournamentSchema>) => {
    createTournament.mutate(values, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="shadow-lg shadow-primary/20">
          <Plus className="w-4 h-4 mr-2" /> New Tournament
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Tournament</DialogTitle>
          <DialogDescription>
            Set up the basics for your new event.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tournament Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Summer Championship 2025" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="format"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Format</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select format" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="single_elimination">Single Elimination</SelectItem>
                      {/* Add more later */}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Details about rules, prizes, etc." 
                      className="resize-none"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4">
              <Button type="submit" disabled={createTournament.isPending}>
                {createTournament.isPending ? "Creating..." : "Create Tournament"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
