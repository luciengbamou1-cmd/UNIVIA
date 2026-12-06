-- Synthetic concurrent conversion fixture for PostgreSQL 17 CI only.
-- Two different accepted applications belong to the same candidate and school.
-- Exactly one conversion may create the permanent student; the other must fail
-- with the explicit duplicate-candidate conflict. No Production data is used.

insert into public.applications (
  id, candidate_id, admission_program_id, school_id, reference, status, form_data,
  decided_by, decided_at, decision_reason
) values
  ('dddddddd-0000-4000-8000-000000000013',
   'aaaaaaaa-0000-4000-8000-000000000007',
   'aaaaaaaa-0000-4000-8000-000000000008',
   '11111111-1111-4111-8111-111111111111',
   'SYNTH-CONCURRENT-A-0013', 'accepted', '{"nom":"Camara"}'::jsonb,
   'aaaaaaaa-0000-4000-8000-000000000003', now(), 'Décision synthétique A.'),
  ('dddddddd-0000-4000-8000-000000000014',
   'aaaaaaaa-0000-4000-8000-000000000007',
   'aaaaaaaa-0000-4000-8000-000000000008',
   '11111111-1111-4111-8111-111111111111',
   'SYNTH-CONCURRENT-B-0014', 'accepted', '{"nom":"Camara"}'::jsonb,
   'aaaaaaaa-0000-4000-8000-000000000003', now(), 'Décision synthétique B.')
on conflict (id) do nothing;

insert into public.application_documents (
  id, application_id, document_type, file_name, file_size, mime_type, storage_path,
  verification_status, verified
) values
  ('eeeeeeee-0000-4000-8000-000000000013',
   'dddddddd-0000-4000-8000-000000000013',
   'birth_certificate', 'acte-concurrent-a.pdf', 2048, 'application/pdf',
   'aaaaaaaa-0000-4000-8000-000000000007/dddddddd-0000-4000-8000-000000000013/acte.pdf',
   'verified', true),
  ('eeeeeeee-0000-4000-8000-000000000014',
   'dddddddd-0000-4000-8000-000000000014',
   'birth_certificate', 'acte-concurrent-b.pdf', 2048, 'application/pdf',
   'aaaaaaaa-0000-4000-8000-000000000007/dddddddd-0000-4000-8000-000000000014/acte.pdf',
   'verified', true)
on conflict (id) do nothing;
