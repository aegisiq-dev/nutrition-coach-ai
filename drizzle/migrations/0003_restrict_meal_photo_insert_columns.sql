REVOKE INSERT ON public.meal_photos FROM authenticated;
GRANT INSERT (user_id, meal_id, storage_path) ON public.meal_photos TO authenticated;