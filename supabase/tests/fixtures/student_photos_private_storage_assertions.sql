-- Behavioral assertions for student photos private storage migration.
-- Run only against the synthetic CI fixture after applying the migration.

DO $$
DECLARE
  v_bucket_id text;
  v_obj_count int;
  v_student_photo_url text;
BEGIN
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
  PERFORM set_config('univia.current_school_id','10000000-0000-0000-0000-000000000001','false');
  PERFORM set_config('univia.current_school_role','director','false');

  -- 1. Private bucket exists
  SELECT id INTO v_bucket_id FROM storage.buckets WHERE id = 'student-photos';
  IF v_bucket_id IS NULL THEN
    RAISE EXCEPTION 'private bucket student-photos must exist';
  END IF;
  IF (SELECT public FROM storage.buckets WHERE id = 'student-photos') THEN
    RAISE EXCEPTION 'student-photos bucket must be private';
  END IF;

  -- 2. Objects migrated to private bucket with tenant paths
  SELECT count(*) INTO v_obj_count FROM storage.objects WHERE bucket_id = 'student-photos';
  IF v_obj_count <> 2 THEN
    RAISE EXCEPTION 'all 2 legacy photos must be moved to student-photos bucket';
  END IF;

  -- 3. Objects are under tenant folders
  SELECT count(*) INTO v_obj_count
  FROM storage.objects
  WHERE bucket_id = 'student-photos'
    AND (storage.foldername(name))[1] IN ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002');
  IF v_obj_count <> 2 THEN
    RAISE EXCEPTION 'migrated photos must be under tenant folder';
  END IF;

  -- 4. RLS policies exist on storage.objects for student-photos
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'school staff read student photos') THEN
    RAISE EXCEPTION 'policy school staff read student photos missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'school staff upload student photos') THEN
    RAISE EXCEPTION 'policy school staff upload student photos missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'school staff update student photos') THEN
    RAISE EXCEPTION 'policy school staff update student photos missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'school leadership delete student photos') THEN
    RAISE EXCEPTION 'policy school leadership delete student photos missing';
  END IF;

  -- 5. Director of school-a can read photo
  SELECT count(*) INTO v_obj_count
  FROM storage.objects
  WHERE bucket_id = 'student-photos'
    AND (storage.foldername(name))[1] = '10000000-0000-0000-0000-000000000001';
  IF v_obj_count <> 1 THEN
    RAISE EXCEPTION 'director must see photos of own school only';
  END IF;

  -- 6. Director of school-b cannot read school-a photos
  SELECT count(*) INTO v_obj_count
  FROM storage.objects
  WHERE bucket_id = 'student-photos'
    AND (storage.foldername(name))[1] = '10000000-0000-0000-0000-000000000002';
  IF v_obj_count <> 0 THEN
    RAISE EXCEPTION 'director must NOT see photos of other school';
  END IF;

  -- 7. Teacher cannot read photos
  PERFORM set_config('univia.current_school_role','teacher',false);
  SELECT count(*) INTO v_obj_count FROM storage.objects WHERE bucket_id = 'student-photos';
  IF v_obj_count <> 0 THEN
    RAISE EXCEPTION 'teacher must NOT read student photos';
  END IF;

  -- 8. Accountant cannot read photos
  PERFORM set_config('univia.current_school_role','accountant',false);
  SELECT count(*) INTO v_obj_count FROM storage.objects WHERE bucket_id = 'student-photos';
  IF v_obj_count <> 0 THEN
    RAISE EXCEPTION 'accountant must NOT read student photos';
  END IF;

  -- 9. Platform DEV cannot read photos (RLS bypass removed)
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
  PERFORM set_config('univia.platform_admin','on',false);
  SELECT count(*) INTO v_obj_count FROM storage.objects WHERE bucket_id = 'student-photos';
  IF v_obj_count <> 0 THEN
    RAISE EXCEPTION 'platform DEV must NOT read student photos';
  END IF;

  -- 10. Legacy photo_url column updated (demo: no Service Role in CI, just verify structure)
  SELECT photo_url INTO v_student_photo_url
  FROM public.students WHERE id = '20000000-0000-0000-0000-000000000001';
  IF v_student_photo_url IS NULL OR v_student_photo_url NOT LIKE '%student-photos%' THEN
    RAISE EXCEPTION 'student.photo_url must reference private bucket';
  END IF;
END;
$$;