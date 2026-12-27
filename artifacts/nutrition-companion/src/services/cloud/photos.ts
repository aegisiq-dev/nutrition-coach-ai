import type { Tables } from "../database.types";
import { db, unwrap } from "./shared";

export type MealPhotoRow = Tables<"meal_photos">;

export const MEAL_PHOTO_BUCKET = "meal-photos";
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};

export const mealPhotoRecords = {
  /**
   * Uploads a photo from the device into the person's own private folder
   * (`<user id>/…`, the only place storage lets them write) and records it.
   */
  async upload(userId: string, localUri: string, contentType: string, mealId?: string): Promise<MealPhotoRow> {
    const extension = EXTENSIONS[contentType];
    if (!extension) throw new Error("Use a JPEG, PNG, WebP or HEIC photo.");
    const body = await (await fetch(localUri)).arrayBuffer();
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
    const uploaded = await db().storage.from(MEAL_PHOTO_BUCKET).upload(path, body, { contentType, upsert: false });
    if (uploaded.error) throw new Error(`Uploading the photo failed. ${uploaded.error.message}`);
    const saved = await db()
      .from("meal_photos")
      .insert({ user_id: userId, storage_path: path, meal_id: mealId ?? null })
      .select("*")
      .single();
    if (saved.error) {
      await db().storage.from(MEAL_PHOTO_BUCKET).remove([path]);
      throw new Error(`Saving the photo failed. ${saved.error.message}`);
    }
    return saved.data;
  },

  async listForMeal(mealId: string): Promise<MealPhotoRow[]> {
    return unwrap(await db().from("meal_photos").select("*").eq("meal_id", mealId).order("created_at"), "Loading photos");
  },

  async attachToMeal(photoId: string, mealId: string): Promise<void> {
    unwrap(await db().from("meal_photos").update({ meal_id: mealId }).eq("id", photoId), "Attaching the photo");
  },

  /** A link to the private file that works for a limited time. */
  async signedUrl(storagePath: string, seconds = 3600): Promise<string> {
    const { data, error } = await db().storage.from(MEAL_PHOTO_BUCKET).createSignedUrl(storagePath, seconds);
    if (error) throw new Error(`Opening the photo failed. ${error.message}`);
    return data.signedUrl;
  },

  async remove(photo: Pick<MealPhotoRow, "id" | "storage_path">): Promise<void> {
    const removed = await db().storage.from(MEAL_PHOTO_BUCKET).remove([photo.storage_path]);
    if (removed.error) throw new Error(`Deleting the photo failed. ${removed.error.message}`);
    unwrap(await db().from("meal_photos").delete().eq("id", photo.id), "Deleting the photo");
  },
};
