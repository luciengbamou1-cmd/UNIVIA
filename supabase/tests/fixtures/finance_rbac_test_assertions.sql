-- Behavioral assertions for finance RBAC (payment_methods, installments, student_credits, scholarships, overdue_alerts).
-- Run against PostgreSQL 17 after applying this migration and the finance RBAC test setup.

DO $$
DECLARE
  readable_count bigint;
  insert_allowed boolean;
BEGIN
  -- DEV user should see NO data in ANY finance table
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
  
  SELECT count(*) INTO readable_count FROM public.payment_methods;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'dev_must_not_see_payment_methods'; END IF;
  
  SELECT count(*) INTO readable_count FROM public.installments;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'dev_must_not_see_installments'; END IF;
  
  SELECT count(*) INTO readable_count FROM public.student_credits;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'dev_must_not_see_student_credits'; END IF;
  
  SELECT count(*) INTO readable_count FROM public.scholarships;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'dev_must_not_see_scholarships'; END IF;
  
  SELECT count(*) INTO readable_count FROM public.overdue_alerts;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'dev_must_not_see_overdue_alerts'; END IF;

  -- Director in School Alpha should see payment_methods (READ) but not be able to CREATE cross-school
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
  
  SELECT count(*) INTO readable_count FROM public.payment_methods
    WHERE school_id = '10000000-0000-0000-0000-000000000001';
  IF readable_count <> 2 THEN RAISE EXCEPTION 'director_must_see_own_school_payment_methods'; END IF;
  
  -- Director should NOT see School Beta's data
  SELECT count(*) INTO readable_count FROM public.payment_methods
    WHERE school_id = '10000000-0000-0000-0000-000000000002';
  IF readable_count <> 0 THEN RAISE EXCEPTION 'director_must_not_see_foreign_school_payment_methods'; END IF;

  -- Director should be able to INSERT in their school
  BEGIN
    INSERT INTO public.payment_methods (school_id, name, type, is_active, config)
    VALUES ('10000000-0000-0000-0000-000000000001', 'Virement bancaire', 'bank_transfer', true, '{}'::jsonb);
    INSERT allowed := true;
  EXCEPTION WHEN insufficient_privilege THEN
    INSERT allowed := false;
  END;
  IF NOT insert_allowed THEN RAISE EXCEPTION 'director_must_be_able_to_insert_own_school_payment_methods'; END IF;

  -- Accountant in School Alpha should see READ-ONLY data (via finance_read)
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
  
  SELECT count(*) INTO readable_count FROM public.payment_methods
    WHERE school_id = '10000000-0000-0000-0000-000000000001';
  IF readable_count <> 2 THEN RAISE EXCEPTION 'accountant_must_see_own_school_payment_methods'; END IF;

  -- Accountant should NOT be able to create payment_methods (only director/admin)
  BEGIN
    INSERT INTO public.payment_methods (school_id, name, type, is_active, config)
    VALUES ('10000000-0000-0000-0000-000000000001', 'New Method', 'card', true, '{}'::jsonb);
    RAISE EXCEPTION 'accountant_must_not_insert_payment_methods';
  EXCEPTION WHEN insufficient_privilege THEN
    -- This is expected
  END;

  -- Accountant should NOT see cross-school data
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',false);
  
  SELECT count(*) INTO readable_count FROM public.payment_methods
    WHERE school_id = '10000000-0000-0000-0000-000000000002';
  IF readable_count <> 0 THEN RAISE EXCEPTION 'accountant_must_not_see_foreign_school_payment_methods'; END IF;

  -- Accountant in School Beta should NOT see School Alpha's data
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',false);
  
  SELECT count(*) INTO readable_count FROM public.payment_methods
    WHERE school_id = '10000000-0000-0000-0000-000000000001';
  IF readable_count <> 0 THEN RAISE EXCEPTION 'accountant_cross_school_access_must_be_blocked'; END IF;

  -- Registrar should have NO access to finance tables
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000006',false);
  
  SELECT count(*) INTO readable_count FROM public.payment_methods;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'registrar_must_not_see_payment_methods'; END IF;
  
  SELECT count(*) INTO readable_count FROM public.installments;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'registrar_must_not_see_installments'; END IF;

  -- Teacher should have NO access to finance tables
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000007',false);
  
  SELECT count(*) INTO readable_count FROM public.payment_methods;
  IF readable_count <> 0 THEN RAISE EXCEPTION 'teacher_must_not_see_payment_methods'; END IF;

  -- Verify policies exist on all tables
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='payment_methods' AND 'authenticated'=ANY(roles) AND cmd='SELECT') <> 1 THEN
    RAISE EXCEPTION 'payment_methods_must_have_one_select_policy';
  END IF;

  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='installments' AND 'authenticated'=ANY(roles) AND cmd='SELECT') <> 1 THEN
    RAISE EXCEPTION 'installments_must_have_one_select_policy';
  END IF;

  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='student_credits' AND 'authenticated'=ANY(roles) AND cmd='SELECT') <> 1 THEN
    RAISE EXCEPTION 'student_credits_must_have_one_select_policy';
  END IF;

  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='scholarships' AND 'authenticated'=ANY(roles) AND cmd='SELECT') <> 1 THEN
    RAISE EXCEPTION 'scholarships_must_have_one_select_policy';
  END IF;

  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='overdue_alerts' AND 'authenticated'=ANY(roles) AND cmd='SELECT') <> 1 THEN
    RAISE EXCEPTION 'overdue_alerts_must_have_one_select_policy';
  END IF;

END $$;

RESET ROLE;