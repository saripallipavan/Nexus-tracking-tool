-- Enable storage extension if not already enabled (usually enabled by default)
-- create extension if not exists "storage" schema "extensions";

-- 1. Create 'hr_documents' bucket (Private by default, or public if using public URLs casually, but better private for sensitive docs)
-- The UI uses getPublicUrl which technically returns a URL that might be public if the bucket is public.
-- However, strict security usually prefers signed URLs for sensitive docs (Adhar/PAN).
-- For now, matching the previous SQL snippet which set it to PUBLIC=true.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'hr_documents', 
    'hr_documents', 
    true, 
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET 
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Create 'avatars' bucket (Public for profile pictures)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars', 
    'avatars', 
    true, 
    2097152, -- 2MB limit
    ARRAY['image/jpeg', 'image/png', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- 3. Create 'task_attachments' bucket (Public for easy sharing or Private)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
    'task_attachments', 
    'task_attachments', 
    true,
    10485760 -- 10MB limit
)
ON CONFLICT (id) DO NOTHING;

-- 4. Create 'paper_uploads' bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'paper_uploads', 
    'paper_uploads', 
    true,
    20971520, -- 20MB limit
    ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
ON CONFLICT (id) DO NOTHING;


-- POLICIES

-- Policy helper function to check if user is admin/hr/manager
CREATE OR REPLACE FUNCTION public.is_admin_or_hr_or_manager()
RETURNS boolean AS $$
BEGIN
  RETURN (
    SELECT count(*)
    FROM public.employees
    WHERE id = auth.uid()
      AND role IN ('Admin', 'HR', 'Manager')
  ) > 0;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 1. hr_documents POLICIES
-- Allow public read if bucket is public (implied by public=true), but let's be specific for insert/update
CREATE POLICY "HR/Admins can upload hr_documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'hr_documents' 
    AND public.is_admin_or_hr_or_manager()
);

CREATE POLICY "HR/Admins can update/delete hr_documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'hr_documents' 
    AND public.is_admin_or_hr_or_manager()
);

CREATE POLICY "HR/Admins can delete hr_documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'hr_documents' 
    AND public.is_admin_or_hr_or_manager()
);

CREATE POLICY "HR/Admins can select hr_documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
    bucket_id = 'hr_documents'
    AND public.is_admin_or_hr_or_manager()
);

-- 2. avatars POLICIES
-- Anyone can view avatars
CREATE POLICY "Avatar images are publicly accessible"
ON storage.objects FOR SELECT
TO public
USING ( bucket_id = 'avatars' );

-- Authenticated users can upload their own avatar (path convention: avatars/{user_id}/...)
CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'avatars' 
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. task_attachments POLICIES
-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload task attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'task_attachments' );

-- Allow authenticated users to view
CREATE POLICY "Authenticated users can view task attachments"
ON storage.objects FOR SELECT
TO authenticated
USING ( bucket_id = 'task_attachments' );


-- 4. paper_uploads POLICIES
CREATE POLICY "Authenticated users can upload papers"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK ( bucket_id = 'paper_uploads' );

CREATE POLICY "Authenticated users can view papers"
ON storage.objects FOR SELECT
TO authenticated
USING ( bucket_id = 'paper_uploads' );
