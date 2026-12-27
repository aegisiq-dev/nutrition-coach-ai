-- Food reference data: nutrition is stored per 100 g; the default serving gives the grams.
ALTER TABLE public.food_items
  ADD COLUMN alt_names text[] NOT NULL DEFAULT '{}',
  ADD COLUMN name_roman_urdu text,
  ADD COLUMN verification_status text NOT NULL DEFAULT 'estimated'
    CONSTRAINT food_items_verification_status_check CHECK (verification_status IN ('estimated', 'verified')),
  ADD COLUMN search_text text NOT NULL DEFAULT '';

ALTER TABLE public.food_items ALTER COLUMN serving_size_g SET NOT NULL;
ALTER TABLE public.food_items ADD CONSTRAINT food_items_category_check CHECK (
  category IS NOT NULL AND category IN ('rice', 'bread', 'daal', 'vegetables', 'meat', 'breakfast', 'snacks', 'desserts', 'dairy_drinks', 'fruits', 'international')
);

COMMENT ON TABLE public.food_items IS 'Shared food catalog. Nutrition columns are per 100 g; serving_description and serving_size_g are the default serving.';
COMMENT ON COLUMN public.food_items.calories_kcal IS 'kcal per 100 g';
COMMENT ON COLUMN public.food_items.protein_g IS 'g per 100 g';
COMMENT ON COLUMN public.food_items.carbs_g IS 'g per 100 g';
COMMENT ON COLUMN public.food_items.fat_g IS 'g per 100 g';
COMMENT ON COLUMN public.food_items.fiber_g IS 'g per 100 g, null when unknown';
COMMENT ON COLUMN public.food_items.sugar_g IS 'g per 100 g, null when unknown';
COMMENT ON COLUMN public.food_items.sodium_mg IS 'mg per 100 g, null when unknown';
COMMENT ON COLUMN public.food_items.serving_size_g IS 'Weight of the default serving in grams';
COMMENT ON COLUMN public.food_items.verification_status IS 'estimated = typical-recipe estimate; verified = taken from a cited food composition source';

CREATE FUNCTION public.set_food_search_text() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.search_text := lower(concat_ws(' ', NEW.name, NEW.name_roman_urdu, NEW.name_ur, array_to_string(NEW.alt_names, ' ')));
  RETURN NEW;
END;
$$;
CREATE TRIGGER food_items_search_text BEFORE INSERT OR UPDATE ON public.food_items
  FOR EACH ROW EXECUTE FUNCTION public.set_food_search_text();
CREATE INDEX food_items_search_trgm_idx ON public.food_items USING gin (search_text gin_trgm_ops);

-- Extra serving sizes for a food (the default serving stays on food_items).
CREATE TABLE public.food_servings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id uuid NOT NULL REFERENCES public.food_items(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 60),
  grams numeric(7,2) NOT NULL CHECK (grams > 0 AND grams <= 2000),
  position smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX food_servings_food_label_key ON public.food_servings (food_item_id, lower(label));
REVOKE ALL ON public.food_servings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_servings TO authenticated;
GRANT ALL ON public.food_servings TO service_role;
ALTER TABLE public.food_servings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in people read servings" ON public.food_servings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins add servings" ON public.food_servings FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins change servings" ON public.food_servings FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins remove servings" ON public.food_servings FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE TRIGGER food_servings_updated_at BEFORE UPDATE ON public.food_servings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Each person's favourite foods.
CREATE TABLE public.favorite_foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  food_item_id uuid NOT NULL REFERENCES public.food_items(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, food_item_id)
);
CREATE INDEX favorite_foods_food_idx ON public.favorite_foods (food_item_id);
REVOKE ALL ON public.favorite_foods FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.favorite_foods TO authenticated;
GRANT ALL ON public.favorite_foods TO service_role;
ALTER TABLE public.favorite_foods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "People read their favourites" ON public.favorite_foods FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "People add their favourites" ON public.favorite_foods FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "People remove their favourites" ON public.favorite_foods FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE TRIGGER favorite_foods_updated_at BEFORE UPDATE ON public.favorite_foods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Meal entries: a snapshot of the food's per-100 g values, the grams of one serving, and how many servings.
ALTER TABLE public.meal_items
  ADD COLUMN serving_g numeric(7,2) NOT NULL DEFAULT 100
    CONSTRAINT meal_items_serving_g_check CHECK (serving_g > 0 AND serving_g <= 2000),
  ADD COLUMN fiber_g numeric(6,2) CONSTRAINT meal_items_fiber_g_check CHECK (fiber_g >= 0);
COMMENT ON TABLE public.meal_items IS 'Foods in a meal. Eaten grams = quantity x serving_g; nutrition eaten = eaten grams / 100 x the per-100 g columns.';
COMMENT ON COLUMN public.meal_items.calories_kcal IS 'kcal per 100 g, copied from the food when logged';
COMMENT ON COLUMN public.meal_items.protein_g IS 'g per 100 g';
COMMENT ON COLUMN public.meal_items.carbs_g IS 'g per 100 g';
COMMENT ON COLUMN public.meal_items.fat_g IS 'g per 100 g';
COMMENT ON COLUMN public.meal_items.fiber_g IS 'g per 100 g, null when unknown';
COMMENT ON COLUMN public.meal_items.serving_g IS 'Weight in grams of one of the chosen serving';
COMMENT ON COLUMN public.meal_items.quantity IS 'Number of servings eaten';

CREATE OR REPLACE VIEW public.daily_nutrition_totals WITH (security_invoker = true) AS
SELECT m.user_id,
       m.local_date,
       count(DISTINCT m.id)::integer AS meals_logged,
       COALESCE(sum(i.quantity * i.serving_g / 100 * i.calories_kcal), 0)::numeric(9,2) AS calories_kcal,
       COALESCE(sum(i.quantity * i.serving_g / 100 * i.protein_g), 0)::numeric(8,2) AS protein_g,
       COALESCE(sum(i.quantity * i.serving_g / 100 * i.carbs_g), 0)::numeric(8,2) AS carbs_g,
       COALESCE(sum(i.quantity * i.serving_g / 100 * i.fat_g), 0)::numeric(8,2) AS fat_g,
       COALESCE(sum(i.quantity * i.serving_g / 100 * i.fiber_g), 0)::numeric(8,2) AS fiber_g
FROM public.meals m
LEFT JOIN public.meal_items i ON i.meal_id = m.id
GROUP BY m.user_id, m.local_date;