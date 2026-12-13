USE personal_portfolio;

ALTER TABLE contact_messages
  ADD COLUMN subject VARCHAR(150) NOT NULL DEFAULT 'General inquiry' AFTER email,
  ADD COLUMN submission_id CHAR(36) NULL DEFAULT NULL AFTER message,
  ADD UNIQUE KEY contact_messages_submission_id (submission_id);
