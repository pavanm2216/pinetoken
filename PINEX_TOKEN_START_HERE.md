# Pinex Token HRMS — starter copy

This is a separate working copy derived from the manager-approved People Hub UI.

## What has been done
- Preserved the existing React/TanStack UI source and assets.
- Updated visible "People Hub Pro" product labels to "Pinex Token HRMS".
- Updated the HR navigation brand to "Pinex Token".
- Renamed the package to `pinex-token-hrms`.
- Removed local `.env` files and Supabase CLI `.temp` project-link metadata.
- Excluded `.git`, `node_modules`, build output, and nested ZIP backups to keep this handoff clean.
- Kept Supabase client integration code because Pinex Token will use its own new Supabase backend.

## Important safety rules
- This copy is NOT connected to a Supabase project.
- Do not copy People Hub credentials into this project.
- Create a NEW Supabase project for Pinex Token, then configure `.env.local` using `.env.example`.
- Existing SQL files are retained as reference material only. They are People Hub-era scripts and MUST NOT be run against the new Pinex Token database without review and adaptation.
- Do not copy People Hub production employee data.
- Before calling the project production-ready, audit and adapt every query, table, RPC, storage bucket, Edge Function, RLS policy, and role workflow to the Pinex Token schema.

## Local setup
1. Extract this ZIP into a new folder.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` only after the new Pinex Token Supabase project is created.
4. Add the new project's URL and anon/publishable key. Never put a service-role key in browser environment variables.
5. Run `npm run dev` and validate the UI before backend integration.
