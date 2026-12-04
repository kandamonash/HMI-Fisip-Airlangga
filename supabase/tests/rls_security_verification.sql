-- Skrip Verifikasi Keamanan & RLS PostgreSQL (Staging Test Suite)
-- Jalankan menggunakan psql atau Supabase SQL Editor pada database staging
-- yang sudah menerapkan migrasi 0001, 0002, 0003, dan 0004.
-- Seluruh pengujian dijalankan di dalam satu transaksi dan di-ROLLBACK otomatis di akhir.

BEGIN;

DO $$
DECLARE
  v_super_admin_id uuid := '11111111-1111-4111-8111-111111111111';
  v_editor_id uuid := '22222222-2222-4222-8222-222222222222';
  v_inactive_id uuid := '33333333-3333-4333-8333-333333333333';
  v_cat_id uuid;
  v_draft_article_id uuid := '44444444-4444-4444-8444-444444444444';
  v_draft_agenda_id uuid := '55555555-5555-4555-8555-555555555555';
  v_msg_id uuid := '66666666-6666-4666-8666-666666666666';
  v_count integer;
  v_row_count integer;
  v_active_super_count integer;
  v_blocked boolean;
  v_allowed boolean;
  v_editor_role text;
BEGIN
  -- =========================================================================
  -- 0. PERSIAPAN DATA UJI SEMENTARA (AKAN DI-ROLLBACK DI AKHIR TRANSAKSI)
  -- =========================================================================
  INSERT INTO auth.users (
    id,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    aud,
    role
  )
  VALUES
    (
      v_super_admin_id,
      'test-super@hmi-staging.invalid',
      'x',
      now(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      'authenticated',
      'authenticated'
    ),
    (
      v_editor_id,
      'test-editor@hmi-staging.invalid',
      'x',
      now(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      'authenticated',
      'authenticated'
    ),
    (
      v_inactive_id,
      'test-inactive@hmi-staging.invalid',
      'x',
      now(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      'authenticated',
      'authenticated'
    );

  INSERT INTO public.admin_profiles (id, full_name, email, role, is_active)
  VALUES
    (v_super_admin_id, 'Penguji Super Admin', 'test-super@hmi-staging.invalid', 'super_admin', true),
    (v_editor_id, 'Penguji Editor', 'test-editor@hmi-staging.invalid', 'editor', true),
    (v_inactive_id, 'Penguji Nonaktif', 'test-inactive@hmi-staging.invalid', 'super_admin', false);

  SELECT id INTO v_cat_id FROM public.article_categories LIMIT 1;

  INSERT INTO public.articles (
    id, category_id, author_id, author_label, title, slug, excerpt, content_html, status
  )
  VALUES (
    v_draft_article_id,
    v_cat_id,
    v_editor_id,
    'Redaksi',
    'Artikel Draf Uji',
    'artikel-draf-uji-rls',
    'Ringkasan draf uji',
    '<p>Isi draf uji</p>',
    'draft'
  );

  INSERT INTO public.agendas (
    id, title, slug, start_date, time_label, location_or_platform, organizer_unit, description, status
  )
  VALUES (
    v_draft_agenda_id,
    'Agenda Draf Uji',
    'agenda-draf-uji-rls',
    current_date + 7,
    '15.00 WIB',
    'FISIP Unair',
    'Bidang PA',
    'Deskripsi agenda draf uji',
    'draft'
  );

  INSERT INTO public.contact_messages (
    id, sender_name, sender_email, subject, message_body, status
  )
  VALUES (
    v_msg_id,
    'Pengirim Uji',
    'pengirim@contoh.id',
    'Subjek Uji RLS',
    'Isi pesan kontak rahasia yang hanya boleh dibaca admin aktif.',
    'unread'
  );

  -- =========================================================================
  -- 1. PENGUJIAN ROLE ANON (PENGUNJUNG PUBLIK)
  -- =========================================================================
  PERFORM set_config('request.jwt.claims', '{}', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  SET LOCAL ROLE anon;

  -- Anon tidak boleh membaca artikel draf
  SELECT count(*) INTO v_count FROM public.articles WHERE id = v_draft_article_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon berhasil membaca artikel berstatus draft!';
  END IF;

  -- Anon tidak boleh membaca agenda draf
  SELECT count(*) INTO v_count FROM public.agendas WHERE id = v_draft_agenda_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon berhasil membaca agenda berstatus draft!';
  END IF;

  -- Anon tidak boleh membaca pesan kontak
  SELECT count(*) INTO v_count FROM public.contact_messages WHERE id = v_msg_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon berhasil membaca contact_messages!';
  END IF;

  -- Anon tidak boleh membaca activity_logs atau admin_profiles
  SELECT count(*) INTO v_count FROM public.activity_logs;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon berhasil membaca activity_logs!';
  END IF;

  SELECT count(*) INTO v_count FROM public.admin_profiles;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: anon berhasil membaca admin_profiles!';
  END IF;

  -- Anon harus DITOLAK saat INSERT langsung ke contact_messages
  v_blocked := false;
  BEGIN
    INSERT INTO public.contact_messages (sender_name, sender_email, subject, message_body)
    VALUES ('Spam Bot', 'spam@bot.invalid', 'Bypass', 'Mencoba bypass langsung ke tabel');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: anon berhasil melakukan INSERT langsung ke contact_messages!';
  END IF;

  -- Anon tidak boleh memanggil fungsi rate limiter server-only
  v_blocked := false;
  BEGIN
    PERFORM public.check_and_consume_contact_rate_limit(
      'cccccccccccccccccccccccccccccccc',
      'dddddddddddddddddddddddddddddddd'
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: anon berhasil mengeksekusi check_and_consume_contact_rate_limit!';
  END IF;

  RESET ROLE;

  -- =========================================================================
  -- 2. PENGUJIAN ADMIN NONAKTIF (is_active = false)
  -- =========================================================================
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_inactive_id::text, 'role', 'authenticated')::text,
    true
  );
  PERFORM set_config('request.jwt.claim.sub', v_inactive_id::text, true);
  SET LOCAL ROLE authenticated;

  SELECT count(*) INTO v_count FROM public.contact_messages WHERE id = v_msg_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: admin nonaktif berhasil membaca contact_messages!';
  END IF;

  SELECT count(*) INTO v_count FROM public.agendas WHERE id = v_draft_agenda_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: admin nonaktif berhasil membaca agenda draft!';
  END IF;

  SELECT count(*) INTO v_count FROM public.activity_logs;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: admin nonaktif berhasil membaca activity_logs!';
  END IF;

  -- Admin nonaktif tidak boleh menulis artikel baru
  v_blocked := false;
  BEGIN
    INSERT INTO public.articles (
      category_id, author_id, author_label, title, slug, excerpt, content_html, status
    )
    VALUES (
      v_cat_id,
      v_inactive_id,
      'Nonaktif',
      'Artikel Ilegal',
      'artikel-ilegal-nonaktif',
      'Ringkasan artikel ilegal',
      '<p>Isi</p>',
      'draft'
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: admin nonaktif berhasil menyisipkan artikel!';
  END IF;

  RESET ROLE;

  -- =========================================================================
  -- 3. PENGUJIAN ROLE EDITOR AKTIF
  -- =========================================================================
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_editor_id::text, 'role', 'authenticated')::text,
    true
  );
  PERFORM set_config('request.jwt.claim.sub', v_editor_id::text, true);
  SET LOCAL ROLE authenticated;

  -- Editor aktif BOLEH membaca draf agenda & pesan kontak
  SELECT count(*) INTO v_count FROM public.agendas WHERE id = v_draft_agenda_id;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: editor aktif gagal membaca agenda draft!';
  END IF;

  SELECT count(*) INTO v_count FROM public.contact_messages WHERE id = v_msg_id;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: editor aktif gagal membaca contact_messages!';
  END IF;

  -- Editor TIDAK BOLEH memalsukan log aktivitas secara langsung
  v_blocked := false;
  BEGIN
    INSERT INTO public.activity_logs (actor_id, actor_name, action_type, module_name, summary)
    VALUES (v_super_admin_id, 'Palsu', 'FAKE', 'auth', 'Mencoba memalsukan log');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: editor berhasil menyisipkan activity_logs palsu!';
  END IF;

  -- Editor TIDAK BOLEH melakukan privilege escalation menjadi super_admin
  v_blocked := false;
  BEGIN
    UPDATE public.admin_profiles SET role = 'super_admin' WHERE id = v_editor_id;
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE '%tidak memiliki izin mengubah peran%' THEN
      v_blocked := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: editor berhasil melakukan privilege escalation menjadi super_admin!';
  END IF;

  -- Editor TIDAK BOLEH mengubah site_settings
  UPDATE public.site_settings SET organization_name = 'Diubah Editor' WHERE id = 1;
  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: editor berhasil mengubah site_settings!';
  END IF;

  RESET ROLE;

  SELECT role INTO v_editor_role FROM public.admin_profiles WHERE id = v_editor_id;
  IF v_editor_role <> 'editor' THEN
    RAISE EXCEPTION 'FAIL: role editor berubah menjadi % setelah pengujian negatif!', v_editor_role;
  END IF;

  -- =========================================================================
  -- 4. PENGUJIAN TRIGGER AUDIT & PROTEKSI DIRI SUPER ADMIN
  -- =========================================================================
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_super_admin_id::text, 'role', 'authenticated')::text,
    true
  );
  PERFORM set_config('request.jwt.claim.sub', v_super_admin_id::text, true);
  SET LOCAL ROLE authenticated;

  -- Uji pencatatan log otomatis saat super admin menerbitkan draf agenda
  UPDATE public.agendas SET status = 'scheduled' WHERE id = v_draft_agenda_id;

  SELECT count(*) INTO v_count
  FROM public.activity_logs
  WHERE actor_id = v_super_admin_id
    AND actor_name = 'Penguji Super Admin'
    AND module_name = 'agenda'
    AND target_id = v_draft_agenda_id::text;
  IF v_count < 1 THEN
    RAISE EXCEPTION 'FAIL: trigger audit agenda tidak mencatat aktivitas terverifikasi!';
  END IF;

  -- Super admin TIDAK BOLEH menonaktifkan dirinya sendiri
  v_blocked := false;
  BEGIN
    UPDATE public.admin_profiles SET is_active = false WHERE id = v_super_admin_id;
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE '%tidak dapat menonaktifkan atau mengubah peran akun yang sedang digunakan%' THEN
      v_blocked := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: super_admin berhasil menonaktifkan dirinya sendiri!';
  END IF;

  -- Super admin TIDAK BOLEH menurunkan perannya sendiri
  v_blocked := false;
  BEGIN
    UPDATE public.admin_profiles SET role = 'editor' WHERE id = v_super_admin_id;
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE '%tidak dapat menonaktifkan atau mengubah peran akun yang sedang digunakan%' THEN
      v_blocked := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: super_admin berhasil menurunkan perannya sendiri!';
  END IF;

  RESET ROLE;

  -- =========================================================================
  -- 5. PENGUJIAN SERVICE_ROLE: SUPER ADMIN TERAKHIR & RATE LIMITER ATOMIK
  -- =========================================================================
  PERFORM set_config('request.jwt.claims', '{}', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  SET LOCAL ROLE service_role;

  -- Pastikan konteks memang berjalan sebagai service_role tanpa klaim auth.uid()
  IF current_user <> 'service_role' OR auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL: konteks pengujian service_role tidak terpasang dengan benar (user=%, uid=%).',
      current_user, auth.uid();
  END IF;

  -- Nonaktifkan sementara seluruh super_admin lain di dalam transaksi rollback
  -- agar v_super_admin_id menjadi tepat satu-satunya Super Admin aktif tersisa.
  UPDATE public.admin_profiles
  SET is_active = false
  WHERE role = 'super_admin'
    AND is_active = true
    AND id <> v_super_admin_id;

  SELECT count(*) INTO v_active_super_count
  FROM public.admin_profiles
  WHERE role = 'super_admin' AND is_active = true;
  IF v_active_super_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: prasyarat pengujian 1 Super Admin aktif tidak terpenuhi (jumlah=%).',
      v_active_super_count;
  END IF;

  -- 5A. service_role TIDAK BOLEH menonaktifkan Super Admin aktif terakhir
  v_blocked := false;
  BEGIN
    UPDATE public.admin_profiles SET is_active = false WHERE id = v_super_admin_id;
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE '%minimal satu Super Admin aktif%' THEN
      v_blocked := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: service_role berhasil menonaktifkan Super Admin aktif terakhir!';
  END IF;

  -- 5B. service_role TIDAK BOLEH menurunkan peran Super Admin aktif terakhir
  v_blocked := false;
  BEGIN
    UPDATE public.admin_profiles SET role = 'editor' WHERE id = v_super_admin_id;
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE '%minimal satu Super Admin aktif%' THEN
      v_blocked := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: service_role berhasil menurunkan peran Super Admin aktif terakhir!';
  END IF;

  -- 5C. service_role TIDAK BOLEH menghapus Super Admin aktif terakhir
  v_blocked := false;
  BEGIN
    DELETE FROM public.admin_profiles WHERE id = v_super_admin_id;
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE '%minimal satu Super Admin aktif%' THEN
      v_blocked := true;
    ELSE
      RAISE;
    END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: service_role berhasil menghapus Super Admin aktif terakhir!';
  END IF;

  -- Verifikasi eksplisit bahwa minimal 1 Super Admin aktif tetap ada
  SELECT count(*) INTO v_active_super_count
  FROM public.admin_profiles
  WHERE role = 'super_admin' AND is_active = true;
  IF v_active_super_count < 1 THEN
    RAISE EXCEPTION 'FAIL: tidak ada Super Admin aktif tersisa setelah pengujian perlindungan!';
  END IF;

  -- 5D. Uji fungsi rate limit atomik sebagai service_role
  SELECT allowed INTO v_allowed
  FROM public.check_and_consume_contact_rate_limit(
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
  );
  IF v_allowed IS NOT TRUE THEN
    RAISE EXCEPTION 'FAIL: permintaan kontak pertama ditolak rate limiter!';
  END IF;

  SELECT allowed INTO v_allowed
  FROM public.check_and_consume_contact_rate_limit(
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
  );
  IF v_allowed IS NOT FALSE THEN
    RAISE EXCEPTION 'FAIL: permintaan kontak kedua dalam 1 detik tidak diblokir cooldown rate limiter!';
  END IF;

  -- Pulihkan role sesi transaksi ke role pemanggil awal
  RESET ROLE;

  RAISE NOTICE 'SELURUH PENGUJIAN RLS, TRIGGER AUDIT, SERVICE_ROLE GUARD, & RATE LIMITER BERHASIL (AKAN DI-ROLLBACK BERSIH).';
END $$;

ROLLBACK;
