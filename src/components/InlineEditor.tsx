import { createContext, useContext, useEffect, useState, ReactNode, ReactElement, cloneElement } from "react";
import { useLocation } from "react-router-dom";
import { Pencil, Check, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSiteContent } from "@/hooks/useSiteContent";
import { supabase } from "@/integrations/supabase/client";
import { safeContentLink } from "@/lib/site-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

type Kind = "text" | "image" | "date" | "link";
type Target = { section: string; field: string; kind: Kind; value: string; label: string; localized: boolean };
const EditorContext = createContext({ enabled: false, isAdmin: false, toggle: () => {} });
export const useInlineEditor = () => useContext(EditorContext);

export function EditableText({ section = "copy", field, children }: { section?: string; field: string; children: string }) {
  const { get } = useSiteContent();
  return <span data-edit-section={section} data-edit-field={field} data-edit-kind="text" data-edit-localized="true">{get(section, field, children)}</span>;
}
export function EditableElement({ section, field, kind, localized = false, children }: { section: string; field: string; kind: Kind; localized?: boolean; children: ReactElement }) {
  const { get } = useSiteContent();
  const props = children.props;
  const original = kind === "image" ? props.src : kind === "link" ? props.href : kind === "date" ? props["data-edit-value"] : "";
  const value = get(section, field, original || "");
  const change = kind === "image" ? { src: value } : kind === "link" ? { href: safeContentLink(value, original) } : {};
  return cloneElement(children, { ...change, "data-edit-section": section, "data-edit-field": field, "data-edit-kind": kind, "data-edit-value": value, "data-edit-localized": String(localized) });
}

export function InlineEditorProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { content, loaded, error, setValue } = useSiteContent();
  const location = useLocation();
  const es = language === "es";
  const [isAdmin, setIsAdmin] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setIsAdmin(false); setEnabled(false); setTarget(null);
    if (user) supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data }) => { if (active) setIsAdmin(data === true); });
    return () => { active = false; };
  }, [user?.id]);
  useEffect(() => { setTarget(null); }, [location.pathname, language]);
  const active = enabled && isAdmin && !["/auth", "/profile", "/admin"].includes(location.pathname);
  useEffect(() => {
    if (!active || target) return;
    const select = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && !["Enter", " "].includes(event.key)) return;
      const element = (event.target as Element)?.closest<HTMLElement>("[data-edit-section]");
      if (!element) return;
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      const kind = element.dataset.editKind as Kind;
      const value = kind === "text" ? element.textContent || "" : element.dataset.editValue || "";
      setTarget({ section: element.dataset.editSection!, field: element.dataset.editField!, kind, value, label: element.getAttribute("alt") || value.slice(0, 70), localized: element.dataset.editLocalized === "true" });
      setDraft(value);
    };
    document.addEventListener("click", select, true); document.addEventListener("keydown", select, true);
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-edit-section]"));
    const previous = elements.map((element) => element.getAttribute("tabindex"));
    elements.forEach((element) => element.setAttribute("tabindex", "0"));
    return () => {
      document.removeEventListener("click", select, true); document.removeEventListener("keydown", select, true);
      elements.forEach((element, i) => previous[i] === null ? element.removeAttribute("tabindex") : element.setAttribute("tabindex", previous[i]!));
    };
  }, [active, target, location.pathname, content]);
  const save = async () => {
    if (!target || !isAdmin || !loaded || error) return;
    if (target.kind === "link" && !safeContentLink(draft) && !draft.startsWith("#")) { toast.error(es ? "Introduce un enlace válido" : "Enter a valid link"); return; }
    if (target.kind === "date" && !Number.isFinite(Date.parse(draft))) { toast.error(es ? "Introduce una fecha válida" : "Enter a valid date"); return; }
    setBusy(true);
    try {
      const field = target.localized ? `${target.field}_${language}` : target.field;
      const result = await setValue(target.section, { ...content[target.section], [field]: draft });
      if (result.error) throw result.error;
      toast.success(es ? "Cambio guardado" : "Change saved"); setTarget(null);
    } catch { toast.error(es ? "No se pudo guardar. Intenta otra vez." : "Could not save. Try again."); }
    finally { setBusy(false); }
  };
  const upload = async (file?: File) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { toast.error(es ? "Usa JPG, PNG o WebP de máximo 5MB" : "Use JPG, PNG or WebP, up to 5MB"); return; }
    setImageBusy(true); const url = URL.createObjectURL(file);
    try {
      const image = new Image(); image.src = url; await image.decode();
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas"); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d"); if (!context) throw new Error("Canvas unavailable");
      context.drawImage(image, 0, 0, canvas.width, canvas.height); setDraft(canvas.toDataURL("image/webp", 0.85));
    } catch { toast.error(es ? "No se pudo cargar la imagen" : "Could not load image"); }
    finally { URL.revokeObjectURL(url); setImageBusy(false); }
  };
  return <EditorContext.Provider value={{ enabled: active, isAdmin, toggle: () => { setEnabled((value) => !value); setTarget(null); } }}>
    <div className={active ? "inline-editing" : undefined}>{children}</div>
    {active && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-full border border-primary/50 bg-background/95 px-5 py-3 shadow-lg max-w-[calc(100%-2rem)]">
      <Pencil className="h-4 w-4 text-primary shrink-0" /><span className="text-sm whitespace-nowrap">{es ? "Pulsa un elemento para editar" : "Click an element to edit"}</span>
      <Button size="sm" variant="ghost" onClick={() => setEnabled(false)}><Check className="h-4 w-4 mr-1" />{es ? "Listo" : "Done"}</Button>
    </div>}
    <Dialog open={!!target} onOpenChange={(open) => { if (!open && !busy && !imageBusy) setTarget(null); }}>
      <DialogContent className="max-w-lg w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto" onCloseAutoFocus={(event) => event.preventDefault()}>
        <DialogTitle>{es ? "Editar elemento" : "Edit element"}</DialogTitle>
        <DialogDescription>{target?.kind === "text" ? (es ? "Texto en español. El inglés se edita al cambiar de idioma." : "English text. Switch languages to edit Spanish.") : (es ? "El cambio guardado aparecerá en todo el sitio en tiempo real." : "Saved changes appear across the site in real time.")}</DialogDescription>
        {target?.kind === "image" ? <div className="space-y-4">
          {draft && <img src={draft} alt={es ? "Vista previa" : "Preview"} className="max-h-56 w-full object-contain rounded border border-border" />}
          <Label htmlFor="inline-image">{es ? "Cambiar imagen" : "Change image"}</Label><Input id="inline-image" type="file" accept="image/png,image/jpeg,image/webp" disabled={imageBusy || busy} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void upload(file); }} />
        </div> : <div className="space-y-2"><Label htmlFor="inline-value">{target?.kind === "date" ? (es ? "Fecha del contador" : "Countdown date") : target?.kind === "link" ? (es ? "Enlace" : "Link") : (es ? "Texto" : "Text")}</Label>
          {target?.kind === "text" ? <Textarea id="inline-value" value={draft} maxLength={3000} onChange={(event) => setDraft(event.target.value)} /> : <Input id="inline-value" type={target?.kind === "date" ? "datetime-local" : "text"} value={draft} onChange={(event) => setDraft(event.target.value)} />}
        </div>}
        {error && <p className="text-destructive text-sm">{es ? "No hay conexión. Reintenta antes de guardar." : "No connection. Retry before saving."}</p>}
        <DialogFooter><Button variant="ghost" disabled={busy || imageBusy} onClick={() => setTarget(null)}>{es ? "Cancelar" : "Cancel"}</Button><Button disabled={busy || imageBusy || !loaded || !!error} onClick={save}>{busy || imageBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}{es ? "Guardar" : "Save"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </EditorContext.Provider>;
}