import { createContext, useContext, useEffect, useCallback, ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";

type ContentMap = Record<string, Record<string, string>>;

const SiteContentContext = createContext<ReturnType<typeof useContentState> | null>(null);
function useContentState() {
  const { language } = useLanguage();
  const queryClient = useQueryClient();
  const queryKey = ["site-content"];
  const query = useQuery({ queryKey, queryFn: async () => {
    const { data, error } = await supabase.from("site_content").select("key, value");
    if (error) throw error;
    return Object.fromEntries(data.map((row) => [row.key, row.value])) as ContentMap;
  } });
  const content = query.data || {};

  useEffect(() => {
    const channel = supabase
      .channel(`site_content_changes_${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "site_content" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["site-content"] });
      })
      .subscribe((status) => { if (status === "SUBSCRIBED") void queryClient.invalidateQueries({ queryKey: ["site-content"] }); });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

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
    if (!error) queryClient.setQueryData<ContentMap>(["site-content"], (prev) => ({ ...prev, [key]: value }));
    return { error: error as Error | null };
  }, [queryClient]);

  return { content, loaded: !query.isPending, get, setValue, error: query.error?.message ?? null };
}

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const value = useContentState();
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}
export const useSiteContent = () => {
  const context = useContext(SiteContentContext);
  if (!context) throw new Error("SiteContentProvider required");
  return context;
};
