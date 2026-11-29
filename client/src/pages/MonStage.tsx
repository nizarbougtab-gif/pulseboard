import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { ROLE_LABELS, ROLE_COLORS, type MedicalRole } from "@/lib/permissions";
import { toast } from "sonner";
import {
  ArrowLeft, Plus, BookOpen, CheckCircle, Clock, FileText,
  Stethoscope, Award, BarChart2, ListChecks, ChevronRight, LogOut, Activity, Printer, Lock, ShieldCheck, FlaskConical
} from "lucide-react";
import { useState } from "react";
import BottomNav from "@/components/BottomNav";
import { BETA_MODE } from "@/lib/features";

type StageTab = "apercu" | "progression" | "notes" | "patients";
type ProgressTab = "rotations" | "competences" | "gestes";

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
  const [activeProgressTab, setActiveProgressTab] = useState<ProgressTab>("rotations");
  const [showRotationDialog, setShowRotationDialog] = useState(false);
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
    { key: "patients" as StageTab, label: "Patients", icon: ListChecks },
    { key: "progression" as StageTab, label: "Progression", icon: Award },
    { key: "notes" as StageTab, label: "Notes", icon: FileText },
  ];

  const validatedComps = competences.filter(c => c.validated).length;
  const activeRotation = rotations.find(r => !r.endDate);

  const printPortfolio = () => {
    const report = window.open("", "_blank");
    if (!report) return toast.error("Autorisez l'ouverture de la fenêtre du rapport");
    const procedureRows = procedures.map(p => `<tr><td>${p.title}</td><td>${p.participationLevel}</td><td>${p.outcome || "—"}</td><td>${p.validated ? "Validé" : "À valider"}</td></tr>`).join("");
    report.document.write(`<!doctype html><html><head><title>Portfolio de stage</title><style>body{font-family:Arial;padding:36px;color:#17201d}h1{color:#00853F}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:9px;text-align:left}.stats{display:flex;gap:18px;margin:20px 0}.stats b{font-size:22px}small{color:#667}</style></head><body><h1>Portfolio de stage — ${user?.name || ""}</h1><p>Généré le ${new Date().toLocaleDateString("fr-FR")}</p><div class="stats"><div><b>${rotations.length}</b><br><small>Rotations</small></div><div><b>${personalPatients.length}</b><br><small>Cas pseudonymisés</small></div><div><b>${procedures.length}</b><br><small>Gestes</small></div><div><b>${validatedComps}/${competences.length}</b><br><small>Compétences</small></div></div><h2>Gestes documentés</h2><table><thead><tr><th>Geste</th><th>Participation</th><th>Résultat</th><th>Validation</th></tr></thead><tbody>${procedureRows || "<tr><td colspan='4'>Aucun geste</td></tr>"}</tbody></table><script>window.onload=()=>window.print()<\/script></body></html>`);
    report.document.close();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b border-border/50 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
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
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${ROLE_COLORS[medicalRole as MedicalRole]}`}>
              {ROLE_LABELS[medicalRole as MedicalRole]}
            </span>
          )}
          <button type="button" onClick={() => logout()} aria-label="Se déconnecter" title="Se déconnecter" className="text-muted-foreground hover:text-[var(--pulseboard-red)] p-1">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* User info */}
      <div className="px-4 pt-5 pb-3">
        <h1 className="text-lg font-bold">{user?.name || "Utilisateur"}</h1>
        {activeRotation && (
          <p className="text-sm text-muted-foreground mt-0.5">
            En stage · {activeRotation.serviceName} — {activeRotation.hospitalName}
          </p>
        )}
      </div>

      <div className="px-4 pb-3 max-w-5xl mx-auto w-full">
        <div className="rounded-xl border border-[var(--pulseboard-green)]/20 bg-[var(--pulseboard-green-light)] p-3 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-white text-[var(--pulseboard-green)] flex items-center justify-center shrink-0"><ShieldCheck className="w-4 h-4" /></div>
          <div><div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--pulseboard-green-dark)]"><Lock className="w-3.5 h-3.5" /> Espace personnel et privé</div><p className="text-xs text-muted-foreground mt-0.5">Vos cas sont pseudonymisés et ne sont pas visibles dans le Hall collectif du service.</p></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 flex gap-1 overflow-x-auto overscroll-x-contain pb-1 max-w-5xl mx-auto w-full" role="tablist" aria-label="Sections du carnet">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeTab === tab.key
                ? "bg-[var(--pulseboard-green)] text-white"
                : "bg-white text-muted-foreground border border-border/50 hover:border-[var(--pulseboard-green)]/40"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4 space-y-4 max-w-5xl mx-auto w-full">

        {/* APERÇU */}
        {activeTab === "apercu" && (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-3">
              <Button className="min-h-11 bg-[var(--pulseboard-green)] text-white" onClick={() => setShowAdmitDialog(true)}><Plus className="w-4 h-4 mr-2" />Ajouter un cas fictif</Button>
              <Button variant="outline" className="min-h-11" onClick={() => setShowProcedureDialog(true)}><Activity className="w-4 h-4 mr-2" />Documenter un geste</Button>
              <Button variant="outline" className="min-h-11" onClick={() => setActiveTab("notes")}><FileText className="w-4 h-4 mr-2" />Voir mes notes</Button>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {[
                { label: "Notes écrites", value: stats?.notes ?? 0, icon: FileText, color: "text-[var(--pulseboard-green)]", bg: "bg-[var(--pulseboard-green-light)]" },
                { label: "Tâches créées", value: stats?.tasks ?? 0, icon: ListChecks, color: "text-amber-600", bg: "bg-amber-50" },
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
            </div>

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

            <Button variant="outline" size="sm" className="min-h-10" onClick={printPortfolio}><Printer className="w-4 h-4 mr-2" />Exporter le portfolio en PDF</Button>

            {/* Notes récentes */}
            {myNotes.length > 0 && (
              <div className="bg-white rounded-xl border border-border/50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
                  <span className="text-sm font-semibold">Notes récentes</span>
                  <button onClick={() => setActiveTab("notes")} className="text-xs text-[var(--pulseboard-green)]">Voir tout</button>
                </div>
                {myNotes.slice(0, 3).map(note => (
                  <div key={note.id} className="px-4 py-3 border-b border-border/50 last:border-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">{note.type}</span>
                      <span className="text-[10px] text-muted-foreground">{new Date(note.createdAt).toLocaleDateString("fr-FR")}</span>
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
            {([{ key: "rotations", label: "Rotations" }, { key: "competences", label: "Compétences" }, { key: "gestes", label: "Gestes" }] as const).map(item => (
              <button key={item.key} type="button" role="tab" aria-selected={activeProgressTab === item.key} onClick={() => setActiveProgressTab(item.key)}
                className={`min-h-10 whitespace-nowrap rounded-lg border px-3 text-sm font-medium ${activeProgressTab === item.key ? "border-[var(--pulseboard-green)] bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green-dark)]" : "border-border bg-white text-muted-foreground"}`}>
                {item.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === "progression" && activeProgressTab === "rotations" && (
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
                        {!r.endDate && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)] font-semibold">En cours</span>}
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
                      onClick={() => { if (confirm("Supprimer cette rotation ?")) deleteRotation.mutate({ id: r.id }); }}
                      className="text-muted-foreground hover:text-[var(--pulseboard-red)] text-xs px-2 py-1"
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
                          <span className="text-[10px] text-muted-foreground">Validé par {c.validatorName}</span>
                        )}
                        {c.notes && <span className="text-[10px] text-muted-foreground italic">{c.notes}</span>}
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
                {p.validatorName && <p className="text-[10px] text-muted-foreground mt-2">Validé par {p.validatorName}{p.validatorComment ? ` — ${p.validatorComment}` : ""}</p>}
                {!p.validated && <button className="text-xs text-[var(--pulseboard-red)] mt-2" onClick={() => deleteProcedure.mutate({ id: p.id })}>Supprimer</button>}
              </div>
            ))}
          </div>
        )}

        {/* MES PATIENTS PERSONNELS */}
        {activeTab === "patients" && (
          <div className="space-y-3">
            <Button size="sm" onClick={() => setShowAdmitDialog(true)} className="w-full min-h-11 bg-[var(--pulseboard-green)] text-white hover:bg-[var(--pulseboard-green-dark)]">
              <Plus className="w-3.5 h-3.5 mr-1" /> Ajouter un cas pseudonymisé
            </Button>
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
                {personalPatients.map(p => (
                  <div key={p.id} onClick={() => navigate(`/mon-stage/patient/${p.id}`)}
                    className="bg-white rounded-xl p-4 border border-border/50 cursor-pointer hover:border-[var(--pulseboard-green)]/40 transition-all flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[var(--pulseboard-green-light)] flex items-center justify-center text-[var(--pulseboard-green-dark)] text-xs font-bold shrink-0">
                      {p.firstName[0]}{p.lastName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm flex items-center gap-1.5">
                        {p.firstName} {p.lastName} · {p.age != null ? `${p.age} ans` : "âge non renseigné"} · {p.anonymousCode || `CAS-${String(p.id).padStart(4, "0")}`}
                        <Lock className="w-3 h-3 text-[var(--pulseboard-green)] shrink-0" />
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{p.diagnosis || "Diagnostic en cours"} {p.serviceName ? `· ${p.serviceName}` : ""}</p>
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

        {/* MES NOTES */}
        {activeTab === "notes" && (
          <div className="space-y-3">
            <h2 className="font-semibold text-sm">Mes notes cliniques ({myNotes.length})</h2>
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
                      <Badge variant="outline" className="text-[10px] uppercase font-bold">{note.type}</Badge>
                      <span className="text-xs font-medium">{note.patientName} {note.patientLastName}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{new Date(note.createdAt).toLocaleDateString("fr-FR")}</span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-wrap">{note.content}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Dialog Rotation */}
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
            <div><Label className="text-xs">Ce que j’ai appris / à améliorer</Label><Textarea rows={4} value={procedureForm.reflection} onChange={e => setProcedureForm(f => ({ ...f, reflection: e.target.value }))} /></div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setShowProcedureDialog(false)}>Annuler</Button><Button className="flex-1 bg-[var(--pulseboard-green)] text-white" disabled={procedureForm.title.trim().length < 2 || createProcedure.isPending} onClick={() => createProcedure.mutate({ title: procedureForm.title, rotationId: procedureForm.rotationId ? Number(procedureForm.rotationId) : undefined, personalPatientId: procedureForm.personalPatientId ? Number(procedureForm.personalPatientId) : undefined, participationLevel: procedureForm.participationLevel as any, outcome: procedureForm.outcome as any, attempts: Number(procedureForm.attempts) || 1, reflection: procedureForm.reflection || undefined })}>Enregistrer</Button></div>
          </div>
        </DialogContent>
      </Dialog>
      <BottomNav />
    </div>
  );
}
