-- Supervisors (مشرف) follow the students of one or more study stages, read-only.
-- Kept in its own migration: a new enum value cannot be used in the transaction
-- that adds it, and the next migration's policies and functions reference it.

alter type public.app_role add value if not exists 'supervisor';
