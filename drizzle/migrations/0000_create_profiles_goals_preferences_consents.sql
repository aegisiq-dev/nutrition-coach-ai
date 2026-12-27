CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- profiles -------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  date_of_birth date,
  gender text CHECK (gender IN ('female','male','other')),
  country text,
  city text,
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','ur')),
  height_cm numeric(5,1) CHECK (height_cm BETWEEN 100 AND 250),
  weight_kg numeric(5,1) CHECK (weight_kg BETWEEN 25 AND 300),
  weight_unit text NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg','lb')),
  health_conditions text[] NOT NULL DEFAULT '{}',
  notifications jsonb NOT NULL DEFAULT '{"mealReminders":false,"waterReminders":false,"weeklySummary":false,"coachTips":false}'::jsonb,
  onboarding_step smallint NOT NULL DEFAULT 0 CHECK (onboarding_step BETWEEN 0 AND 6),
  onboarding_completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- user_goals -----------------------------------------------------------
CREATE TABLE public.user_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  goal text CHECK (goal IN ('lose','gain','muscle','maintain','healthy')),
  target_weight_kg numeric(5,1) CHECK (target_weight_kg BETWEEN 25 AND 300),
  daily_calorie_target integer CHECK (daily_calorie_target BETWEEN 1000 AND 5000),
  activity_level text CHECK (activity_level IN ('sedentary','light','moderate','active')),
  daily_routine text CHECK (daily_routine IN ('student','desk','physical','shift','home','other')),
  meal_times jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.user_goals TO authenticated;
GRANT ALL ON public.user_goals TO service_role;
ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own goals" ON public.user_goals FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users create own goals" ON public.user_goals FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own goals" ON public.user_goals FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE TRIGGER user_goals_set_updated_at BEFORE UPDATE ON public.user_goals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- dietary_preferences --------------------------------------------------
CREATE TABLE public.dietary_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  diet_type text CHECK (diet_type IN ('non_vegetarian','vegetarian')),
  prefers_south_asian boolean NOT NULL DEFAULT true,
  halal boolean NOT NULL DEFAULT false,
  high_protein boolean NOT NULL DEFAULT false,
  budget_friendly boolean NOT NULL DEFAULT false,
  allergies text[] NOT NULL DEFAULT '{}',
  restrictions text[] NOT NULL DEFAULT '{}',
  disliked_foods text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.dietary_preferences TO authenticated;
GRANT ALL ON public.dietary_preferences TO service_role;
ALTER TABLE public.dietary_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own dietary preferences" ON public.dietary_preferences FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users create own dietary preferences" ON public.dietary_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own dietary preferences" ON public.dietary_preferences FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE TRIGGER dietary_preferences_set_updated_at BEFORE UPDATE ON public.dietary_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- user_consents --------------------------------------------------------
CREATE TABLE public.user_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_type text NOT NULL CHECK (consent_type IN ('health_data')),
  granted boolean NOT NULL,
  policy_version text NOT NULL DEFAULT '1',
  granted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, consent_type)
);
GRANT SELECT, INSERT, UPDATE ON public.user_consents TO authenticated;
GRANT ALL ON public.user_consents TO service_role;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own consents" ON public.user_consents FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users create own consents" ON public.user_consents FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own consents" ON public.user_consents FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE TRIGGER user_consents_set_updated_at BEFORE UPDATE ON public.user_consents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Consent timestamps are set by the database, not the app.
CREATE OR REPLACE FUNCTION public.stamp_consent()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.granted THEN
    IF TG_OP = 'INSERT' OR NOT OLD.granted THEN NEW.granted_at = now(); END IF;
    NEW.revoked_at = NULL;
  ELSE
    IF TG_OP = 'INSERT' OR OLD.granted THEN NEW.revoked_at = now(); END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER user_consents_stamp BEFORE INSERT OR UPDATE ON public.user_consents FOR EACH ROW EXECUTE FUNCTION public.stamp_consent();

-- Health conditions may only be stored while health-data consent is granted.
CREATE OR REPLACE FUNCTION public.require_health_consent()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF cardinality(NEW.health_conditions) > 0 AND NOT EXISTS (
    SELECT 1 FROM public.user_consents c
    WHERE c.user_id = NEW.id AND c.consent_type = 'health_data' AND c.granted
  ) THEN
    RAISE EXCEPTION 'Health information needs your consent before it can be saved.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER profiles_require_health_consent BEFORE INSERT OR UPDATE OF health_conditions ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.require_health_consent();

-- Withdrawing consent erases the stored health conditions.
CREATE OR REPLACE FUNCTION public.clear_health_on_revoke()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.consent_type = 'health_data' AND NOT NEW.granted THEN
    UPDATE public.profiles SET health_conditions = '{}' WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER user_consents_clear_health AFTER INSERT OR UPDATE ON public.user_consents FOR EACH ROW EXECUTE FUNCTION public.clear_health_on_revoke();

-- One profile per account, created at sign-up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();