-- Empire roles are member / admin (the CSMJU2030 student, staff, lecturer roles are gone);
-- the overview's role map says so. Unchanged otherwise.
create or replace function community.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not community.is_staff() then raise exception 'เฉพาะผู้ดูแลระบบ' using errcode = '42501'; end if;
  return jsonb_build_object(
    'subsystem', 'empire-community',
    'standardsVersion', '1.2.0',
    'memberCount', (select count(*) from community.profiles),
    'reelCount', (select count(*) from community.reels),
    'postCount', (select count(*) from community.posts),
    'messageCount', (select count(*) from community.messages where deleted_at is null),
    'channelCount', (select count(*) from community.channels),
    'openReportCount', (select count(*) from community.reports where status = 'OPEN'),
    'storageUsedBytes', (select coalesce(sum(a.size_bytes), 0) from community.assets a)::text,
    'activeVoiceSessionCount', (select count(*) from community.voice_sessions where ended_at is null),
    'defaultRoleMapping', jsonb_build_object('admin', 'ADMIN', 'member', 'EDITOR'));
end;
$$;
