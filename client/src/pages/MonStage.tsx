import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { ROLE_LABELS, ROLE_COLORS, type MedicalRole } from "@/lib/permissions";
import { toast } from "sonner";
import {
  ArrowLeft, Plus, BookOpen, CheckCircle, Clock, FileText, UserRound,
  Stethoscope, Award, BarChart2, ListChecks, ChevronRight, LogOut, Activity, ClipboardPlus, Printer, Lock, ShieldCheck, FlaskConical
} from "lucide-react";
import { useState } from "react";
import BottomNav from "@/components/BottomNav";
import { BETA_MODE } from "@/lib/features";
import { mayContainFullName } from "@/lib/privacyHints";

type StageTab = "apercu" | "patients" | "progression" | "rotations";
type ProgressTab = "competences" | "gestes";

const CAT_LABELS: Record<string, string> = {
  geste_technique: "Geste technique",
  diagnostic: "Diagnostic",
  therapeutique: "Thérapeutique",
  communication: "Communication",
  autre: "Autre",
};

const BETA_SCENARIOS = [
  { firstName: "Ma", lastName: "D", age: "54", gender: "M" as const, status: "modere" as const, diagnosis: "Pneumopathie communautaire fictive", allergies: "Aucune allergie fictive", serviceName: "Médecine interne", bedNumber: "", encounterType: "hospitalisation" as const },
  { firstName: "Fa", lastName: "S", age: "23", gender: "F" as const, status: "stable" as const, diagnosis: "Appendicite aiguë fictive", allergies: "Allergie fictive à la pénicilline", serviceName: "Chirurgie", bedNumber: "", encounterType: "consultation" as const },
  { firstName: "Id", lastName: "N", age: "67", gender: "M" as const, status: "critique" as const, diagnosis: "Décompensation cardiaque fictive", allergies: "Non renseignées (scénario fictif)", serviceName: "Cardiologie", bedNumber: "", encounterType: "hospitalisation" as const },
  { firstName: "Am", lastName: "B", age: "31", gender: "F" as const, status: "stable" as const, diagnosis: "Crise d’asthme fictive", allergies: "Aucune allergie fictive", serviceName: "Pneumologie", bedNumber: "", encounterType: "consultation" as const },
  { firstName: "Sa", lastName: "K", age: "45", gender: "M" as const, status: "modere" as const, diagnosis: "Acidocétose diabétique fictive", allergies: "Non renseignées (scénario fictif)", serviceName: "Urgences", bedNumber: "", encounterType: "hospitalisation" as const },
];

export default function MonStage() {
  const { user, medicalRole, isAuthenticated, loading, logout } = useAuth({
    redirectOnUnauthenticated: true,
    redirectPath: getLoginUrl("/mon-stage"),
  });
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<StageTab>("apercu");
  const [activeProgressTab, setActiveProgressTab] = useState<ProgressTab>("gestes");
  const [showNotes, setShowNotes] = useState(false);
  const [caseSearch, setCaseSearch] = useState("");
  const [showRotationDialog, setShowRotationDialog] = useState(false);
  const [rotationToDelete, setRotationToDelete] = useState<number | null>(null);
  const [showCompDialog, setShowCompDialog] = useState(false);
  const [showProcedureDialog, setShowProcedureDialog] = useState(false);
  const [rotForm, setRotForm] = useState({ serviceName: "", hospitalName: "", supervisorName: "", startDate: "", endDate: "", notes: "" });
  const [compForm, setCompForm] = useState({ title: "", category: "geste_technique" as string, notes: "" });
  const [procedureForm, setProcedureForm] = useState({ title: "", rotationId: "", personalPatientId: "", participationLevel: "observed", outcome: "success", attempts: "1", reflection: "" });

  const [showAdmitDialog, setShowAdmitDialog] = useState(false);
  const [admitForm, setAdmitForm] = useState({ firstName: "", lastName: "", age: "", gender: "M" as "M" | "F", status: "stable" as "stable" | "modere" | "critique", diagnosis: "", allergies: "", serviceName: "", bedNumber: "", encounterType: "hospitalisation" as "consultation" | "hospitalisation" });
  const [fictitiousDataConfirmed, setFictitiousDataConfirmed] = useState(false);
  const [showDischargedPatients, setShowDischargedPatients] = useState(false);

  const utils = trpc.useUtils();
  const { data: stats } = trpc.personal.stats.useQuery();
  const { data: rotations = [] } = trpc.rotations.mine.useQuery();
  const { data: competences = [] } = trpc.competences.mine.useQuery();
  const { data: myNotes = [] } = trpc.personal.myNotes.useQuery();
  const { data: personalPatients = [] } = trpc.personalPatients.list.useQuery({ includeDischarged: showDischargedPatients });
  const { data: procedures = [] } = trpc.procedures.mine.useQuery();

  const createRotation = trpc.rotations.create.useMutation({
    onSuccess: () => { utils.rotations.mine.invalidate(); utils.personal.stats.invalidate(); toast.success("Rotation ajoutée"); setShowRotationDialog(false); setRotForm({ serviceName: "", hospitalName: "", supervisorName: "", startDate: "", endDate: "", notes: "" }); },
    onError: error => toast.error(error.message),
  });

  const deleteRotation = trpc.rotations.delete.useMutation({
    onSuccess: () => { utils.rotations.mine.invalidate(); utils.personal.stats.invalidate(); },
  });

  const createComp = trpc.competences.create.useMutation({
    onSuccess: () => { utils.competences.mine.invalidate(); utils.personal.stats.invalidate(); toast.success("Compétence ajoutée"); setShowCompDialog(false); setCompForm({ title: "", category: "geste_technique", notes: "" }); },
    onError: error => toast.error(error.message),
  });

  const validateComp = trpc.competences.validate.useMutation({
    onSuccess: () => { utils.competences.mine.invalidate(); utils.personal.stats.invalidate(); toast.success("Compétence validée"); },
  });

  const deleteComp = trpc.competences.delete.useMutation({
    onSuccess: () => { utils.competences.mine.invalidate(); utils.personal.stats.invalidate(); },
  });

  const admitPersonalPatient = trpc.personalPatients.create.useMutation({
    onSuccess: () => { utils.personalPatients.list.invalidate(); setShowAdmitDialog(false); setAdmitForm({ firstName: "", lastName: "", age: "", gender: "M", status: "stable", diagnosis: "", allergies: "", serviceName: "", bedNumber: "", encounterType: "hospitalisation" }); setFictitiousDataConfirmed(false); toast.success("Cas fictif ajouté"); },
    onError: error => toast.error(error.message),
  });

  const createProcedure = trpc.procedures.create.useMutation({
    onSuccess: () => { utils.procedures.mine.invalidate(); utils.personal.stats.invalidate(); setShowProcedureDialog(false); setProcedureForm({ title: "", rotationId: "", personalPatientId: "", participationLevel: "observed", outcome: "success", attempts: "1", reflection: "" }); toast.success("Geste documenté"); },
    onError: error => toast.error(error.message),
  });
  const deleteProcedure = trpc.procedures.delete.useMutation({ onSuccess: () => utils.procedures.mine.invalidate() });

  const deletePersonalPatient = trpc.personalPatients.delete.useMutation({
    onSuccess: () => { utils.personalPatients.list.invalidate(); },
  });

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[var(--pulseboard-green)] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!isAuthenticated) return null;

  const tabs = [
    { key: "apercu" as StageTab, label: "Aperçu", icon: BarChart2 },
    { key: "patients" as StageTab, label: "Cas", icon: ListChecks },
    { key: "progression" as StageTab, label: "Gestes & validations", icon: Award },
    { key: "rotations" as StageTab, label: "Rotations", icon: Stethoscope },
  ];

  const validatedComps = competences.filter(c => c.validated).length;
  const activeRotation = rotations.find(r => !r.endDate);
  const hasPortfolioActivity = personalPatients.length + rotations.length + procedures.length + competences.length + myNotes.length > 0;
  const query = caseSearch.trim().toLocaleLowerCase();
  const filteredPersonalPatients = personalPatients.filter(p => `${p.anonymousCode || ""} ${p.diagnosis || ""} ${p.serviceName || ""} ${p.firstName || ""} ${p.lastName || ""}`.toLocaleLowerCase().includes(query));

  const printPortfolio = () => {
    const report = window.open("", "_blank");
    if (!report) return toast.error("Autorisez l'ouverture de la fenêtre du rapport");
    const escapeHtml = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
    const procedureRows = procedures.map(p => `<tr><td>${escapeHtml(p.title)}</td><td>${escapeHtml(p.participationLevel)}</td><td>${escapeHtml(p.outcome || "—")}</td><td>${p.validated ? "Validé" : "À valider"}${p.validatorName ? ` · ${escapeHtml(p.validatorName)}` : ""}</td></tr>`).join("");
    const rotationRows = rotations.map(r => `<tr><td>${escapeHtml(r.serviceName)}</td><td>${escapeHtml(r.hospitalName)}</td><td>${escapeHtml(new Date(r.startDate).toLocaleDateString("fr-FR"))} – ${r.endDate ? escapeHtml(new Date(r.endDate).toLocaleDateString("fr-FR")) : "En cours"}</td><td>${escapeHtml(r.supervisorName || "—")}</td></tr>`).join("");
    const competenceRows = competences.map(c => `<tr><td>${escapeHtml(c.title)}</td><td>${escapeHtml(CAT_LABELS[c.category || "autre"] || "Autre")}</td><td>${c.validated ? `Validée${c.validatorName ? ` · ${escapeHtml(c.validatorName)}` : ""}` : "À valider"}</td></tr>`).join("");
    const caseRows = personalPatients.map(p => `<tr><td>${escapeHtml(p.anonymousCode || `CAS-${String(p.id).padStart(4, "0")}`)}</td><td>${escapeHtml(p.age != null ? `${p.age} ans` : "—")}</td><td>${escapeHtml(p.diagnosis || "—")}</td><td>${escapeHtml(p.serviceName || "—")}</td></tr>`).join("");
    const noteRows = myNotes.map(note => `<tr><td>${escapeHtml(note.type)}</td><td>Référence pseudonymisée</td><td>${escapeHtml(new Date(note.createdAt).toLocaleDateString("fr-FR"))}</td><td>${escapeHtml(note.content)}</td></tr>`).join("");
    report.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Portfolio de stage · PulseBoard</title><style>
      @page{size:A4;margin:17mm 16mm 20mm}*{box-sizing:border-box}body{font:11pt/1.5 Arial,sans-serif;color:#17231b;margin:0}header{border-bottom:3px solid #00853f;padding-bottom:12px;margin-bottom:18px}h1{font-size:23pt;margin:0;color:#005f2d}h2{font-size:14pt;margin:20px 0 8px;color:#005f2d;break-after:avoid}p{margin:4px 0}.meta{color:#526257;font-size:9pt}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:16px 0}.stat{border:1px solid #d8e4dc;border-radius:7px;padding:9px}.stat b{display:block;font-size:17pt}.stat span{font-size:9pt;color:#526257}table{width:100%;border-collapse:collapse;font-size:9pt;margin:8px 0 14px}thead{display:table-header-group}tr{break-inside:avoid}th,td{border:1px solid #d4ded7;padding:6px 7px;text-align:left;vertical-align:top}th{background:#edf5ef;color:#19442b}.privacy{padding:8px 10px;background:#fff5cf;border:1px solid #e8d88d;border-radius:5px;font-size:9pt}.footer{position:fixed;bottom:-13mm;left:0;right:0;border-top:1px solid #d4ded7;padding-top:5px;color:#647167;font-size:8pt;display:flex;justify-content:space-between}@media screen{body{max-width:850px;margin:24px auto;padding:28px}button{background:#00853f;color:white;border:0;border-radius:5px;padding:10px 16px;font-size:11pt;cursor:pointer}@media print{button{display:none}}</style></head><body>
      <header><h1>Portfolio de stage</h1><p><b>${escapeHtml(user?.name || "Utilisateur")}</b></p><p class="meta">Généré le ${escapeHtml(new Date().toLocaleDateString("fr-FR"))} · PulseBoard</p></header>
      <p class="privacy">Confidentialité : les cas ci-dessous sont pseudonymisés. N’ajoutez pas de nom complet, coordonnées ni identifiant hospitalier à ce document.</p>
      <div class="stats"><div class="stat"><b>${rotations.length}</b><span>Rotations</span></div><div class="stat"><b>${personalPatients.length}</b><span>Cas pseudonymisés</span></div><div class="stat"><b>${procedures.length}</b><span>Gestes documentés</span></div><div class="stat"><b>${validatedComps}/${competences.length}</b><span>Compétences validées</span></div></div>
      <h2>Rotations</h2><table><thead><tr><th>Service</th><th>Établissement</th><th>Période</th><th>Supervision</th></tr></thead><tbody>${rotationRows || "<tr><td colspan='4'>Aucune rotation enregistrée</td></tr>"}</tbody></table>
      <h2>Cas pseudonymisés</h2><table><thead><tr><th>Code</th><th>Âge</th><th>Diagnostic</th><th>Service</th></tr></thead><tbody>${caseRows || "<tr><td colspan='4'>Aucun cas documenté</td></tr>"}</tbody></table>
      <h2>Gestes et niveau d’autonomie</h2><table><thead><tr><th>Geste</th><th>Participation</th><th>Résultat</th><th>Validation</th></tr></thead><tbody>${procedureRows || "<tr><td colspan='4'>Aucun geste documenté</td></tr>"}</tbody></table>
      <h2>Compétences</h2><table><thead><tr><th>Compétence</th><th>Catégorie</th><th>État / validation</th></tr></thead><tbody>${competenceRows || "<tr><td colspan='3'>Aucune compétence enregistrée</td></tr>"}</tbody></table>
      <h2>Notes de stage liées aux cas pseudonymisés</h2><table><thead><tr><th>Type</th><th>Référence</th><th>Date</th><th>Note</th></tr></thead><tbody>${noteRows || "<tr><td colspan='4'>Aucune note enregistrée</td></tr>"}</tbody></table>
      <div class="footer"><span>Documenté avec PulseBoard</span><span>Portfolio personnel · données pseudonymisées</span></div><button onclick="window.print()">Imprimer / Enregistrer en PDF</button><script>window.onload=()=>window.print()<\/script></body></html>`);
    const portfolioStyle = report.document.createElement("style");
    portfolioStyle.textContent = `body{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#183126}header{border-color:#00853f;padding-bottom:16px}header h1{font-size:27pt;letter-spacing:-.04em}h2{font-size:15pt;border-bottom:1px solid #d9e6de;padding-bottom:5px;margin-top:24px}table{font-size:9.5pt}th{background:#e9f4ed}td{line-height:1.45}.privacy{background:#f1f8f3;border-color:#b9dec8;color:#244f35}.stat{background:#f8fbf9;border-radius:9px}.footer{font-family:inherit}@media screen{body{box-shadow:0 10px 40px #17321d18;border:1px solid #d9e6de;border-radius:12px}}`;
    report.document.head.append(portfolioStyle);
    report.document.close();
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background pb-20 md:pb-8">
      {/* Header */}
      <header className="bg-background/95 border-b border-border/50 px-4 py-3 flex items-center justify-between sticky top-0 z-10 backdrop-blur md:ml-60">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="text-muted-foreground hover:text-foreground transition-colors" aria-label="Retour à l'accueil">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[var(--pulseboard-green)] flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-sm">Mon carnet de stage</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {medicalRole && (
            <span className={`text-xs px-2 py-1 rounded-full font-semibold uppercase ${ROLE_COLORS[medicalRole as MedicalRole]}`}>
              {ROLE_LABELS[medicalRole as MedicalRole]}
            </span>
          )}
          <button type="button" onClick={() => logout()} aria-label="Se déconnecter" title="Se déconnecter" className="text-muted-foreground hover:text-[var(--pulseboard-red)] p-1">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-[var(--beta-banner-height)] z-20 hidden w-60 flex-col border-r border-border bg-card md:flex">
        <div className="border-b border-border px-5 py-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mon espace</p><p className="mt-1 truncate font-semibold">Carnet de stage</p></div>
        <nav aria-label="Navigation du carnet" className="space-y-1 p-3">
          {tabs.map(tab => <button key={tab.key} type="button" onClick={() => { setActiveTab(tab.key); setShowNotes(false); }} aria-current={activeTab === tab.key ? "page" : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors ${activeTab === tab.key ? "bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)]" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}><tab.icon className="h-4 w-4"/>{tab.label}</button>)}
        </nav>
        <div className="mt-auto border-t border-border p-3"><button type="button" onClick={() => navigate("/profile")} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted"><UserRound className="h-4 w-4"/>Profil</button></div>
      </aside>
      <div className="md:ml-60">

      {/* User info */}
      <div className="mx-auto w-full max-w-7xl px-4 pt-6 pb-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--pulseboard-green)]">Mon carnet de stage</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{user?.name || "Utilisateur"}</h1>
            {activeRotation && (
              <p className="text-sm text-muted-foreground mt-1">
                En stage · {activeRotation.serviceName} — {activeRotation.hospitalName}
              </p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/profile")} className="min-h-10">
            <UserRound className="mr-2 h-4 w-4" /> Mon profil
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[var(--pulseboard-green)]/20 bg-[var(--pulseboard-green-light)] p-3 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-white text-[var(--pulseboard-green)] flex items-center justify-center shrink-0"><ShieldCheck className="w-4 h-4" /></div>
          <div><div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--pulseboard-green-dark)]"><Lock className="w-3.5 h-3.5" /> Espace personnel et privé</div><p className="text-xs text-muted-foreground mt-0.5">Vos cas sont pseudonymisés et ne sont pas visibles dans le Hall collectif du service.</p></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mx-auto flex w-full max-w-[1440px] gap-2 overflow-x-auto overscroll-x-contain px-4 pb-2 sm:px-6 lg:px-8 md:hidden" role="tablist" aria-label="Sections du carnet">
        {tabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => { setActiveTab(tab.key); setShowNotes(false); }}
            className={`flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === tab.key
                ? "bg-[var(--pulseboard-green)] text-white"
                : "bg-card text-muted-foreground border border-border/50 hover:border-[var(--pulseboard-green)]/40"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-4 sm:px-6 lg:px-8">

        {/* APERÇU */}
        {activeTab === "apercu" && (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-3">
              <Button className="min-h-11 bg-[var(--pulseboard-green)] text-white" onClick={() => setShowAdmitDialog(true)}><Plus className="w-4 h-4 mr-2" />Ajouter un cas fictif</Button>
              <Button variant="outline" className="min-h-11 dark:bg-card dark:text-foreground dark:border-border dark:hover:bg-accent dark:hover:text-foreground" onClick={() => setShowProcedureDialog(true)}><ClipboardPlus className="w-4 h-4 mr-2" />Documenter un geste</Button>
              <Button variant="outline" className="min-h-11" onClick={() => { setActiveTab("patients"); setShowNotes(true); }}><FileText className="w-4 h-4 mr-2" />Notes des cas</Button>
            </div>
            {hasPortfolioActivity && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                { label: "Notes écrites", value: stats?.notes ?? 0, icon: FileText, color: "text-[var(--pulseboard-green)]", bg: "bg-[var(--pulseboard-green-light)]" },
                { label: "Rotations", value: stats?.rotations ?? 0, icon: Stethoscope, color: "text-[var(--pulseboard-green)]", bg: "bg-[var(--pulseboard-green-light)]" },
                { label: "Compétences validées", value: `${validatedComps}/${stats?.competences ?? 0}`, icon: Award, color: "text-[var(--pulseboard-green)]", bg: "bg-[var(--pulseboard-green-light)]" },
                { label: "Gestes validés", value: `${stats?.proceduresValidated ?? 0}/${stats?.procedures ?? 0}`, icon: Activity, color: "text-[var(--pulseboard-green)]", bg: "bg-[var(--pulseboard-green-light)]" },
              ].map(stat => (
                <div key={stat.label} className="bg-white rounded-xl p-4 border border-border/50">
                  <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center mb-2`}>
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>}

            {!hasPortfolioActivity && (
              <section className="rounded-xl border border-dashed border-border bg-card p-6 sm:p-8" aria-labelledby="start-carnet-title">
                <p className="text-sm font-semibold text-[var(--pulseboard-green)]">Pour démarrer</p><h2 id="start-carnet-title" className="mt-1 text-xl font-semibold">Votre carnet est prêt à être organisé.</h2><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Ajoutez d’abord votre rotation, puis un cas pseudonymisé ou un geste. En phase bêta, utilisez exclusivement des scénarios fictifs.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <Button variant="outline" className="min-h-12 justify-start" onClick={() => setShowRotationDialog(true)}><span className="mr-2 grid h-7 w-7 place-items-center rounded-md bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)]">1</span>Ajouter une rotation</Button>
                  <Button variant="outline" className="min-h-12 justify-start" onClick={() => setShowAdmitDialog(true)}><span className="mr-2 grid h-7 w-7 place-items-center rounded-md bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)]">2</span>Créer un cas fictif</Button>
                  <Button variant="outline" className="min-h-12 justify-start" onClick={() => setShowProcedureDialog(true)}><span className="mr-2 grid h-7 w-7 place-items-center rounded-md bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)]">3</span>Documenter un geste</Button>
                </div>
              </section>
            )}

            {/* Rotation active */}
            {activeRotation ? (
              <div className="bg-white rounded-xl p-4 border border-[var(--pulseboard-green)]/20">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full bg-[var(--pulseboard-green)] animate-pulse" />
                  <span className="text-xs font-semibold text-[var(--pulseboard-green)] uppercase tracking-wide">Stage en cours</span>
                </div>
                <h3 className="font-semibold">{activeRotation.serviceName}</h3>
                <p className="text-sm text-muted-foreground">{activeRotation.hospitalName}</p>
                {activeRotation.supervisorName && <p className="text-xs text-muted-foreground mt-1">Chef : {activeRotation.supervisorName}</p>}
                <p className="text-xs text-muted-foreground mt-1">
                  Depuis le {new Date(activeRotation.startDate).toLocaleDateString("fr-FR")}
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-xl p-5 border border-dashed border-border text-center">
                <Stethoscope className="w-8 h-8 mx-auto mb-2 text-muted-foreground/40" />
                <p className="text-sm font-medium">Aucun stage en cours</p>
                <p className="text-xs text-muted-foreground mb-3">Commencez par ajouter votre rotation</p>
                <Button size="sm" className="bg-[var(--pulseboard-green)] text-white" onClick={() => setShowRotationDialog(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1" /> Ajouter une rotation
                </Button>
              </div>
            )}

              <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setActiveTab("patients"); setShowNotes(true); }}><FileText className="w-4 h-4 mr-2" />Consulter mes notes</Button>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={printPortfolio}><Printer className="w-4 h-4 mr-2" />Exporter mon portfolio PDF</Button>

            {/* Notes récentes */}
            {myNotes.length > 0 && (
              <div className="bg-white rounded-xl border border-border/50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
                  <span className="text-sm font-semibold">Notes récentes</span>
                  <button onClick={() => { setActiveTab("patients"); setShowNotes(true); }} className="min-h-11 px-2 text-sm text-[var(--pulseboard-green)]">Voir tout</button>
                </div>
                {myNotes.slice(0, 3).map(note => (
                  <div key={note.id} className="px-4 py-3 border-b border-border/50 last:border-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase text-muted-foreground">{note.type}</span>
                      <span className="text-xs text-muted-foreground">{new Date(note.createdAt).toLocaleDateString("fr-FR")}</span>
                    </div>
                    <p className="text-xs font-medium">{note.patientName} {note.patientLastName}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{note.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ROTATIONS */}
        {activeTab === "progression" && (
          <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Éléments de progression">
            {([{ key: "gestes", label: "Gestes" }, { key: "competences", label: "Compétences" }] as const).map(item => (
              <button key={item.key} type="button" role="tab" aria-selected={activeProgressTab === item.key} onClick={() => setActiveProgressTab(item.key)}
                className={`min-h-10 whitespace-nowrap rounded-lg border px-3 text-sm font-medium ${activeProgressTab === item.key ? "border-[var(--pulseboard-green)] bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green-dark)]" : "border-border bg-white text-muted-foreground"}`}>
                {item.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === "rotations" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm">Mes rotations ({rotations.length})</h2>
              <Button size="sm" className="bg-[var(--pulseboard-green)] text-white h-8" onClick={() => setShowRotationDialog(true)}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Rotation
              </Button>
            </div>
            {rotations.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-dashed border-border">
                <Stethoscope className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Aucune rotation enregistrée</p>
              </div>
            ) : (
              rotations.map(r => (
                <div key={r.id} className="bg-white rounded-xl p-4 border border-border/50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm">{r.serviceName}</span>
                        {!r.endDate && <span className="text-xs px-1.5 py-0.5 rounded-full bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)] font-semibold">En cours</span>}
                      </div>
                      <p className="text-xs text-muted-foreground">{r.hospitalName}</p>
                      {r.supervisorName && <p className="text-xs text-muted-foreground">Chef : {r.supervisorName}</p>}
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(r.startDate).toLocaleDateString("fr-FR")}
                        {r.endDate ? ` → ${new Date(r.endDate).toLocaleDateString("fr-FR")}` : " → en cours"}
                      </p>
                      {r.notes && <p className="text-xs text-muted-foreground mt-1 italic">{r.notes}</p>}
                    </div>
                    <button
                      onClick={() => setRotationToDelete(r.id)}
                      aria-label={`Supprimer la rotation ${r.serviceName}`}
                      className="min-h-11 min-w-11 text-muted-foreground hover:text-[var(--pulseboard-red)] text-xs px-2 py-1"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* COMPÉTENCES */}
        {activeTab === "progression" && activeProgressTab === "competences" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm">Compétences ({validatedComps}/{competences.length} validées)</h2>
              <Button size="sm" className="bg-[var(--pulseboard-green)] text-white h-8" onClick={() => setShowCompDialog(true)}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Compétence
              </Button>
            </div>
            {/* Progress bar */}
            {competences.length > 0 && (
              <div className="bg-white rounded-xl p-4 border border-border/50">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-muted-foreground">Progression</span>
                  <span className="font-semibold text-[var(--pulseboard-green)]">{Math.round(validatedComps / competences.length * 100)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--pulseboard-green)] rounded-full transition-all"
                    style={{ width: `${Math.round(validatedComps / competences.length * 100)}%` }}
                  />
                </div>
              </div>
            )}
            {competences.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-dashed border-border">
                <Award className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Aucune compétence enregistrée</p>
              </div>
            ) : (
              <div className="space-y-2">
                {competences.map(c => (
                  <div key={c.id} className={`bg-white rounded-xl p-3.5 border flex items-start gap-3 ${c.validated ? "border-[var(--pulseboard-green)]/20" : "border-border/50"}`}>
                    <button
                      onClick={() => !c.validated && validateComp.mutate({ id: c.id })}
                      className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                        c.validated ? "bg-[var(--pulseboard-green)] border-[var(--pulseboard-green)]" : "border-gray-300 hover:border-[var(--pulseboard-green)]"
                      }`}
                    >
                      {c.validated && <CheckCircle className="w-3 h-3 text-white" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${c.validated ? "text-muted-foreground line-through" : ""}`}>{c.title}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
                          {CAT_LABELS[c.category || "autre"]}
                        </span>
                        {c.validated && c.validatorName && (
                          <span className="text-xs text-muted-foreground">Validé par {c.validatorName}</span>
                        )}
                        {c.notes && <span className="text-xs text-muted-foreground italic">{c.notes}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteComp.mutate({ id: c.id })}
                      className="text-muted-foreground hover:text-[var(--pulseboard-red)] text-xs px-1"
                    >×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "progression" && activeProgressTab === "gestes" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between"><h2 className="font-semibold text-sm">Gestes documentés ({procedures.length})</h2><Button size="sm" className="bg-[var(--pulseboard-green)] text-white" onClick={() => setShowProcedureDialog(true)}><Plus className="w-3.5 h-3.5 mr-1" /> Geste</Button></div>
            {procedures.length === 0 ? <div className="text-center py-12 bg-white rounded-xl border border-dashed"><Activity className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" /><p className="text-sm text-muted-foreground">Aucun geste documenté</p></div> : procedures.map(p => (
              <div key={p.id} className="bg-white rounded-xl p-4 border border-border/50">
                <div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-sm">{p.title}</p><p className="text-xs text-muted-foreground mt-1">{p.participationLevel === "observed" ? "Observé" : p.participationLevel === "assisted" ? "Assisté" : p.participationLevel === "supervised" ? "Réalisé sous supervision" : "Réalisé en autonomie"} · {p.attempts || 1} tentative(s)</p></div><Badge className={p.validated ? "bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)]" : "bg-amber-100 text-amber-800"}>{p.validated ? "Validé" : "À valider"}</Badge></div>
                {p.reflection && <p className="text-xs mt-3 bg-gray-50 rounded-lg p-2">Apprentissage : {p.reflection}</p>}
                {p.validatorName && <p className="text-xs text-muted-foreground mt-2">Validé par {p.validatorName}{p.validatorComment ? ` — ${p.validatorComment}` : ""}</p>}
                {!p.validated && <button className="text-xs text-[var(--pulseboard-red)] mt-2" onClick={() => deleteProcedure.mutate({ id: p.id })}>Supprimer</button>}
              </div>
            ))}
          </div>
        )}

        {/* MES PATIENTS PERSONNELS */}
        {activeTab === "patients" && !showNotes && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">Mes cas ({personalPatients.length})</h2><Button size="sm" onClick={() => setShowAdmitDialog(true)} className="min-h-11 bg-[var(--pulseboard-green)] text-white hover:bg-[var(--pulseboard-green-dark)]">
              <Plus className="w-3.5 h-3.5 mr-1" /> Ajouter un cas pseudonymisé
            </Button></div>
            <Input type="search" value={caseSearch} onChange={event => setCaseSearch(event.target.value)} placeholder="Rechercher par code, diagnostic ou service" aria-label="Rechercher un cas" className="min-h-11 text-base" />
            <div className="flex rounded-lg bg-gray-100 p-1" role="group" aria-label="Filtrer les patients du carnet">
              <button type="button" onClick={() => setShowDischargedPatients(false)} aria-pressed={!showDischargedPatients}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-medium ${!showDischargedPatients ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"}`}>
                En suivi
              </button>
              <button type="button" onClick={() => setShowDischargedPatients(true)} aria-pressed={showDischargedPatients}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-medium ${showDischargedPatients ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"}`}>
                Sortis / historique
              </button>
            </div>
            {personalPatients.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-dashed border-border">
                <ListChecks className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">{showDischargedPatients ? "Aucun patient sorti" : "Aucun patient personnel en suivi"}</p>
                {!showDischargedPatients && <p className="text-xs text-muted-foreground">Admettez un patient pour commencer votre suivi personnel.</p>}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredPersonalPatients.length === 0 ? <p className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">Aucun cas ne correspond à « {caseSearch} ».</p> : filteredPersonalPatients.map(p => (
                    <div key={p.id} role="button" tabIndex={0} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") navigate(`/mon-stage/patient/${p.id}`); }} onClick={() => navigate(`/mon-stage/patient/${p.id}`)}
                    className="min-h-16 bg-card rounded-xl p-4 border border-border/50 cursor-pointer hover:border-[var(--pulseboard-green)]/40 transition-all flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[var(--pulseboard-green-light)] flex items-center justify-center text-[var(--pulseboard-green-dark)] text-xs font-bold shrink-0">
                      {p.firstName[0]}{p.lastName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-base flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>{p.anonymousCode || `CAS-${String(p.id).padStart(4, "0")}`}</span><span className="text-muted-foreground">· {p.firstName} {p.lastName} · {p.age != null ? `${p.age} ans` : "âge non renseigné"}</span>
                        <Lock className="w-3 h-3 text-[var(--pulseboard-green)] shrink-0" />
                      </p>
                      <p className="text-sm text-muted-foreground truncate">{p.diagnosis || "Diagnostic en cours"} {p.serviceName ? `· ${p.serviceName}` : ""}</p>
                    </div>
                    <span className={`text-xs font-semibold ${p.status === "critique" ? "text-[var(--pulseboard-red)]" : p.status === "modere" ? "text-[var(--pulseboard-amber)]" : "text-[var(--pulseboard-green)]"}`}>
                      {p.status === "critique" ? "Critique" : p.status === "modere" ? "Modéré" : "Stable"}
                    </span>
                    {showDischargedPatients && <Badge variant="outline" className="shrink-0">Sorti</Badge>}
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Notes restent dans le contexte des cas. */}
        {activeTab === "patients" && showNotes && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-base">Notes des cas ({myNotes.length})</h2><Button variant="outline" className="min-h-11" onClick={() => setShowNotes(false)}>Retour aux cas</Button></div>
            {myNotes.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-dashed border-border">
                <FileText className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Aucune note rédigée</p>
                <p className="text-xs text-muted-foreground">Ouvrez une fiche patient pour écrire votre première note.</p>
              </div>
            ) : (
              myNotes.map(note => (
                <div key={note.id} className="bg-white rounded-xl p-4 border border-border/50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs uppercase font-bold">{note.type}</Badge>
                      <span className="text-xs font-medium">{note.patientName} {note.patientLastName}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{new Date(note.createdAt).toLocaleDateString("fr-FR")}</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-wrap">{note.content}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Dialog Rotation */}
      <Dialog open={rotationToDelete !== null} onOpenChange={open => { if (!open) setRotationToDelete(null); }}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Supprimer cette rotation ?</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">Cette action retire la rotation de votre carnet. Les cas associés ne sont pas supprimés.</p><DialogFooter><Button variant="outline" className="min-h-11" onClick={() => setRotationToDelete(null)}>Annuler</Button><Button variant="destructive" className="min-h-11" disabled={deleteRotation.isPending} onClick={() => { if (rotationToDelete !== null) deleteRotation.mutate({ id: rotationToDelete }); setRotationToDelete(null); }}>Supprimer la rotation</Button></DialogFooter></DialogContent>
      </Dialog>
      <Dialog open={showRotationDialog} onOpenChange={setShowRotationDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajouter une rotation</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Service *</Label>
                <Input placeholder="ex: Médecine Interne" value={rotForm.serviceName} onChange={e => setRotForm(f => ({ ...f, serviceName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Hôpital *</Label>
                <Input placeholder="ex: CHU de Fann" value={rotForm.hospitalName} onChange={e => setRotForm(f => ({ ...f, hospitalName: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Chef de service</Label>
              <Input placeholder="Nom du superviseur" value={rotForm.supervisorName} onChange={e => setRotForm(f => ({ ...f, supervisorName: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Date de début *</Label>
                <Input type="date" value={rotForm.startDate} onChange={e => setRotForm(f => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Date de fin</Label>
                <Input type="date" value={rotForm.endDate} onChange={e => setRotForm(f => ({ ...f, endDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notes</Label>
              <Textarea placeholder="Objectifs du stage, remarques..." value={rotForm.notes} onChange={e => setRotForm(f => ({ ...f, notes: e.target.value }))} className="h-20 resize-none" />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowRotationDialog(false)}>Annuler</Button>
              <Button
                className="flex-1 bg-[var(--pulseboard-green)] text-white"
                disabled={!rotForm.serviceName || !rotForm.hospitalName || !rotForm.startDate || createRotation.isPending}
                onClick={() => createRotation.mutate({ serviceId: 0, ...rotForm })}
              >
                Ajouter
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Admettre patient personnel */}
      <Dialog open={showAdmitDialog} onOpenChange={setShowAdmitDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Ajouter un cas au carnet personnel</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            {BETA_MODE && (
              <Button
                type="button"
                variant="outline"
                className="w-full border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                onClick={() => {
                  const scenario = BETA_SCENARIOS[Math.floor(Math.random() * BETA_SCENARIOS.length)];
                  setAdmitForm(scenario);
                  setFictitiousDataConfirmed(true);
                }}
              >
                <FlaskConical className="mr-2 h-4 w-4" /> Charger un scénario entièrement fictif
              </Button>
            )}
            <div className="rounded-lg border border-[var(--pulseboard-green)]/20 bg-[var(--pulseboard-green-light)] p-3 text-xs text-[var(--pulseboard-green)]">
              {BETA_MODE
                ? "Phase bêta : toutes les informations doivent être inventées. Ne copiez pas un dossier réel en changeant seulement le nom."
                : "Saisissez deux lettres du prénom, l’initiale du nom et l’âge. Le nom complet, le téléphone et la date de naissance ne sont pas conservés."}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Initiale du nom *</Label>
                <Input maxLength={1} placeholder="D" value={admitForm.lastName} onChange={e => setAdmitForm(f => ({ ...f, lastName: e.target.value.replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 1).toUpperCase() }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">2 premières lettres du prénom *</Label>
                <Input maxLength={2} placeholder="Aw" value={admitForm.firstName} onChange={e => {
                  const letters = e.target.value.replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 2);
                  setAdmitForm(f => ({ ...f, firstName: letters ? `${letters[0].toUpperCase()}${letters.slice(1).toLowerCase()}` : "" }));
                }} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Âge en années *</Label>
              <Input type="number" min={0} max={130} inputMode="numeric" placeholder="ex: 42" value={admitForm.age} onChange={e => setAdmitForm(f => ({ ...f, age: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Type de prise en charge</Label>
              <Select value={admitForm.encounterType} onValueChange={v => setAdmitForm(f => ({ ...f, encounterType: v as "consultation" | "hospitalisation" }))}>
                <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="consultation">Consultation</SelectItem><SelectItem value="hospitalisation">Hospitalisation</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Genre</Label>
                <Select value={admitForm.gender} onValueChange={v => setAdmitForm(f => ({ ...f, gender: v as "M" | "F" }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="M">Masculin</SelectItem>
                    <SelectItem value="F">Féminin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Statut</Label>
                <Select value={admitForm.status} onValueChange={v => setAdmitForm(f => ({ ...f, status: v as any }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stable">Stable</SelectItem>
                    <SelectItem value="modere">Modéré</SelectItem>
                    <SelectItem value="critique">Critique</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Diagnostic</Label>
              <Input placeholder="Diagnostic principal" value={admitForm.diagnosis} onChange={e => setAdmitForm(f => ({ ...f, diagnosis: e.target.value }))} />
              {mayContainFullName(admitForm.diagnosis) && <p className="text-xs text-amber-800" role="status">Ce texte ressemble à un nom complet. Remplacez-le par des initiales, même dans un scénario fictif.</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Service</Label>
                <Input placeholder="ex: Neurologie" value={admitForm.serviceName} onChange={e => setAdmitForm(f => ({ ...f, serviceName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">N° de lit</Label>
                <Input type="number" placeholder="ex: 5" value={admitForm.bedNumber} onChange={e => setAdmitForm(f => ({ ...f, bedNumber: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Allergies</Label>
              <Input placeholder="ex: Pénicilline..." value={admitForm.allergies} onChange={e => setAdmitForm(f => ({ ...f, allergies: e.target.value }))} />
            </div>
            {BETA_MODE && (
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
                <Checkbox
                  className="mt-0.5"
                  checked={fictitiousDataConfirmed}
                  onCheckedChange={checked => setFictitiousDataConfirmed(checked === true)}
                />
                <span>Je confirme que ce patient, son âge, son diagnostic, ses observations et toutes les informations associées sont entièrement fictifs.</span>
              </label>
            )}
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowAdmitDialog(false)}>Annuler</Button>
              <Button
                className="flex-1 bg-[var(--pulseboard-green)] text-white"
                disabled={admitForm.firstName.length !== 2 || !admitForm.lastName || admitForm.age === "" || Number(admitForm.age) < 0 || Number(admitForm.age) > 130 || (BETA_MODE && !fictitiousDataConfirmed) || admitPersonalPatient.isPending}
                onClick={() => admitPersonalPatient.mutate({ ...admitForm, age: Number(admitForm.age), bedNumber: admitForm.bedNumber ? Number(admitForm.bedNumber) : undefined, fictitiousDataConfirmed })}
              >
                Ajouter au carnet
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Compétence */}
      <Dialog open={showCompDialog} onOpenChange={setShowCompDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajouter une compétence</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Compétence *</Label>
              <Input placeholder="ex: Pose de VVP, Ponction lombaire..." value={compForm.title} onChange={e => setCompForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Catégorie</Label>
              <Select value={compForm.category} onValueChange={v => setCompForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CAT_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notes</Label>
              <Input placeholder="Contexte, date, remarques..." value={compForm.notes} onChange={e => setCompForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowCompDialog(false)}>Annuler</Button>
              <Button
                className="flex-1 bg-[var(--pulseboard-green)] text-white"
                disabled={!compForm.title || createComp.isPending}
                onClick={() => createComp.mutate({ title: compForm.title, category: compForm.category as "geste_technique" | "diagnostic" | "therapeutique" | "communication" | "autre", notes: compForm.notes || undefined })}
              >
                Ajouter
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={showProcedureDialog} onOpenChange={setShowProcedureDialog}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Documenter un geste</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Geste *</Label><Input value={procedureForm.title} onChange={e => setProcedureForm(f => ({ ...f, title: e.target.value }))} placeholder="Ex. pose de voie veineuse" /></div>
            <div><Label className="text-xs">Rotation</Label><Select value={procedureForm.rotationId || "none"} onValueChange={v => setProcedureForm(f => ({ ...f, rotationId: v === "none" ? "" : v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sans rotation</SelectItem>{rotations.map(r => <SelectItem key={r.id} value={String(r.id)}>{r.serviceName}</SelectItem>)}</SelectContent></Select></div>
            <div><Label className="text-xs">Cas pseudonymisé associé</Label><Select value={procedureForm.personalPatientId || "none"} onValueChange={v => setProcedureForm(f => ({ ...f, personalPatientId: v === "none" ? "" : v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Aucun cas</SelectItem>{personalPatients.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.anonymousCode || `${p.firstName} ${p.lastName}`}</SelectItem>)}</SelectContent></Select></div>
            <div><Label className="text-xs">Niveau de participation</Label><Select value={procedureForm.participationLevel} onValueChange={v => setProcedureForm(f => ({ ...f, participationLevel: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="observed">Observé</SelectItem><SelectItem value="assisted">Assisté</SelectItem><SelectItem value="supervised">Réalisé sous supervision</SelectItem><SelectItem value="autonomous">Réalisé en autonomie</SelectItem></SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-3"><div><Label className="text-xs">Résultat</Label><Select value={procedureForm.outcome} onValueChange={v => setProcedureForm(f => ({ ...f, outcome: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="success">Réussi</SelectItem><SelectItem value="partial">Partiel</SelectItem><SelectItem value="failed">Non réussi</SelectItem></SelectContent></Select></div><div><Label className="text-xs">Tentatives</Label><Input type="number" min="1" max="20" value={procedureForm.attempts} onChange={e => setProcedureForm(f => ({ ...f, attempts: e.target.value }))} /></div></div>
            <div><Label className="text-xs">Ce que j’ai appris / à améliorer</Label><Textarea rows={4} value={procedureForm.reflection} onChange={e => setProcedureForm(f => ({ ...f, reflection: e.target.value }))} />{mayContainFullName(procedureForm.reflection) && <p className="mt-1 text-xs text-amber-800" role="status">Ce texte ressemble à un nom complet. Remplacez-le par des initiales.</p>}</div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setShowProcedureDialog(false)}>Annuler</Button><Button className="flex-1 bg-[var(--pulseboard-green)] text-white" disabled={procedureForm.title.trim().length < 2 || createProcedure.isPending} onClick={() => createProcedure.mutate({ title: procedureForm.title, rotationId: procedureForm.rotationId ? Number(procedureForm.rotationId) : undefined, personalPatientId: procedureForm.personalPatientId ? Number(procedureForm.personalPatientId) : undefined, participationLevel: procedureForm.participationLevel as any, outcome: procedureForm.outcome as any, attempts: Number(procedureForm.attempts) || 1, reflection: procedureForm.reflection || undefined })}>Enregistrer</Button></div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
      <BottomNav />
    </div>
  );
}
