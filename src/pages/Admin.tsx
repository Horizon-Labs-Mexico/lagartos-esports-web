import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ImagePlus, Loader2, Save, ShieldX } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSiteContent } from "@/hooks/useSiteContent";
import { supabase } from "@/integrations/supabase/client";
import { safeContentLink } from "@/lib/site-content";
import { toast } from "sonner";

type Field = { key: string; es: string; en: string; type?: "image" | "datetime-local" | "url"; localized?: boolean };
const sections: { key: string; es: string; en: string; fields: Field[] }[] = [
  { key: "hero", es: "Torneo", en: "Tournament", fields: [
    { key: "badge", es: "Insignia", en: "Badge", localized: true },
    { key: "title", es: "Título del torneo", en: "Tournament title", localized: true },
    { key: "date", es: "Fecha del contador", en: "Countdown date", type: "datetime-local" },
    { key: "stream", es: "Enlace del stream", en: "Stream link", type: "url" },
    { key: "info", es: "Enlace de información", en: "Information link", type: "url" },
    { key: "bg", es: "Imagen de fondo", en: "Background image", type: "image" },
    { key: "logo", es: "Logo del torneo", en: "Tournament logo", type: "image" },
  ] },
  { key: "jersey", es: "Jersey", en: "Jersey", fields: [
    { key: "title", es: "Título del jersey", en: "Jersey title", localized: true },
    { key: "subtitle", es: "Subtítulo", en: "Subtitle", localized: true },
    { key: "button", es: "Texto del botón", en: "Button text", localized: true },
    { key: "link", es: "Enlace del botón", en: "Button link", type: "url" },
    { key: "image", es: "Imagen del jersey", en: "Jersey image", type: "image" },
  ] },
  { key: "sponsors", es: "Patrocinadores", en: "Sponsors", fields: [
    { key: "title", es: "Título de patrocinadores", en: "Sponsors title", localized: true },
    ...["heineken", "afterlife", "g2a", "university", "xbox"].map((key): Field => ({ key, es: `Logo ${key}`, en: `${key} logo`, type: "image" })),
  ] },
];

const ImageField = ({ id, label, value, onChange, es }: { id: string; label: string; value: string; onChange: (value: string) => void; es: boolean }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const onFile = async (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error(es ? "Usa JPG, PNG o WebP de máximo 5MB" : "Use JPG, PNG or WebP, up to 5MB"); return;
    }
    setBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image(); image.src = url; await image.decode();
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      onChange(canvas.toDataURL("image/webp", 0.85));
    } catch { toast.error(es ? "No se pudo cargar la imagen" : "Could not load image"); }
    finally { URL.revokeObjectURL(url); setBusy(false); }
  };
  return <div className="space-y-2">
    <Label htmlFor={id}>{label}</Label>
    <div className="flex flex-wrap items-center gap-3">
      {value && <img src={value} alt={label} className="h-20 max-w-full rounded-md border border-border object-contain" />}
      <Button type="button" variant="outline" disabled={busy} onClick={() => ref.current?.click()} aria-label={label}>
        {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ImagePlus className="h-4 w-4 mr-2" />}{es ? "Subir imagen" : "Upload image"}
      </Button>
      {value && <Button type="button" variant="ghost" onClick={() => onChange("")}>{es ? "Restablecer" : "Reset"}</Button>}
    </div>
    <input id={id} ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void onFile(file); }} />
  </div>;
};

const Admin = () => {
  const { user, loading } = useAuth();
  const { language } = useLanguage();
  const es = language === "es";
  const navigate = useNavigate();
  const { content, loaded, setValue, error } = useSiteContent();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Record<string, Record<string, string>> | null>(null);
  useEffect(() => {
    if (loading) return;
    if (!user) { navigate("/auth", { replace: true }); return; }
    let active = true;
    setIsAdmin(null);
    supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data }) => { if (active) setIsAdmin(data === true); });
    return () => { active = false; };
  }, [user?.id, loading, navigate]);
  useEffect(() => { if (loaded && draft === null) setDraft(content); }, [loaded, content, draft]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAdmin || !draft || error) return;
    for (const section of sections) for (const field of section.fields) {
      const value = draft[section.key]?.[field.key];
      if (field.type === "url" && value && !safeContentLink(value)) { toast.error(es ? "Introduce un enlace válido" : "Enter a valid link"); return; }
    }
    setSaving(true);
    try {
      const results = await Promise.all(sections.map((section) => setValue(section.key, draft[section.key] || {})));
      if (results.some((result) => result.error)) throw new Error("Save failed");
      toast.success(es ? "Contenido actualizado" : "Content updated");
    } catch { toast.error(es ? "No se pudo guardar todo el contenido" : "Could not save all content"); }
    finally { setSaving(false); }
  };
  if (loading || !user || isAdmin === null || !loaded) return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="h-8 w-8 text-primary animate-spin" /></div>;
  if (!isAdmin) return <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4"><ShieldX className="h-10 w-10 text-destructive" /><p>{es ? "No tienes permisos de administrador" : "You do not have administrator access"}</p><Button variant="outline" onClick={() => navigate("/")}>{es ? "Volver" : "Back"}</Button></div>;
  if (error) return <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4"><p className="text-destructive">{es ? "No se pudo cargar el contenido" : "Could not load content"}</p><Button onClick={() => window.location.reload()}>{es ? "Reintentar" : "Retry"}</Button></div>;
  return <div className="min-h-screen bg-background">
    <Navbar />
    <main className="container mx-auto max-w-5xl px-6 md:px-8 pt-28 pb-20">
      <Button variant="ghost" onClick={() => navigate("/")} className="mb-8 text-muted-foreground"><ArrowLeft className="h-4 w-4 mr-2" />{es ? "Volver" : "Back"}</Button>
      <h1 className="font-monument text-2xl md:text-3xl text-foreground break-words mb-8">{es ? "ADMINISTRACIÓN" : "ADMINISTRATION"}</h1>
      <form onSubmit={save} className="space-y-8">
        {sections.map((section) => <section key={section.key} className="border-b border-border py-6 space-y-6">
          <h2 className="font-monument text-xl text-foreground">{es ? section.es : section.en}</h2>
          <div className="grid md:grid-cols-2 gap-6">{section.fields.map((field) => {
            const key = field.localized ? `${field.key}_${language}` : field.key;
            const value = draft?.[section.key]?.[key] ?? draft?.[section.key]?.[field.key] ?? "";
            const label = es ? field.es : field.en;
            const id = `${section.key}-${field.key}`;
            const change = (value: string) => setDraft((prev) => ({ ...prev, [section.key]: { ...prev?.[section.key], [key]: value } }));
            return field.type === "image" ? <ImageField key={id} id={id} label={label} value={value} onChange={change} es={es} /> : <div key={id} className="space-y-2"><Label htmlFor={id}>{label}</Label><Input id={id} type={field.type === "datetime-local" ? field.type : "text"} value={value} maxLength={field.type === "url" ? 2048 : 200} onChange={(event) => change(event.target.value)} /></div>;
          })}</div>
        </section>)}
        <div className="flex justify-end"><Button type="submit" disabled={saving || !draft} className="px-8">{saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}{es ? "Guardar cambios" : "Save changes"}</Button></div>
      </form>
    </main>
  </div>;
};
export default Admin;
