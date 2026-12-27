REVOKE ALL ON public.profiles, public.user_goals, public.dietary_preferences, public.user_consents, public.user_roles,
  public.food_items, public.meals, public.meal_items, public.meal_photos, public.diet_plans, public.diet_plan_meals,
  public.daily_progress, public.weight_history, public.ai_conversations, public.ai_messages, public.coaching_insights,
  public.daily_nutrition_totals FROM anon, public;

REVOKE ALL ON public.user_roles FROM authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

REVOKE ALL ON public.daily_nutrition_totals FROM authenticated;
GRANT SELECT ON public.daily_nutrition_totals TO authenticated;

REVOKE ALL ON public.meal_photos FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.meal_photos TO authenticated;
GRANT UPDATE (meal_id) ON public.meal_photos TO authenticated;

REVOKE ALL ON public.ai_messages FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.ai_messages TO authenticated;

REVOKE ALL ON public.coaching_insights FROM authenticated;
GRANT SELECT, DELETE ON public.coaching_insights TO authenticated;
GRANT UPDATE (is_read, dismissed_at) ON public.coaching_insights TO authenticated;

REVOKE ALL ON public.profiles, public.user_goals, public.dietary_preferences, public.user_consents FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles, public.user_goals, public.dietary_preferences, public.user_consents TO authenticated;

REVOKE ALL ON public.food_items, public.meals, public.meal_items, public.diet_plans, public.diet_plan_meals,
  public.daily_progress, public.weight_history, public.ai_conversations FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_items, public.meals, public.meal_items, public.diet_plans, public.diet_plan_meals,
  public.daily_progress, public.weight_history, public.ai_conversations TO authenticated;