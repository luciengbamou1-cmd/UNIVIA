-- Synthetic fixture for student photos private storage migration.
-- Used only by CI against an ephemeral PostgreSQL service.
CREATE SCHEMA IF NOT EXISTS storage;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE storage.buckets (
  id text PRIMARY KEY,
  name text NOT NULL,
  owner uuid,
  public boolean NOT NULL DEFAULT false,
  avif_autodetection boolean NOT NULL DEFAULT false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE storage.objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text NOT NULL REFERENCES storage.buckets(id),
  name text NOT NULL,
  owner uuid,
  owner_id uuid,
  version text,
  path_tokens text[],
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_accessed_at timestamptz
);

CREATE TABLE public.schools (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  is_demo boolean NOT NULL DEFAULT false
);

CREATE TABLE public.teachers (
  id uuid PRIMARY KEY,
  school_id uuid NOT NULL REFERENCES public.schools(id),
  nom text NOT NULL,
  prenom text,
  UNIQUE (school_id, id)
);

CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id),
  nom text NOT NULL,
  prenom text,
  code_qr text,
  photo_url text,
  is_demo boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, id)
);

CREATE TABLE public.app_user_roles (
  user_id uuid NOT NULL,
  role text NOT NULL
);

CREATE TABLE public.school_memberships (
  user_id uuid NOT NULL,
  school_id uuid NOT NULL,
  status text NOT NULL,
  role text NOT NULL,
  teacher_id uuid
);

CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION private.is_platform_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(current_setting('univia.platform_admin', true), 'off') = 'on' $$;

CREATE OR REPLACE FUNCTION private.current_school_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT nullif(current_setting('univia.current_school_id', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION private.current_school_role() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT nullif(current_setting('univia.current_school_role', true), '') $$;

CREATE OR REPLACE FUNCTION private.current_teacher_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT nullif(current_setting('univia.current_teacher_id', true), '')::uuid $$;

CREATE OR REPLACE FUNCTION private.audit_row_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF tg_op = 'DELETE' THEN RETURN old; END IF; RETURN new; END; $$;

GRANT USAGE ON SCHEMA public, private, auth, storage TO anon, authenticated, service_role;

INSERT INTO public.schools (id, slug) VALUES
  ('10000000-0000-0000-0000-000000000001','school-a'),
  ('10000000-0000-0000-0000-000000000002','school-b');

INSERT INTO public.teachers (id, school_id, nom, prenom) VALUES
  ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Diallo','Aminata');

-- Legacy public bucket and photo_url column
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('students','students',true,5242880,ARRAY['image/png','image/jpeg','image/webp']);

INSERT INTO storage.objects (bucket_id, name) VALUES
  ('students','10000000-0000-0000-0000-000000000001/verifycheck-student-boy.png'),
  ('students','10000000-0000-0000-0000-000000000002/verifycheck-student-girl.png');

INSERT INTO public.students (id, school_id, nom, photo_url) VALUES
  ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Legacy Student A','/storage/v1/object/public/students/10000000-0000-0000-0000-000000000001/verifycheck-student-boy.png'),
  ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','Legacy Student B','/storage/v1/object/public/students/10000000-0000-0000-0000-000000000002/verifycheck-student-girl.png');