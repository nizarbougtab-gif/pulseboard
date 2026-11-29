import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PulseBoardBrand from "@/components/PulseBoardBrand";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, EyeOff } from "lucide-react";

export default function Login() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginMessage, setLoginMessage] = useState("");

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState<"externe" | "interne" | "resident" | "medecin" | "">("");
  const [roleConfirmed, setRoleConfirmed] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState("");
  const [regMessage, setRegMessage] = useState("");
  const [accepted, setAccepted] = useState(false);

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      navigate("/mon-stage");
    },
    onError: (err) => setLoginError(err.message),
  });

  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: async (data) => {
      if (data.requiresEmailVerification) {
        setRegPassword("");
        setRegMessage("Compte créé. Consultez votre messagerie et confirmez votre adresse avant de vous connecter.");
        return;
      }
      await utils.auth.me.invalidate();
      navigate("/mon-stage");
    },
    onError: (err) => setRegError(err.message),
  });

  const resendVerification = trpc.auth.resendVerification.useMutation({
    onSuccess: data => {
      setLoginMessage(data.message);
      setRegMessage(data.message);
    },
    onError: error => setLoginError(error.message),
  });

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="mb-8 flex items-center justify-center">
          <PulseBoardBrand />
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Se connecter</TabsTrigger>
            <TabsTrigger value="register">S'inscrire</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card>
              <CardHeader>
                <CardTitle>Connexion</CardTitle>
                <CardDescription>Accédez à votre carnet de stage personnel</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setLoginError("");
                    setLoginMessage("");
                    loginMutation.mutate({ email: loginEmail, password: loginPassword });
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="medecin@chu-fann.sn"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Mot de passe</Label>
                    <div className="relative"><Input id="password" type={showLoginPassword ? "text" : "password"} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required className="pr-12" />
                      <button type="button" className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center text-muted-foreground" onClick={() => setShowLoginPassword(v => !v)} aria-label={showLoginPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>{showLoginPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</button></div>
                  </div>
                  <div className="flex justify-end"><button type="button" onClick={() => navigate("/forgot-password")} className="min-h-11 text-sm text-[var(--pulseboard-green)] hover:underline">Mot de passe oublié ?</button></div>
                  {loginError && <p className="text-sm text-destructive">{loginError}</p>}
                  {loginMessage && <p className="text-sm text-[var(--pulseboard-green)]" role="status">{loginMessage}</p>}
                  {loginError.includes("Confirmez votre adresse") && (
                    <button
                      type="button"
                      className="text-sm text-[var(--pulseboard-green)] hover:underline disabled:opacity-50"
                      disabled={!loginEmail || resendVerification.isPending}
                      onClick={() => resendVerification.mutate({ email: loginEmail })}
                    >
                      {resendVerification.isPending ? "Envoi…" : "Renvoyer l’e-mail de confirmation"}
                    </button>
                  )}
                  <Button
                    type="submit"
                    className="w-full bg-[var(--pulseboard-green)] hover:bg-[var(--pulseboard-green-dark)] text-white"
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? "Connexion…" : "Se connecter"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card>
              <CardHeader>
                <CardTitle>Créer un compte</CardTitle>
                <CardDescription>Créez votre carnet de stage personnel</CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setRegError("");
                    setRegMessage("");
                    if (!regRole) return setRegError("Choisissez votre rôle médical.");
                    if (!roleConfirmed) return setRegError("Confirmez le rôle choisi avant de continuer.");
                    if (!accepted) return setRegError("Vous devez accepter les conditions et la politique de confidentialité.");
                    registerMutation.mutate({ name: regName, email: regEmail, password: regPassword, medicalRole: regRole, acceptTerms: true, acceptPrivacy: true });
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="reg-name">Nom complet</Label>
                    <Input
                      id="reg-name"
                      placeholder="Dr. Ibrahima Diallo"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="medecin@chu-fann.sn"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Mot de passe</Label>
                    <div className="relative"><Input id="reg-password" type={showRegPassword ? "text" : "password"} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} required minLength={10} maxLength={128} autoComplete="new-password" className="pr-12" />
                      <button type="button" className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center text-muted-foreground" onClick={() => setShowRegPassword(v => !v)} aria-label={showRegPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>{showRegPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</button></div>
                    <p className="text-sm text-muted-foreground">10 caractères minimum (128 maximum).</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-role">Rôle médical</Label>
                    <Select value={regRole} onValueChange={(v) => { setRegRole(v as typeof regRole); setRoleConfirmed(false); }}>
                      <SelectTrigger id="reg-role">
                        <SelectValue placeholder="Sélectionnez votre rôle" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="externe">Externe (6e–8e année)</SelectItem>
                        <SelectItem value="interne">Interne</SelectItem>
                        <SelectItem value="resident">Résident</SelectItem>
                        <SelectItem value="medecin">Médecin / Chef de service</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground">Ce choix sera verrouillé après l’inscription. Une correction nécessitera une demande validée.</p>
                  </div>
                  <div className="flex items-start gap-3 rounded-lg border p-3"><Checkbox id="role-confirmation" checked={roleConfirmed} onCheckedChange={value => setRoleConfirmed(value === true)} /><Label htmlFor="role-confirmation" className="text-sm leading-5 font-normal">Je confirme que le rôle sélectionné correspond à ma situation actuelle.</Label></div>
                  <div className="flex items-start gap-3 rounded-lg border p-3"><Checkbox id="legal-consent" checked={accepted} onCheckedChange={value => setAccepted(value === true)} /><Label htmlFor="legal-consent" className="text-sm leading-5 font-normal">J’accepte les <a href="/terms" target="_blank" className="underline">conditions d’utilisation</a> et la <a href="/privacy" target="_blank" className="underline">politique de confidentialité</a>.</Label></div>
                  {regError && <p className="text-sm text-destructive">{regError}</p>}
                  {regMessage && <p className="text-sm text-[var(--pulseboard-green)]" role="status">{regMessage}</p>}
                  {regMessage && (
                    <button
                      type="button"
                      className="text-sm text-[var(--pulseboard-green)] hover:underline disabled:opacity-50"
                      disabled={!regEmail || resendVerification.isPending}
                      onClick={() => resendVerification.mutate({ email: regEmail })}
                    >
                      Renvoyer l’e-mail de confirmation
                    </button>
                  )}
                  <Button
                    type="submit"
                    className="w-full bg-[var(--pulseboard-green)] hover:bg-[var(--pulseboard-green-dark)] text-white"
                    disabled={registerMutation.isPending}
                  >
                    {registerMutation.isPending ? "Création…" : "Créer mon compte"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
