-- Add 'approved' to the videos status check constraint
alter table videos drop constraint if exists videos_status_check;
alter table videos add constraint videos_status_check
  check (status in ('idea','approved','topic','scripting','voiceover','footage','editing','thumbnail','scheduled','published','blocked'));
