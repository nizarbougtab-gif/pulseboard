import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

const plans = [
  { key: "free", name: "Découverte", price: "0 FCFA", items: ["3 cas pseudonymisés", "1 rotation", "Lecture conservée après la limite"] },
  { key: "carnet_pro", name: "Carnet Pro", price: "3 500 FCFA/mois", annualPrice: "35 000 FCFA/an", items: ["Cas et rotations illimités", "Gestes, compétences et notes", "Exports du portfolio"] },
  { key: "hall_carnet", name: "Hall + Carnet", price: "6 000 FCFA/utilisateur/mois", upcoming: true, items: ["Tout le Carnet Pro", "Espace collectif de service", "Gardes, relèves et traçabilité"] },
] as const;

export default function SubscriptionLaunch() {
  const [, navigate] = useLocation();
  const { data, refetch } = trpc.billing.status.useQuery();
  const request = trpc.billing.requestPayment.useMutation({
    onSuccess: response => {
      toast.success(response.message);
      if (response.paymentLink) window.open(response.paymentLink, "_blank", "noopener,noreferrer");
      refetch();
    },
    onError: error => toast.error(error.message),
  });

  return <main className="min-h-screen bg-background p-4 md:p-8"><div className="mx-auto max-w-5xl">
    <Button variant="ghost" onClick={() => navigate("/mon-stage")}><ArrowLeft className="mr-2 h-4 w-4"/>Retour au carnet</Button>
    <div className="my-7"><h1 className="text-3xl font-bold">Mon offre PulseBoard</h1><p className="mt-2 text-muted-foreground">Votre carnet reste consultable même lorsque la limite gratuite est atteinte.</p>{data && <div className="mt-4 flex flex-wrap gap-2"><Badge>Offre : {data.plan === "carnet_pro" ? "Carnet Pro" : "Essai gratuit"}</Badge><Badge variant="outline">{data.usage.cases}/3 cas gratuits utilisés</Badge></div>}</div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {plans.map(plan => <Card key={plan.key} className={`${data?.plan === plan.key ? "border-[var(--pulseboard-green)] ring-1 ring-[var(--pulseboard-green)]" : ""} ${"upcoming" in plan ? "border-dashed bg-muted/30" : ""}`}><CardHeader><CardTitle className="flex flex-wrap items-center gap-2">{plan.name}{"upcoming" in plan && <Badge variant="outline">Bientôt</Badge>}</CardTitle><p className="text-xl font-bold">{plan.price}</p>{"annualPrice" in plan && <p className="text-sm text-muted-foreground">ou {plan.annualPrice} (économie de 7 000 FCFA/an)</p>}{"upcoming" in plan && <p className="text-sm text-muted-foreground">Tarif indicatif · pas encore disponible</p>}</CardHeader><CardContent className="space-y-5"><ul className="space-y-2 text-sm">{plan.items.map(item => <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pulseboard-green)]"/>{item}</li>)}</ul>{"upcoming" in plan ? <Button variant="outline" className="w-full" disabled>Pas encore disponible</Button> : plan.key === "free" ? <Button variant="outline" className="w-full" disabled>Offre de départ</Button> : <div className="grid gap-2"><Button className="w-full" disabled={request.isPending} onClick={() => request.mutate({ plan: "carnet_pro", billingCycle: "monthly" })}>Choisir au mois</Button><Button variant="outline" className="w-full" disabled={request.isPending} onClick={() => request.mutate({ plan: "carnet_pro", billingCycle: "annual" })}>Choisir à l’année</Button></div>}</CardContent></Card>)}
    </div>
    <p className="mt-6 text-xs text-muted-foreground">La demande Carnet Pro ouvre Wave uniquement lorsque le compte marchand est configuré. Aucun abonnement n’est activé sans confirmation du paiement.</p>
  </div></main>;
}
