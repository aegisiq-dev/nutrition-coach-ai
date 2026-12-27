CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

-- Roles -----------------------------------------------------------------
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Food reference data: per serving, kcal / grams / milligrams ------------
CREATE TABLE public.food_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  name_ur text,
  category text,
  serving_description text NOT NULL,
  serving_size_g numeric(7,2) CHECK (serving_size_g > 0),
  calories_kcal numeric(7,2) NOT NULL CHECK (calories_kcal >= 0),
  protein_g numeric(6,2) NOT NULL CHECK (protein_g >= 0),
  carbs_g numeric(6,2) NOT NULL CHECK (carbs_g >= 0),
  fat_g numeric(6,2) NOT NULL CHECK (fat_g >= 0),
  fiber_g numeric(6,2) CHECK (fiber_g >= 0),
  sugar_g numeric(6,2) CHECK (sugar_g >= 0),
  sodium_mg numeric(8,2) CHECK (sodium_mg >= 0),
  is_vegetarian boolean NOT NULL DEFAULT false,
  image_key text,
  data_source text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX food_items_name_serving_key ON public.food_items (lower(name), lower(serving_description));
CREATE INDEX food_items_name_trgm_idx ON public.food_items USING gin (name extensions.gin_trgm_ops);
CREATE INDEX food_items_category_idx ON public.food_items (category);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_items TO authenticated;
GRANT ALL ON public.food_items TO service_role;
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read foods" ON public.food_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins add foods" ON public.food_items FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins change foods" ON public.food_items FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins remove foods" ON public.food_items FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- Meals -----------------------------------------------------------------
CREATE TABLE public.meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meal_type text NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner','snack')),
  eaten_at timestamptz NOT NULL DEFAULT now(),
  local_date date NOT NULL,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','photo','voice','assistant')),
  note text CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meals_user_date_idx ON public.meals (user_id, local_date);
CREATE INDEX meals_user_eaten_idx ON public.meals (user_id, eaten_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meals TO authenticated;
GRANT ALL ON public.meals TO service_role;
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own meals" ON public.meals FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own meals" ON public.meals FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users change own meals" ON public.meals FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own meals" ON public.meals FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- Nutrition is copied per serving at logging time, so a diary entry keeps
-- its numbers when the reference food changes or was never in the list.
CREATE TABLE public.meal_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id uuid NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE,
  food_item_id uuid REFERENCES public.food_items(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  serving_description text NOT NULL,
  quantity numeric(6,2) NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 50),
  calories_kcal numeric(7,2) NOT NULL CHECK (calories_kcal >= 0),
  protein_g numeric(6,2) NOT NULL CHECK (protein_g >= 0),
  carbs_g numeric(6,2) NOT NULL CHECK (carbs_g >= 0),
  fat_g numeric(6,2) NOT NULL CHECK (fat_g >= 0),
  position smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meal_items_meal_idx ON public.meal_items (meal_id, position);
CREATE INDEX meal_items_food_idx ON public.meal_items (food_item_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_items TO authenticated;
GRANT ALL ON public.meal_items TO service_role;
ALTER TABLE public.meal_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own meal items" ON public.meal_items FOR SELECT TO authenticated USING (meal_id IN (SELECT id FROM public.meals WHERE user_id = (select auth.uid())));
CREATE POLICY "Users add own meal items" ON public.meal_items FOR INSERT TO authenticated WITH CHECK (meal_id IN (SELECT id FROM public.meals WHERE user_id = (select auth.uid())));
CREATE POLICY "Users change own meal items" ON public.meal_items FOR UPDATE TO authenticated USING (meal_id IN (SELECT id FROM public.meals WHERE user_id = (select auth.uid()))) WITH CHECK (meal_id IN (SELECT id FROM public.meals WHERE user_id = (select auth.uid())));
CREATE POLICY "Users delete own meal items" ON public.meal_items FOR DELETE TO authenticated USING (meal_id IN (SELECT id FROM public.meals WHERE user_id = (select auth.uid())));

CREATE TABLE public.meal_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meal_id uuid REFERENCES public.meals(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  analysis_status text NOT NULL DEFAULT 'pending' CHECK (analysis_status IN ('pending','complete','failed')),
  analysis jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meal_photos_user_idx ON public.meal_photos (user_id, created_at DESC);
CREATE INDEX meal_photos_meal_idx ON public.meal_photos (meal_id);
GRANT SELECT, INSERT, DELETE ON public.meal_photos TO authenticated;
GRANT UPDATE (meal_id) ON public.meal_photos TO authenticated;
GRANT ALL ON public.meal_photos TO service_role;
ALTER TABLE public.meal_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own meal photos" ON public.meal_photos FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own meal photos" ON public.meal_photos FOR INSERT TO authenticated WITH CHECK (
  user_id = (select auth.uid())
  AND storage_path LIKE (select auth.uid())::text || '/%'
  AND (meal_id IS NULL OR meal_id IN (SELECT id FROM public.meals WHERE user_id = (select auth.uid())))
);
CREATE POLICY "Users attach own meal photos" ON public.meal_photos FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (
  user_id = (select auth.uid())
  AND (meal_id IS NULL OR meal_id IN (SELECT id FROM public.meals WHERE user_id = (select auth.uid())))
);
CREATE POLICY "Users delete own meal photos" ON public.meal_photos FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- Diet plans --------------------------------------------------------------
CREATE TABLE public.diet_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'My plan' CHECK (char_length(title) BETWEEN 1 AND 120),
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','assistant')),
  daily_calories_kcal integer NOT NULL CHECK (daily_calories_kcal BETWEEN 1000 AND 5000),
  protein_target_g numeric(6,2) CHECK (protein_target_g >= 0),
  carbs_target_g numeric(6,2) CHECK (carbs_target_g >= 0),
  fat_target_g numeric(6,2) CHECK (fat_target_g >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);
CREATE INDEX diet_plans_user_idx ON public.diet_plans (user_id, start_date DESC);
CREATE UNIQUE INDEX diet_plans_one_active_idx ON public.diet_plans (user_id) WHERE status = 'active';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diet_plans TO authenticated;
GRANT ALL ON public.diet_plans TO service_role;
ALTER TABLE public.diet_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own plans" ON public.diet_plans FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own plans" ON public.diet_plans FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users change own plans" ON public.diet_plans FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own plans" ON public.diet_plans FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.diet_plan_meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.diet_plans(id) ON DELETE CASCADE,
  plan_date date NOT NULL,
  meal_type text NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner','snack')),
  food_item_id uuid REFERENCES public.food_items(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  portion_description text NOT NULL,
  reason text CHECK (char_length(reason) <= 500),
  image_key text,
  calories_kcal numeric(7,2) NOT NULL CHECK (calories_kcal >= 0),
  protein_g numeric(6,2) NOT NULL CHECK (protein_g >= 0),
  carbs_g numeric(6,2) NOT NULL CHECK (carbs_g >= 0),
  fat_g numeric(6,2) NOT NULL CHECK (fat_g >= 0),
  position smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diet_plan_meals_plan_idx ON public.diet_plan_meals (plan_id, plan_date, position);
CREATE INDEX diet_plan_meals_food_idx ON public.diet_plan_meals (food_item_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diet_plan_meals TO authenticated;
GRANT ALL ON public.diet_plan_meals TO service_role;
ALTER TABLE public.diet_plan_meals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own plan meals" ON public.diet_plan_meals FOR SELECT TO authenticated USING (plan_id IN (SELECT id FROM public.diet_plans WHERE user_id = (select auth.uid())));
CREATE POLICY "Users add own plan meals" ON public.diet_plan_meals FOR INSERT TO authenticated WITH CHECK (plan_id IN (SELECT id FROM public.diet_plans WHERE user_id = (select auth.uid())));
CREATE POLICY "Users change own plan meals" ON public.diet_plan_meals FOR UPDATE TO authenticated USING (plan_id IN (SELECT id FROM public.diet_plans WHERE user_id = (select auth.uid()))) WITH CHECK (plan_id IN (SELECT id FROM public.diet_plans WHERE user_id = (select auth.uid())));
CREATE POLICY "Users delete own plan meals" ON public.diet_plan_meals FOR DELETE TO authenticated USING (plan_id IN (SELECT id FROM public.diet_plans WHERE user_id = (select auth.uid())));

-- Progress ----------------------------------------------------------------
-- Calories and macros eaten are derived from meals (see daily_nutrition_totals), not stored here.
CREATE TABLE public.daily_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  progress_date date NOT NULL,
  water_ml integer NOT NULL DEFAULT 0 CHECK (water_ml BETWEEN 0 AND 10000),
  steps integer CHECK (steps BETWEEN 0 AND 200000),
  sleep_hours numeric(3,1) CHECK (sleep_hours BETWEEN 0 AND 24),
  calorie_target_kcal integer CHECK (calorie_target_kcal BETWEEN 1000 AND 5000),
  note text CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, progress_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_progress TO authenticated;
GRANT ALL ON public.daily_progress TO service_role;
ALTER TABLE public.daily_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own daily progress" ON public.daily_progress FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own daily progress" ON public.daily_progress FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users change own daily progress" ON public.daily_progress FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own daily progress" ON public.daily_progress FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.weight_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  measured_on date NOT NULL,
  weight_kg numeric(5,1) NOT NULL CHECK (weight_kg BETWEEN 25 AND 300),
  note text CHECK (char_length(note) <= 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, measured_on)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weight_history TO authenticated;
GRANT ALL ON public.weight_history TO service_role;
ALTER TABLE public.weight_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own weights" ON public.weight_history FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own weights" ON public.weight_history FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users change own weights" ON public.weight_history FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own weights" ON public.weight_history FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- The profile's current weight follows the newest weigh-in.
CREATE OR REPLACE FUNCTION public.sync_profile_weight()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE public.profiles SET weight_kg = NEW.weight_kg
  WHERE id = NEW.user_id
    AND NOT EXISTS (SELECT 1 FROM public.weight_history w WHERE w.user_id = NEW.user_id AND w.measured_on > NEW.measured_on);
  RETURN NEW;
END;
$$;
CREATE TRIGGER weight_history_sync_profile AFTER INSERT OR UPDATE OF weight_kg, measured_on ON public.weight_history FOR EACH ROW EXECUTE FUNCTION public.sync_profile_weight();

-- Coach conversations ------------------------------------------------------
CREATE TABLE public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text CHECK (char_length(title) <= 160),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_conversations_user_idx ON public.ai_conversations (user_id, last_message_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
GRANT ALL ON public.ai_conversations TO service_role;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own conversations" ON public.ai_conversations FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users start own conversations" ON public.ai_conversations FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users change own conversations" ON public.ai_conversations FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own conversations" ON public.ai_conversations FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- People add only their own "user" messages; replies are written by the server.
CREATE TABLE public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 8000),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_conversation_idx ON public.ai_messages (conversation_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.ai_messages TO authenticated;
GRANT ALL ON public.ai_messages TO service_role;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own messages" ON public.ai_messages FOR SELECT TO authenticated USING (conversation_id IN (SELECT id FROM public.ai_conversations WHERE user_id = (select auth.uid())));
CREATE POLICY "Users send own messages" ON public.ai_messages FOR INSERT TO authenticated WITH CHECK (role = 'user' AND conversation_id IN (SELECT id FROM public.ai_conversations WHERE user_id = (select auth.uid())));
CREATE POLICY "Users delete own messages" ON public.ai_messages FOR DELETE TO authenticated USING (conversation_id IN (SELECT id FROM public.ai_conversations WHERE user_id = (select auth.uid())));

CREATE OR REPLACE FUNCTION public.touch_conversation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE public.ai_conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER ai_messages_touch_conversation AFTER INSERT ON public.ai_messages FOR EACH ROW EXECUTE FUNCTION public.touch_conversation();

-- Insights are written by the server; people read, mark and remove their own.
CREATE TABLE public.coaching_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  insight_date date NOT NULL,
  kind text NOT NULL DEFAULT 'general' CHECK (kind IN ('calories','protein','hydration','habit','weight','general')),
  tone text NOT NULL DEFAULT 'neutral' CHECK (tone IN ('positive','neutral','attention')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  source text NOT NULL DEFAULT 'assistant' CHECK (source IN ('assistant','rule')),
  is_read boolean NOT NULL DEFAULT false,
  dismissed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX coaching_insights_user_idx ON public.coaching_insights (user_id, insight_date DESC);
GRANT SELECT, DELETE ON public.coaching_insights TO authenticated;
GRANT UPDATE (is_read, dismissed_at) ON public.coaching_insights TO authenticated;
GRANT ALL ON public.coaching_insights TO service_role;
ALTER TABLE public.coaching_insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own insights" ON public.coaching_insights FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users mark own insights" ON public.coaching_insights FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own insights" ON public.coaching_insights FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- updated_at on every new table
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['user_roles','food_items','meals','meal_items','meal_photos','diet_plans','diet_plan_meals','daily_progress','weight_history','ai_conversations','ai_messages','coaching_insights'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t || '_set_updated_at', t);
  END LOOP;
END $$;

-- What was eaten per day, totalled from meals with the caller's own access.
CREATE VIEW public.daily_nutrition_totals WITH (security_invoker = true) AS
SELECT m.user_id,
       m.local_date,
       count(DISTINCT m.id)::integer AS meals_logged,
       coalesce(sum(i.quantity * i.calories_kcal), 0)::numeric(9,2) AS calories_kcal,
       coalesce(sum(i.quantity * i.protein_g), 0)::numeric(8,2) AS protein_g,
       coalesce(sum(i.quantity * i.carbs_g), 0)::numeric(8,2) AS carbs_g,
       coalesce(sum(i.quantity * i.fat_g), 0)::numeric(8,2) AS fat_g
FROM public.meals m
LEFT JOIN public.meal_items i ON i.meal_id = m.id
GROUP BY m.user_id, m.local_date;
GRANT SELECT ON public.daily_nutrition_totals TO authenticated;
GRANT SELECT ON public.daily_nutrition_totals TO service_role;

-- Private meal photo files: each person only inside the folder named after their account.
CREATE POLICY "Users read own meal photo files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'meal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users upload own meal photo files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'meal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users replace own meal photo files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'meal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text) WITH CHECK (bucket_id = 'meal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users delete own meal photo files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'meal-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);