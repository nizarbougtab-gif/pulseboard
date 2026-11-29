import { trpc } from "@/lib/trpc";
import { mayContainFullName } from "@/lib/privacyHints";
import { useParams, useLocation } from "wouter";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, FileText, ListChecks, Heart, Eye, Plus, CheckCircle, Clock, Lock, Pencil } from "lucide-react";
import BottomNav from "@/components/BottomNav";

type Tab = "notes" | "taches" | "vitaux" | "obs";

export default function PersonalPatientView() {
  const { id } = useParams<{ id: string }>();
  const patientId = Number(id);
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<Tab>("notes");
  const [showNoteDialog, setShowNoteDialog] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [showVitalsDialog, setShowVitalsDialog] = useState(false);
  const [showObsDialog, setShowObsDialog] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState<null | { kind: "vitals" | "observation"; id: number; createdAt: Date | string }>(null);
  const [correctionForm, setCorrectionForm] = useState({ correctedText: "", reason: "" });

  const [noteForm, setNoteForm] = useState({ type: "dar" as "dar" | "soap" | "libre", content: "" });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", priority: "medium" as "low" | "medium" | "high" | "urgent" });
  const [vitalsForm, setVitalsForm] = useState({ temperature: "", bloodPressure: "", heartRate: "", respiratoryRate: "", oxygenSaturation: "", gcs: "", pain: "", notes: "" });
  const [obsForm, setObsForm] = useState({ content: "", category: "clinique" as "clinique" | "infirmier" | "evolution" | "autre" });

  const utils = trpc.useUtils();
  const { data: patient, isLoading } = trpc.personalPatients.get.useQuery({ id: patientId });
  const { data: notes = [] } = trpc.personalPatients.notes.useQuery({ personalPatientId: patientId });
  const { data: tasks = [] } = trpc.personalPatients.tasks.useQuery({ personalPatientId: patientId });
  const { data: vitals = [] } = trpc.personalPatients.vitals.useQuery({ personalPatientId: patientId });
  const { data: observations = [] } = trpc.personalPatients.observations.useQuery({ personalPatientId: patientId });
  const { data: corrections = [] } = trpc.personalPatients.corrections.useQuery({ personalPatientId: patientId });

  const addNote = trpc.personalPatients.addNote.useMutation({
    onSuccess: () => { utils.personalPatients.notes.invalidate(); setShowNoteDialog(false); setNoteForm({ type: "dar", content: "" }); toast.success("Note ajoutée"); },
  });
  const addTask = trpc.personalPatients.addTask.useMutation({
    onSuccess: () => { utils.personalPatients.tasks.invalidate(); setShowTaskDialog(false); setTaskForm({ title: "", description: "", priority: "medium" }); toast.success("Tâche ajoutée"); },
  });
  const updateTask = trpc.personalPatients.updateTask.useMutation({
    onSuccess: () => { utils.personalPatients.tasks.invalidate(); setShowTaskDialog(false); setEditingTaskId(null); setTaskForm({ title: "", description: "", priority: "medium" }); toast.success("Tâche modifiée"); },
    onError: error => toast.error(error.message),
  });
  const completeTask = trpc.personalPatients.completeTask.useMutation({
    onSuccess: () => { utils.personalPatients.tasks.invalidate(); },
  });
  const deleteTask = trpc.personalPatients.deleteTask.useMutation({
    onSuccess: () => { utils.personalPatients.tasks.invalidate(); },
  });
  const addVitals = trpc.personalPatients.addVitals.useMutation({
    onSuccess: () => { utils.personalPatients.vitals.invalidate(); setShowVitalsDialog(false); setVitalsForm({ temperature: "", bloodPressure: "", heartRate: "", respiratoryRate: "", oxygenSaturation: "", gcs: "", pain: "", notes: "" }); toast.success("Vitaux enregistrés"); },
  });
  const addObs = trpc.personalPatients.addObservation.useMutation({
    onSuccess: () => { utils.personalPatients.observations.invalidate(); setShowObsDialog(false); setObsForm({ content: "", category: "clinique" }); toast.success("Observation ajoutée"); },
  });
  const addCorrection = trpc.personalPatients.addCorrection.useMutation({
    onSuccess: () => {
      utils.personalPatients.corrections.invalidate();
      setCorrectionTarget(null);
      setCorrectionForm({ correctedText: "", reason: "" });
      toast.success("Correction datée enregistrée ; l’entrée originale est conservée");
    },
    onError: error => toast.error(error.message),
  });
  const updateStatus = trpc.personalPatients.update.useMutation({
    onSuccess: () => { utils.personalPatients.get.invalidate(); toast.success("Statut mis à jour"); },
  });
  const discharge = trpc.personalPatients.update.useMutation({
    onSuccess: (_result, variables) => { toast.success(variables.discharged ? "Patient déplacé dans l’historique" : "Suivi du patient réactivé"); navigate("/mon-stage"); },
  });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-[var(--pulseboard-green)] border-t-transparent rounded-full animate-spin" /></div>;
  if (!patient) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Patient introuvable</div>;

  const statusLabel = patient.status === "critique" ? "Critique" : patient.status === "modere" ? "Modéré" : "Stable";

  const tabs: { id: Tab; icon: any; label: string }[] = [
    { id: "notes", icon: FileText, label: "Notes" },
    { id: "taches", icon: ListChecks, label: "Tâches" },
    { id: "vitaux", icon: Heart, label: "Vitaux" },
    { id: "obs", icon: Eye, label: "Obs." },
  ];
  const primaryAction = {
    notes: { label: "Nouvelle note", open: () => setShowNoteDialog(true) },
    taches: { label: "Nouvelle tâche", open: () => setShowTaskDialog(true) },
    vitaux: { label: "Enregistrer vitaux", open: () => setShowVitalsDialog(true) },
    obs: { label: "Nouvelle observation", open: () => setShowObsDialog(true) },
  }[activeTab];

  return (
    <div className="min-h-screen bg-background flex flex-col pb-16 md:pb-0">
      {/* Header */}
      <header className="bg-white border-b border-border/50 px-3 sm:px-6 py-3 sticky top-0 z-10">
        <div className="flex items-start gap-3">
        <button onClick={() => navigate("/mon-stage")} className="mt-1 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Retour au carnet">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="font-bold text-lg leading-6 truncate">{patient.firstName} {patient.lastName}</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pulseboard-green-light)] px-2 py-1 text-xs font-semibold text-[var(--pulseboard-green-dark)] shrink-0">
              <Lock className="w-3 h-3" /> Personnel
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground truncate">
            {patient.age != null ? `${patient.age} ans` : "Âge non renseigné"} · {patient.anonymousCode || `CAS-${String(patient.id).padStart(4, "0")}`} · {patient.diagnosis || "Diagnostic en cours"}
          </p>
        </div>
        <span className={`hidden sm:inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${patient.status === "critique" ? "bg-[var(--pulseboard-red-light)] text-[var(--pulseboard-red)]" : patient.status === "modere" ? "bg-[var(--pulseboard-amber-light)] text-[var(--pulseboard-amber)]" : "bg-[var(--pulseboard-green-light)] text-[var(--pulseboard-green)]"}`}>
          {statusLabel}
        </span>
        </div>
        <div className="mt-2 flex items-center gap-2 pl-14">
          <Select value={patient.status} onValueChange={(v) => updateStatus.mutate({ id: patientId, status: v as any })}>
          <SelectTrigger className="min-h-11 w-[140px] text-sm sm:w-36" aria-label="Modifier le statut">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="stable">Stable</SelectItem>
            <SelectItem value="modere">Modéré</SelectItem>
            <SelectItem value="critique">Critique</SelectItem>
          </SelectContent>
        </Select>
          <Button aria-label={primaryAction.label} title={primaryAction.label} className="min-h-11 min-w-0 flex-1 bg-[var(--pulseboard-green)] px-2 text-white hover:bg-[var(--pulseboard-green-dark)] sm:flex-none sm:px-4" onClick={primaryAction.open}>
            <Plus className="mr-1 h-4 w-4 shrink-0 sm:mr-2" /> <span className="truncate">{primaryAction.label}</span>
          </Button>
        </div>
      </header>

      {/* Tabs */}
      <nav aria-label="Contenu du cas" className="bg-white border-b border-border/50 flex overflow-x-auto overscroll-x-contain">
        {tabs.map(({ id, icon: Icon, label }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            aria-current={activeTab === id ? "page" : undefined}
            className={`min-h-12 min-w-[76px] shrink-0 flex items-center justify-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === id ? "border-[var(--pulseboard-green)] text-[var(--pulseboard-green)]" : "border-transparent text-muted-foreground"}`}>
            <Icon className="w-4 h-4" />{label}
          </button>
        ))}
      </nav>

      {/* Content */}
      <div className="flex-1 p-4 space-y-3 overflow-y-auto">

        {/* NOTES */}
        {activeTab === "notes" && (
          <>
            {notes.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Aucune note</p>}
            {notes.map(n => (
              <div key={n.id} className="bg-white rounded-xl p-4 border border-border/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[var(--pulseboard-green)]">{n.type}</span>
                  <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleDateString("fr-FR")}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{n.content}</p>
              </div>
            ))}
          </>
        )}

        {/* TÂCHES */}
        {activeTab === "taches" && (
          <>
            {tasks.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Aucune tâche</p>}
            {tasks.map(t => (
              <div key={t.id} className="bg-white rounded-xl p-4 border border-border/50 flex items-center gap-3">
                <button onClick={() => t.status === "pending" && completeTask.mutate({ id: t.id })}>
                  {t.status === "completed" ? <CheckCircle className="w-5 h-5 text-[var(--pulseboard-green)]" /> : <Clock className="w-5 h-5 text-muted-foreground" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${t.status === "completed" ? "line-through text-muted-foreground" : ""}`}>{t.title}</p>
                  {t.description && <p className="text-xs text-muted-foreground">{t.description}</p>}
                </div>
                <button type="button" aria-label={`Modifier la tâche : ${t.title}`} onClick={() => { setEditingTaskId(t.id); setTaskForm({ title: t.title, description: t.description || "", priority: t.priority || "medium" }); setShowTaskDialog(true); }} className="text-muted-foreground hover:text-[var(--pulseboard-green)]">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => deleteTask.mutate({ id: t.id })} className="text-muted-foreground hover:text-[var(--pulseboard-red)] text-xs">✕</button>
              </div>
            ))}
          </>
        )}

        {/* VITAUX */}
        {activeTab === "vitaux" && (
          <>
            {vitals.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Aucun relevé</p>}
            {vitals.map(v => (
              <div key={v.id} className="bg-white rounded-xl p-4 border border-border/50">
                <p className="text-[10px] text-muted-foreground mb-2">{new Date(v.recordedAt).toLocaleString("fr-FR")}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {v.temperature && <span>🌡️ {v.temperature}°C</span>}
                  {v.bloodPressure && <span>💓 {v.bloodPressure}</span>}
                  {v.heartRate && <span>❤️ {v.heartRate} bpm</span>}
                  {v.oxygenSaturation && <span>🫁 SpO2 {v.oxygenSaturation}%</span>}
                  {v.respiratoryRate && <span>💨 FR {v.respiratoryRate}/min</span>}
                  {v.gcs && <span>🧠 GCS {v.gcs}</span>}
                </div>
                {v.notes && <p className="text-xs text-muted-foreground mt-2">{v.notes}</p>}
                {corrections.filter(c => c.targetType === "vitals" && c.targetId === v.id).map(c => (
                  <div key={c.id} className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
                    <p className="font-semibold">Correction · {new Date(c.createdAt).toLocaleString("fr-FR")}</p>
                    <p className="mt-1 whitespace-pre-wrap">{c.correctedContent}</p>
                    <p className="mt-1 text-muted-foreground">Motif : {c.reason}</p>
                  </div>
                ))}
                <button type="button" onClick={() => { setCorrectionTarget({ kind: "vitals", id: v.id, createdAt: v.recordedAt }); setCorrectionForm({ correctedText: "", reason: "" }); }}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--pulseboard-green)]">
                  <Pencil className="w-3.5 h-3.5" /> Ajouter une correction
                </button>
              </div>
            ))}
          </>
        )}

        {/* OBSERVATIONS */}
        {activeTab === "obs" && (
          <>
            {observations.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Aucune observation</p>}
            {observations.map(o => (
              <div key={o.id} className="bg-white rounded-xl p-4 border border-border/50">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase text-[var(--pulseboard-green)]">{o.category}</span>
                  <span className="text-[10px] text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("fr-FR")}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{o.content}</p>
                {corrections.filter(c => c.targetType === "observation" && c.targetId === o.id).map(c => (
                  <div key={c.id} className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
                    <p className="font-semibold">Correction · {new Date(c.createdAt).toLocaleString("fr-FR")}</p>
                    <p className="mt-1 whitespace-pre-wrap">{c.correctedContent}</p>
                    <p className="mt-1 text-muted-foreground">Motif : {c.reason}</p>
                  </div>
                ))}
                <button type="button" onClick={() => { setCorrectionTarget({ kind: "observation", id: o.id, createdAt: o.createdAt }); setCorrectionForm({ correctedText: "", reason: "" }); }}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--pulseboard-green)]">
                  <Pencil className="w-3.5 h-3.5" /> Ajouter une correction
                </button>
              </div>
            ))}
          </>
        )}

        {/* Sortie patient */}
        <button onClick={() => discharge.mutate({ id: patientId, discharged: !patient.discharged })}
          className="w-full text-xs text-muted-foreground hover:text-[var(--pulseboard-red)] py-3 transition-colors">
          {patient.discharged ? "Réactiver le suivi" : "Marquer comme sorti — retrouver ensuite dans l’historique"}
        </button>
      </div>

      {/* Note dialog */}
      <Dialog open={showNoteDialog} onOpenChange={setShowNoteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Nouvelle note</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Select value={noteForm.type} onValueChange={(v) => setNoteForm(p => ({ ...p, type: v as any }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="dar">DAR</SelectItem>
                <SelectItem value="soap">SOAP</SelectItem>
                <SelectItem value="libre">Libre</SelectItem>
              </SelectContent>
            </Select>
            <Textarea placeholder="Contenu de la note..." value={noteForm.content} onChange={e => setNoteForm(p => ({ ...p, content: e.target.value }))} rows={5} />
            {mayContainFullName(noteForm.content) && <p className="text-xs text-amber-800" role="status">Cette note semble contenir un nom complet. Utilisez des initiales et des données fictives en phase bêta.</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNoteDialog(false)}>Annuler</Button>
            <Button className="bg-[var(--pulseboard-green)] text-white" disabled={!noteForm.content.trim()} onClick={() => addNote.mutate({ personalPatientId: patientId, ...noteForm })}>Ajouter</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task dialog */}
      <Dialog open={showTaskDialog} onOpenChange={open => { setShowTaskDialog(open); if (!open) { setEditingTaskId(null); setTaskForm({ title: "", description: "", priority: "medium" }); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editingTaskId === null ? "Nouvelle tâche" : "Modifier la tâche"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Titre de la tâche" value={taskForm.title} onChange={e => setTaskForm(p => ({ ...p, title: e.target.value }))} />
            <Input placeholder="Description (optionnel)" value={taskForm.description} onChange={e => setTaskForm(p => ({ ...p, description: e.target.value }))} />
            <Select value={taskForm.priority} onValueChange={(v) => setTaskForm(p => ({ ...p, priority: v as any }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Faible</SelectItem>
                <SelectItem value="medium">Moyen</SelectItem>
                <SelectItem value="high">Élevé</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowTaskDialog(false)}>Annuler</Button>
            <Button className="bg-[var(--pulseboard-green)] text-white" disabled={!taskForm.title.trim() || updateTask.isPending || addTask.isPending}
              onClick={() => editingTaskId === null
                ? addTask.mutate({ personalPatientId: patientId, ...taskForm })
                : updateTask.mutate({ id: editingTaskId, ...taskForm })}>
              {editingTaskId === null ? "Ajouter" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vitals dialog */}
      <Dialog open={showVitalsDialog} onOpenChange={setShowVitalsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Enregistrer les vitaux</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: "temperature", label: "Température (°C)" },
              { key: "bloodPressure", label: "Tension (mmHg)" },
              { key: "heartRate", label: "FC (bpm)" },
              { key: "oxygenSaturation", label: "SpO2 (%)" },
              { key: "respiratoryRate", label: "FR (/min)" },
              { key: "gcs", label: "GCS" },
              { key: "pain", label: "Douleur /10" },
            ].map(({ key, label }) => (
              <div key={key}>
                <Label className="text-xs">{label}</Label>
                <Input className="mt-1 h-8 text-sm" value={(vitalsForm as any)[key]} onChange={e => setVitalsForm(p => ({ ...p, [key]: e.target.value }))} />
              </div>
            ))}
            <div className="col-span-2">
              <Label className="text-xs">Notes</Label>
              <Input className="mt-1 h-8 text-sm" value={vitalsForm.notes} onChange={e => setVitalsForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowVitalsDialog(false)}>Annuler</Button>
            <Button className="bg-[var(--pulseboard-green)] text-white" onClick={() => addVitals.mutate({ personalPatientId: patientId, ...vitalsForm })}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Observation dialog */}
      <Dialog open={showObsDialog} onOpenChange={setShowObsDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Nouvelle observation</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Select value={obsForm.category} onValueChange={(v) => setObsForm(p => ({ ...p, category: v as any }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="clinique">Clinique</SelectItem>
                <SelectItem value="infirmier">Infirmier</SelectItem>
                <SelectItem value="evolution">Évolution</SelectItem>
                <SelectItem value="autre">Autre</SelectItem>
              </SelectContent>
            </Select>
            <Textarea placeholder="Observation..." value={obsForm.content} onChange={e => setObsForm(p => ({ ...p, content: e.target.value }))} rows={4} />
            {mayContainFullName(obsForm.content) && <p className="text-xs text-amber-800" role="status">Cette observation semble contenir un nom complet. Utilisez des initiales et des données fictives en phase bêta.</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowObsDialog(false)}>Annuler</Button>
            <Button className="bg-[var(--pulseboard-green)] text-white" disabled={!obsForm.content.trim()} onClick={() => addObs.mutate({ personalPatientId: patientId, ...obsForm })}>Ajouter</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={correctionTarget !== null} onOpenChange={open => { if (!open) setCorrectionTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Ajouter une correction datée</DialogTitle></DialogHeader>
          <p className="text-xs text-muted-foreground">
            {correctionTarget?.kind === "vitals" ? "Correction du relevé de constantes" : "Correction de l’observation"} #{correctionTarget?.id} du {correctionTarget ? new Date(correctionTarget.createdAt).toLocaleString("fr-FR") : ""}. L’entrée originale sera conservée ; la correction sera affichée avec elle.
          </p>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="correction-text" className="text-xs">Texte ou valeur corrigée *</Label>
              <Textarea id="correction-text" value={correctionForm.correctedText} onChange={e => setCorrectionForm(form => ({ ...form, correctedText: e.target.value }))} rows={3} placeholder="Saisir la correction exacte" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="correction-reason" className="text-xs">Motif de la correction *</Label>
              <Textarea id="correction-reason" value={correctionForm.reason} onChange={e => setCorrectionForm(form => ({ ...form, reason: e.target.value }))} rows={2} placeholder="Ex. erreur de saisie" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCorrectionTarget(null)}>Annuler</Button>
            <Button disabled={!correctionForm.correctedText.trim() || !correctionForm.reason.trim() || addCorrection.isPending}
              onClick={() => {
                if (!correctionTarget) return;
                addCorrection.mutate({
                  personalPatientId: patientId,
                  targetType: correctionTarget.kind,
                  targetId: correctionTarget.id,
                  correctedContent: correctionForm.correctedText.trim(),
                  reason: correctionForm.reason.trim(),
                });
              }}>
              Enregistrer la correction
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
}
