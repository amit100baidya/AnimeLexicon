-- ============================================================
-- AnimeLexicon Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ── Profiles (extends Supabase auth.users) ────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  avatar_color TEXT DEFAULT '#e91e63',
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on user signup (avoids UNIQUE conflicts on duplicate email prefixes)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  base_name TEXT;
  final_name TEXT;
BEGIN
  base_name := COALESCE(NULLIF(NEW.raw_user_meta_data->>'username', ''), SPLIT_PART(NEW.email, '@', 1));
  final_name := base_name;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = final_name) THEN
    final_name := base_name || '_' || SUBSTRING(REPLACE(NEW.id::TEXT, '-', ''), 1, 6);
  END IF;
  INSERT INTO public.profiles (id, username)
  VALUES (NEW.id, final_name)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ── Watchlist ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  anime_id INTEGER NOT NULL,
  anime_name TEXT NOT NULL,
  status TEXT CHECK (status IN ('watching', 'completed', 'planned')) DEFAULT 'planned',
  score NUMERIC(3,1),
  genres TEXT,
  image_url TEXT,
  is_favourite BOOLEAN DEFAULT FALSE,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, anime_id)
);

CREATE INDEX IF NOT EXISTS idx_watchlist_user ON watchlist(user_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_anime ON watchlist(anime_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_status ON watchlist(user_id, status);


-- ── Ratings ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  anime_id INTEGER NOT NULL,
  rating NUMERIC(3,1) CHECK (rating >= 1.0 AND rating <= 10.0) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, anime_id)
);

CREATE INDEX IF NOT EXISTS idx_ratings_user ON ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_ratings_anime ON ratings(anime_id);


-- ── Analytics Events (feedback signals for ML improvement) ───────────────────
CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,  -- 'search' | 'anime_view' | 'rec_click' | 'watchlist_add' | 'rating'
  payload JSONB DEFAULT '{}',
  session_id TEXT,           -- anonymous session tracking
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_user ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at);


-- ── Community Posts ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT CHECK (type IN ('post', 'review')) DEFAULT 'post',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  anime_id INTEGER,          -- set if type = 'review'
  anime_name TEXT,
  rating NUMERIC(3,1),       -- set if type = 'review'
  tags TEXT[] DEFAULT '{}',
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_user ON community_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_anime ON community_posts(anime_id);
CREATE INDEX IF NOT EXISTS idx_posts_type ON community_posts(type);


-- ── Comments ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);


-- ── Likes ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS likes (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);


-- ── Row Level Security ────────────────────────────────────────────────────────
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read all, only update own
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Watchlist: private per user
CREATE POLICY "watchlist_select" ON watchlist FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "watchlist_insert" ON watchlist FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "watchlist_update" ON watchlist FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "watchlist_delete" ON watchlist FOR DELETE USING (auth.uid() = user_id);

-- Ratings: private
CREATE POLICY "ratings_select" ON ratings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ratings_insert" ON ratings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ratings_update" ON ratings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ratings_delete" ON ratings FOR DELETE USING (auth.uid() = user_id);

-- Analytics: insert by anyone, read by owner
CREATE POLICY "analytics_insert" ON analytics_events FOR INSERT WITH CHECK (true);
CREATE POLICY "analytics_select" ON analytics_events FOR SELECT USING (auth.uid() = user_id);

-- Community: public read, auth write
CREATE POLICY "posts_select" ON community_posts FOR SELECT USING (true);
CREATE POLICY "posts_insert" ON community_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "posts_update" ON community_posts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "posts_delete" ON community_posts FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "comments_select" ON comments FOR SELECT USING (true);
CREATE POLICY "comments_insert" ON comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "comments_delete" ON comments FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "likes_select" ON likes FOR SELECT USING (true);
CREATE POLICY "likes_insert" ON likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "likes_delete" ON likes FOR DELETE USING (auth.uid() = user_id);


-- ============================================================
-- 🚀 AniWatch Phase 3 Foundation Schema Additions
-- ============================================================

-- ── Manga Readlist ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS manga_readlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  manga_id INTEGER NOT NULL,
  manga_title TEXT NOT NULL,
  status TEXT CHECK (status IN ('reading', 'completed', 'planned', 'dropped')) DEFAULT 'planned',
  chapters_read INTEGER DEFAULT 0,
  score NUMERIC(3,1),
  image_url TEXT,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, manga_id)
);

CREATE INDEX IF NOT EXISTS idx_manga_readlist_user ON manga_readlist(user_id);

-- ── User Episode & Chapter Progress (Intelligent Spoiler Engine) ───────────────
CREATE TABLE IF NOT EXISTS user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  media_id INTEGER NOT NULL,
  media_type TEXT CHECK (media_type IN ('anime', 'manga')) NOT NULL,
  last_watched_episode INTEGER DEFAULT 0,
  last_read_chapter INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, media_id, media_type)
);

CREATE INDEX IF NOT EXISTS idx_user_progress ON user_progress(user_id, media_id, media_type);

-- ── Anime <-> Manga Relationship Graph ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS media_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id INTEGER NOT NULL,
  source_type TEXT CHECK (source_type IN ('anime', 'manga')) NOT NULL,
  target_id INTEGER NOT NULL,
  target_type TEXT CHECK (target_type IN ('anime', 'manga')) NOT NULL,
  relation_type TEXT CHECK (relation_type IN ('adaptation', 'prequel', 'sequel', 'spin_off', 'side_story', 'character')) NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Dedicated Hub Threads ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hub_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_id TEXT NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  author_username TEXT NOT NULL,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  episode_num INTEGER,
  chapter_num INTEGER,
  is_spoiler BOOLEAN DEFAULT FALSE,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hub_threads_title ON hub_threads(title_id);

-- ── Hub Nested Comments ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hub_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID REFERENCES hub_threads(id) ON DELETE CASCADE NOT NULL,
  parent_id UUID REFERENCES hub_comments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  author_username TEXT NOT NULL,
  author_color TEXT DEFAULT '#e91e63',
  text TEXT NOT NULL,
  is_spoiler BOOLEAN DEFAULT FALSE,
  spoiler_episode INTEGER,
  spoiler_chapter INTEGER,
  like_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hub_comments_thread ON hub_comments(thread_id);

-- ── Polls & Poll Votes ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID REFERENCES hub_threads(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL, -- e.g. ["Option A", "Option B"]
  total_votes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS poll_votes (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  poll_id UUID REFERENCES polls(id) ON DELETE CASCADE,
  option_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, poll_id)
);

-- ── User Roles & Moderation ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_roles (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  role TEXT CHECK (role IN ('user', 'moderator', 'admin')) DEFAULT 'user',
  is_banned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS moderation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  content_type TEXT CHECK (content_type IN ('post', 'comment', 'hub_thread', 'hub_comment', 'user')) NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT CHECK (status IN ('pending', 'reviewed', 'dismissed', 'actioned')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Achievements & Contributions ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  badge_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, badge_key)
);

-- Enable RLS on new tables
ALTER TABLE manga_readlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

-- Public RLS policies
CREATE POLICY "manga_readlist_select" ON manga_readlist FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "manga_readlist_write" ON manga_readlist FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_progress_select" ON user_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "user_progress_write" ON user_progress FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "media_relationships_select" ON media_relationships FOR SELECT USING (true);
CREATE POLICY "hub_threads_select" ON hub_threads FOR SELECT USING (true);
CREATE POLICY "hub_threads_insert" ON hub_threads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hub_threads_update" ON hub_threads FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "hub_threads_delete" ON hub_threads FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "hub_comments_select" ON hub_comments FOR SELECT USING (true);
CREATE POLICY "hub_comments_insert" ON hub_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hub_comments_update" ON hub_comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "hub_comments_delete" ON hub_comments FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "polls_select" ON polls FOR SELECT USING (true);
CREATE POLICY "polls_insert" ON polls FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "poll_votes_all" ON poll_votes FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_roles_select_own" ON user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "moderation_reports_insert" ON moderation_reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "moderation_reports_select_own" ON moderation_reports FOR SELECT USING (auth.uid() = reporter_id);
CREATE POLICY "user_achievements_select" ON user_achievements FOR SELECT USING (true);

-- ── Notifications ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT CHECK (type IN ('like', 'comment', 'follow', 'list', 'system')) DEFAULT 'system',
  actor_username TEXT NOT NULL DEFAULT 'AnimeLexicon',
  text TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select_own" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE USING (auth.uid() = user_id);

