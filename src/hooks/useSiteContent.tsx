import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";

type ContentMap = Record<string, Record<string, string>>;

export const useSiteContent = () => {
  const { language } = useLanguage();
  const [content, setContent] = useState<ContentMap>({});
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase.from("site_content").select("key, value");
      const map: ContentMap = {};
      (data || []).forEach((row) => (map[row.key] = row.value as Record<string, string>));
      setError(error?.message ?? null);
      setContent(map);
      setLoaded(true);
    };
    load();

    const channel = supabase
      .channel(`site_content_changes_${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "site_content" }, (payload: any) => {
        setContent((prev) => {
          if (payload.eventType === "DELETE") {
            const next = { ...prev };
            delete next[payload.old.key];
            return next;
          }
          return { ...prev, [payload.new.key]: payload.new.value };
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const get = useCallback(
    (key: string, field: string, fallback: string) => {
      const v = content[key]?.[`${field}_${language}`] ?? content[key]?.[field];
      return typeof v === "string" && v.length > 0 ? v : fallback;
    },
    [content, language]
  );

  const setValue = useCallback(async (key: string, value: Record<string, string>) => {
    const { error } = await supabase
      .from("site_content")
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (!error) setContent((prev) => ({ ...prev, [key]: value }));
    return { error: error as Error | null };
  }, []);

  return { content, loaded, get, setValue, error };
};
