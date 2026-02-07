-- Add server-side length validation for contact_submissions
ALTER TABLE public.contact_submissions
  ADD CONSTRAINT contact_first_name_length CHECK (length(first_name) <= 50),
  ADD CONSTRAINT contact_last_name_length CHECK (length(last_name) <= 50),
  ADD CONSTRAINT contact_email_length CHECK (length(email) <= 255),
  ADD CONSTRAINT contact_phone_length CHECK (length(phone_number) <= 20),
  ADD CONSTRAINT contact_subject_length CHECK (length(subject) <= 200),
  ADD CONSTRAINT contact_message_length CHECK (length(message) <= 2000);
