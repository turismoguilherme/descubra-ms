# Architecture rules

- Share the website Guatá conversation through one reactive store and tab-scoped session storage so the floating chat and full page remain synchronized without persistently storing travel details.
- Call Guatá Channel only through protected Supabase functions; the external system owns knowledge and WhatsApp delivery, so credentials and recipient phone numbers never reach chat callers.
- Render the floating chat, full page and standalone totem with GuataExperience to keep channel behavior and conversation controls consistent.
- Translate public interface labels through the public i18next namespace while preserving the existing editorial translation hooks.
- Derive reservation notification recipients from saved reservations and profiles, verify the sender on the server, and record deliveries by message ID to prevent arbitrary or duplicate sends.
- Notify avatar readers after a successful profile save and use unique, cleaned-up Realtime subscriptions so menu and ranking update without channel collisions.
- Keep checkpoint administration in one data hook with reusable field groups and shared form validation; public sign links show only editorial fields before the existing passport gate, without bypassing server check-in validation.
