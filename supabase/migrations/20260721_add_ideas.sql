-- Add hook and angle columns for generated video ideas
alter table videos add column if not exists hook text;
alter table videos add column if not exists angle text;

-- Add 'idea' status to the check constraint
alter table videos drop constraint if exists videos_status_check;
alter table videos add constraint videos_status_check
  check (status in ('idea','topic','scripting','voiceover','footage','editing','thumbnail','scheduled','published','blocked'));
