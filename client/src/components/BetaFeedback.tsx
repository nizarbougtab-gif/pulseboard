import { useState } from "react";
import { Mail, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { BETA_MODE } from "@/lib/features";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function BetaFeedback() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<"bug" | "idee" | "facilite" | "autre">("idee");
  const [rating, setRating] = useState("5");
  const [message, setMessage] = useState("");
  const [containsNoPatientData, setContainsNoPatientData] = useState(false);

  const submit = trpc.beta.submitFeedback.useMutation({
    onSuccess: result => {
      if (result.emailSent) toast.success("Merci, votre retour a été transmis au support.");
      else toast.message("Avis enregistré. Vous pouvez aussi écrire au support : support.pulseboard@gmail.com");
      setOpen(false);
      setMessage("");
      setContainsNoPatientData(false);
    },
    onError: error => toast.error(error.message),
  });

  if (!BETA_MODE || !isAuthenticated) return null;

  return (
    <>
      <Button
        type="button"
        size="lg"
        aria-label="Donner un avis ou une suggestion"
        className="fixed bottom-6 right-6 z-[60] min-h-11 rounded-md bg-primary px-4 text-primary-foreground shadow-lg hover:bg-primary/90 hover:shadow-xl max-md:bottom-[calc(5rem+env(safe-area-inset-bottom))] max-md:right-4 max-md:size-12 max-md:rounded-full max-md:p-0"
        onClick={() => setOpen(true)}
      >
        <MessageSquareText className="h-4 w-4" /> <span className="max-md:sr-only">Donner mon avis</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Retour sur la bêta PulseBoard</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Votre retour sera enregistré dans PulseBoard et notifié au support par e-mail. N’incluez aucune donnée de patient.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type de retour</Label>
                <Select value={category} onValueChange={value => setCategory(value as typeof category)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bug">Problème</SelectItem>
                    <SelectItem value="idee">Idée</SelectItem>
                    <SelectItem value="facilite">Facilité d’utilisation</SelectItem>
                    <SelectItem value="autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Note globale</Label>
                <Select value={rating} onValueChange={setRating}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[5, 4, 3, 2, 1].map(value => <SelectItem key={value} value={String(value)}>{value}/5</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Votre retour</Label>
              <Textarea
                value={message}
                maxLength={2000}
                onChange={event => setMessage(event.target.value)}
                placeholder="Qu’est-ce qui vous a aidé ? Qu’est-ce qui doit être amélioré ?"
                className="min-h-28 resize-none"
              />
              <p className="text-right text-[11px] text-muted-foreground">{message.length}/2000</p>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
              <Checkbox checked={containsNoPatientData} onCheckedChange={checked => setContainsNoPatientData(checked === true)} className="mt-0.5" />
              <span>Je confirme que mon message ne contient aucune information relative à un patient, même fictif.</span>
            </label>
            <Button
              className="w-full"
              disabled={message.trim().length < 10 || !containsNoPatientData || submit.isPending}
              onClick={() => submit.mutate({ category, rating: Number(rating), message, containsNoPatientData: true })}
            >
              {submit.isPending ? "Envoi…" : "Envoyer mon retour"}
            </Button>
            <a
              href="mailto:support.pulseboard@gmail.com?subject=Retour%20PulseBoard"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Mail className="h-4 w-4" /> Écrire à support.pulseboard@gmail.com
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
