-- goodnotes is now CrocNotes. Its front page can be tried without an account (the app asks for Google sign-in
-- only to sync), an exception to "every subsystem asks for an account" that /admin/system can reverse.
update hub.apps set slug = 'crocnotes', login = false, updated_at = now() where slug = 'goodnotes';
insert into hub.apps (slug, login) values ('crocnotes', false) on conflict (slug) do nothing;
