-- ============================================================================
-- AnimeLexicon — Server-Side Achievement Triggers & Live Rarity RPC
-- Run this in Supabase SQL Editor (Project: nejqeuxuinqyysylxtti)
-- Also tightens execute permissions on public.handle_new_user()
-- ============================================================================

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Internal evaluator (runs only from triggers; not callable by clients)
CREATE OR REPLACE FUNCTION public.evaluate_user_achievements(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_wl       INTEGER := 0;
  v_completed      INTEGER := 0;
  v_movies         INTEGER := 0;
  v_old_school     INTEGER := 0;
  v_hidden_gems    INTEGER := 0;
  v_rating_count   INTEGER := 0;
  v_rating_spread  NUMERIC := 0;
  v_rating_mean    NUMERIC := 0;
  v_genres_1plus   INTEGER := 0;
  v_genres_3plus   INTEGER := 0;
  v_genres_10plus  INTEGER := 0;
  v_posts_count    INTEGER := 0;
  v_likes_received INTEGER := 0;
  v_award          RECORD;
  v_inserted       UUID;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'completed'),
    COUNT(*) FILTER (WHERE status = 'completed' AND UPPER(COALESCE(anime_type, '')) = 'MOVIE'),
    COUNT(*) FILTER (WHERE status = 'completed' AND aired_year IS NOT NULL AND aired_year < 2005),
    COUNT(*) FILTER (WHERE status = 'completed' AND members_count IS NOT NULL AND members_count < 50000 AND COALESCE(score, 0) >= 7.5)
  INTO v_total_wl, v_completed, v_movies, v_old_school, v_hidden_gems
  FROM public.watchlist
  WHERE user_id = p_user_id;

  WITH genre_counts AS (
    SELECT LOWER(TRIM(g)) AS genre_key, COUNT(*) AS cnt
    FROM public.watchlist w,
         LATERAL UNNEST(STRING_TO_ARRAY(COALESCE(w.genres, ''), ',')) AS g
    WHERE w.user_id = p_user_id
      AND w.status = 'completed'
      AND TRIM(g) <> ''
      AND LOWER(TRIM(g)) <> 'unknown'
    GROUP BY LOWER(TRIM(g))
  )
  SELECT
    COUNT(*) FILTER (WHERE cnt >= 1),
    COUNT(*) FILTER (WHERE cnt >= 3),
    COUNT(*) FILTER (WHERE cnt >= 10)
  INTO v_genres_1plus, v_genres_3plus, v_genres_10plus
  FROM genre_counts;

  SELECT
    COUNT(*),
    COALESCE(MAX(rating) - MIN(rating), 0),
    COALESCE(AVG(rating), 0)
  INTO v_rating_count, v_rating_spread, v_rating_mean
  FROM public.ratings
  WHERE user_id = p_user_id;

  SELECT COUNT(*), COALESCE(SUM(like_count), 0)
  INTO v_posts_count, v_likes_received
  FROM public.community_posts
  WHERE user_id = p_user_id;

  FOR v_award IN
    SELECT key, title, tier
    FROM public.achievements
    WHERE
      (key = 'first_step'        AND v_completed >= 5) OR
      (key = 'first_verdict'     AND v_rating_count >= 5) OR
      (key = 'taste_maker'       AND v_total_wl >= 15) OR
      (key = 'season_veteran'    AND v_completed >= 250) OR
      (key = 'tough_critic'      AND v_rating_count >= 250 AND v_rating_spread >= 4) OR
      (key = 'genre_nomad'       AND v_genres_1plus >= 12) OR
      (key = 'voice_of_guild'    AND v_posts_count >= 50) OR
      (key = 'old_school'        AND v_old_school >= 50) OR
      (key = 'otaku_centurion'   AND v_completed >= 1000) OR
      (key = 'grand_archivist'   AND v_rating_count >= 750) OR
      (key = 'polymath'          AND v_genres_3plus >= 15) OR
      (key = 'beloved_reviewer'  AND v_likes_received >= 250) OR
      (key = 'movie_buff'        AND v_movies >= 150) OR
      (key = 'master_lexicon'    AND v_completed >= 2500) OR
      (key = 'iron_critic'       AND v_rating_count >= 1500 AND v_rating_mean <= 7.5) OR
      (key = 'pioneer_hidden'    AND v_hidden_gems >= 100) OR
      (key = 'anime_deity'       AND v_completed >= 5000) OR
      (key = 'omniscient_hidden' AND v_genres_10plus >= 20 AND v_rating_count >= 2000)
  LOOP
    v_inserted := NULL;
    INSERT INTO public.user_achievements (user_id, badge_key)
    VALUES (p_user_id, v_award.key)
    ON CONFLICT (user_id, badge_key) DO NOTHING
    RETURNING id INTO v_inserted;

    IF v_inserted IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, actor_username, text)
      VALUES (
        p_user_id,
        'achievement',
        'AnimeLexicon',
        'Achievement Unlocked: ' || v_award.title || ' (' || UPPER(v_award.tier) || ')!'
      );
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_user_achievements(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_evaluate_achievements()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.evaluate_user_achievements(OLD.user_id);
    RETURN OLD;
  END IF;
  PERFORM public.evaluate_user_achievements(NEW.user_id);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.trg_evaluate_achievements() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS ach_on_watchlist ON public.watchlist;
CREATE TRIGGER ach_on_watchlist
  AFTER INSERT OR UPDATE OR DELETE ON public.watchlist
  FOR EACH ROW EXECUTE FUNCTION public.trg_evaluate_achievements();

DROP TRIGGER IF EXISTS ach_on_ratings ON public.ratings;
CREATE TRIGGER ach_on_ratings
  AFTER INSERT OR UPDATE OR DELETE ON public.ratings
  FOR EACH ROW EXECUTE FUNCTION public.trg_evaluate_achievements();

DROP TRIGGER IF EXISTS ach_on_posts ON public.community_posts;
CREATE TRIGGER ach_on_posts
  AFTER INSERT OR UPDATE OF like_count OR DELETE ON public.community_posts
  FOR EACH ROW EXECUTE FUNCTION public.trg_evaluate_achievements();

-- Live RPC: returns every badge with caller's progress + global rarity % across all profiles
CREATE OR REPLACE FUNCTION public.get_achievements_with_rarity()
RETURNS TABLE (
  key TEXT,
  title TEXT,
  description TEXT,
  icon TEXT,
  tier TEXT,
  category TEXT,
  target_value INTEGER,
  points INTEGER,
  is_hidden BOOLEAN,
  unlocked BOOLEAN,
  unlocked_at TIMESTAMPTZ,
  current_progress INTEGER,
  unlock_count BIGINT,
  total_users BIGINT,
  rarity_pct NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid            UUID := (SELECT auth.uid());
  v_total_users    BIGINT := 0;
  v_total_wl       INTEGER := 0;
  v_completed      INTEGER := 0;
  v_movies         INTEGER := 0;
  v_old_school     INTEGER := 0;
  v_hidden_gems    INTEGER := 0;
  v_rating_count   INTEGER := 0;
  v_genres_1plus   INTEGER := 0;
  v_genres_3plus   INTEGER := 0;
  v_genres_10plus  INTEGER := 0;
  v_posts_count    INTEGER := 0;
  v_likes_received INTEGER := 0;
BEGIN
  SELECT COUNT(*) INTO v_total_users FROM public.profiles;

  IF v_uid IS NOT NULL THEN
    SELECT
      COUNT(*),
      COUNT(*) FILTER (WHERE status = 'completed'),
      COUNT(*) FILTER (WHERE status = 'completed' AND UPPER(COALESCE(anime_type, '')) = 'MOVIE'),
      COUNT(*) FILTER (WHERE status = 'completed' AND aired_year IS NOT NULL AND aired_year < 2005),
      COUNT(*) FILTER (WHERE status = 'completed' AND members_count IS NOT NULL AND members_count < 50000 AND COALESCE(score, 0) >= 7.5)
    INTO v_total_wl, v_completed, v_movies, v_old_school, v_hidden_gems
    FROM public.watchlist
    WHERE user_id = v_uid;

    WITH genre_counts AS (
      SELECT LOWER(TRIM(g)) AS genre_key, COUNT(*) AS cnt
      FROM public.watchlist w,
           LATERAL UNNEST(STRING_TO_ARRAY(COALESCE(w.genres, ''), ',')) AS g
      WHERE w.user_id = v_uid
        AND w.status = 'completed'
        AND TRIM(g) <> ''
        AND LOWER(TRIM(g)) <> 'unknown'
      GROUP BY LOWER(TRIM(g))
    )
    SELECT
      COUNT(*) FILTER (WHERE cnt >= 1),
      COUNT(*) FILTER (WHERE cnt >= 3),
      COUNT(*) FILTER (WHERE cnt >= 10)
    INTO v_genres_1plus, v_genres_3plus, v_genres_10plus
    FROM genre_counts;

    SELECT COUNT(*) INTO v_rating_count FROM public.ratings WHERE user_id = v_uid;
    SELECT COUNT(*), COALESCE(SUM(like_count), 0) INTO v_posts_count, v_likes_received
    FROM public.community_posts WHERE user_id = v_uid;
  END IF;

  RETURN QUERY
  SELECT
    a.key,
    CASE WHEN a.is_hidden AND ua.id IS NULL THEN '???' ELSE a.title END,
    CASE WHEN a.is_hidden AND ua.id IS NULL THEN 'Hidden Achievement — discover the secret to unlock.' ELSE a.description END,
    CASE WHEN a.is_hidden AND ua.id IS NULL THEN '🔒' ELSE a.icon END,
    a.tier,
    a.category,
    a.target_value,
    a.points,
    a.is_hidden,
    (ua.id IS NOT NULL) AS unlocked,
    ua.unlocked_at,
    LEAST(
      a.target_value,
      CASE a.key
        WHEN 'first_step'        THEN v_completed
        WHEN 'first_verdict'     THEN v_rating_count
        WHEN 'taste_maker'       THEN v_total_wl
        WHEN 'season_veteran'    THEN v_completed
        WHEN 'tough_critic'      THEN v_rating_count
        WHEN 'genre_nomad'       THEN v_genres_1plus
        WHEN 'voice_of_guild'    THEN v_posts_count
        WHEN 'old_school'        THEN v_old_school
        WHEN 'otaku_centurion'   THEN v_completed
        WHEN 'grand_archivist'   THEN v_rating_count
        WHEN 'polymath'          THEN v_genres_3plus
        WHEN 'beloved_reviewer'  THEN v_likes_received
        WHEN 'movie_buff'        THEN v_movies
        WHEN 'master_lexicon'    THEN v_completed
        WHEN 'iron_critic'       THEN v_rating_count
        WHEN 'pioneer_hidden'    THEN v_hidden_gems
        WHEN 'anime_deity'       THEN v_completed
        WHEN 'omniscient_hidden' THEN v_rating_count
        ELSE 0
      END
    ) AS current_progress,
    COALESCE(cnt.unlock_count, 0) AS unlock_count,
    v_total_users AS total_users,
    CASE
      WHEN v_total_users = 0 THEN 0::NUMERIC
      ELSE ROUND((COALESCE(cnt.unlock_count, 0)::NUMERIC * 100.0) / v_total_users::NUMERIC, 1)
    END AS rarity_pct
  FROM public.achievements a
  LEFT JOIN public.user_achievements ua
    ON ua.badge_key = a.key AND ua.user_id = v_uid
  LEFT JOIN (
    SELECT badge_key, COUNT(*) AS unlock_count
    FROM public.user_achievements
    GROUP BY badge_key
  ) cnt ON cnt.badge_key = a.key
  ORDER BY a.sort_order ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_achievements_with_rarity() TO anon, authenticated;
