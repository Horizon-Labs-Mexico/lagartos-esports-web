# Architecture
- Store editable public content in `site_content`; authorize writes with database roles and RLS, never user metadata.
- Read site content through `useSiteContent` with realtime cleanup and language-specific text fallbacks so existing pages remain usable on connection failures.