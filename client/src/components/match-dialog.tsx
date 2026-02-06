import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type Match, type Participant } from "@shared/schema";
import { useUpdateMatch } from "@/hooks/use-tournaments";
import { useEffect } from "react";

const updateMatchSchema = z.object({
  scoreP1: z.coerce.number().min(0),
  scoreP2: z.coerce.number().min(0),
  winnerId: z.string().optional(), // We'll convert "null" string to actual null
  status: z.enum(["scheduled", "in_progress", "completed"]),
});

interface MatchDialogProps {
  match: Match | null;
  isOpen: boolean;
  onClose: () => void;
  canEdit: boolean;
}

export function MatchDialog({ match, isOpen, onClose, canEdit }: MatchDialogProps) {
  const updateMatch = useUpdateMatch();

  const form = useForm<z.infer<typeof updateMatchSchema>>({
    resolver: zodResolver(updateMatchSchema),
    defaultValues: {
      scoreP1: 0,
      scoreP2: 0,
      winnerId: "null",
      status: "scheduled",
    },
  });

  useEffect(() => {
    if (match) {
      form.reset({
        scoreP1: match.scoreP1 || 0,
        scoreP2: match.scoreP2 || 0,
        winnerId: match.winnerId?.toString() || "null",
        status: (match.status as any) || "scheduled",
      });
    }
  }, [match, form]);

  const onSubmit = (values: z.infer<typeof updateMatchSchema>) => {
    if (!match) return;

    const winnerId = values.winnerId === "null" ? null : parseInt(values.winnerId!);
    
    updateMatch.mutate({
      id: match.id,
      data: {
        scoreP1: values.scoreP1,
        scoreP2: values.scoreP2,
        winnerId,
        status: values.status,
      }
    }, {
      onSuccess: () => onClose()
    });
  };

  if (!match) return null;

  const player1 = match.player1;
  const player2 = match.player2;

  // Determine selectable winners
  const potentialWinners: Participant[] = [];
  if (player1) potentialWinners.push(player1);
  if (player2) potentialWinners.push(player2);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle>Update Match Details</DialogTitle>
          <DialogDescription>
            Match #{match.matchNumber} • Round {match.round}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-2 gap-4 pt-4">
              {/* Player 1 Score */}
              <div className="space-y-2">
                <FormLabel className="text-xs uppercase text-muted-foreground font-bold truncate block">
                  {player1?.name || "TBD"}
                </FormLabel>
                <FormField
                  control={form.control}
                  name="scoreP1"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input type="number" {...field} className="text-center font-mono text-lg" disabled={!canEdit || !player1} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Player 2 Score */}
              <div className="space-y-2">
                <FormLabel className="text-xs uppercase text-muted-foreground font-bold truncate block text-right">
                  {player2?.name || "TBD"}
                </FormLabel>
                <FormField
                  control={form.control}
                  name="scoreP2"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input type="number" {...field} className="text-center font-mono text-lg" disabled={!canEdit || !player2} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Status & Winner */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!canEdit}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="winnerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Winner</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={!canEdit || potentialWinners.length === 0}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select winner" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="null">None</SelectItem>
                        {potentialWinners.map((p) => (
                          <SelectItem key={p.id} value={p.id.toString()}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={!canEdit || updateMatch.isPending}>
                {updateMatch.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
