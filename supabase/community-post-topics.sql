-- Optional topic/title for Palixia Community posts.
-- Existing posts remain valid and can continue without a topic.

alter table public.community_posts
  add column if not exists topic text;

alter table public.community_posts
  drop constraint if exists community_posts_topic_length_check;

alter table public.community_posts
  add constraint community_posts_topic_length_check
  check (topic is null or char_length(btrim(topic)) between 1 and 100);

grant insert (topic) on public.community_posts to authenticated;
grant update (topic) on public.community_posts to authenticated;
