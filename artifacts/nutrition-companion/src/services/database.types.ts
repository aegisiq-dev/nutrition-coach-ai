// Copy of /src/integrations/supabase/types.ts (generated from the database). Do not edit:
// run `bash scripts/sync-db-types.sh` from the repository root after each migration.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role: string
          updated_at?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_insights: {
        Row: {
          body: string
          created_at: string
          dismissed_at: string | null
          id: string
          insight_date: string
          is_read: boolean
          kind: string
          source: string
          title: string
          tone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          dismissed_at?: string | null
          id?: string
          insight_date: string
          is_read?: boolean
          kind?: string
          source?: string
          title: string
          tone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          dismissed_at?: string | null
          id?: string
          insight_date?: string
          is_read?: boolean
          kind?: string
          source?: string
          title?: string
          tone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaching_insights_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_progress: {
        Row: {
          calorie_target_kcal: number | null
          created_at: string
          id: string
          note: string | null
          progress_date: string
          sleep_hours: number | null
          steps: number | null
          updated_at: string
          user_id: string
          water_ml: number
        }
        ComputedFields: never
        Insert: {
          calorie_target_kcal?: number | null
          created_at?: string
          id?: string
          note?: string | null
          progress_date: string
          sleep_hours?: number | null
          steps?: number | null
          updated_at?: string
          user_id: string
          water_ml?: number
        }
        Update: {
          calorie_target_kcal?: number | null
          created_at?: string
          id?: string
          note?: string | null
          progress_date?: string
          sleep_hours?: number | null
          steps?: number | null
          updated_at?: string
          user_id?: string
          water_ml?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_plan_meals: {
        Row: {
          calories_kcal: number
          carbs_g: number
          created_at: string
          fat_g: number
          food_item_id: string | null
          id: string
          image_key: string | null
          meal_type: string
          plan_date: string
          plan_id: string
          portion_description: string
          position: number
          protein_g: number
          reason: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calories_kcal: number
          carbs_g: number
          created_at?: string
          fat_g: number
          food_item_id?: string | null
          id?: string
          image_key?: string | null
          meal_type: string
          plan_date: string
          plan_id: string
          portion_description: string
          position?: number
          protein_g: number
          reason?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          calories_kcal?: number
          carbs_g?: number
          created_at?: string
          fat_g?: number
          food_item_id?: string | null
          id?: string
          image_key?: string | null
          meal_type?: string
          plan_date?: string
          plan_id?: string
          portion_description?: string
          position?: number
          protein_g?: number
          reason?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diet_plan_meals_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_plan_meals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "diet_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_plans: {
        Row: {
          carbs_target_g: number | null
          created_at: string
          daily_calories_kcal: number
          end_date: string
          fat_target_g: number | null
          id: string
          protein_target_g: number | null
          source: string
          start_date: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carbs_target_g?: number | null
          created_at?: string
          daily_calories_kcal: number
          end_date: string
          fat_target_g?: number | null
          id?: string
          protein_target_g?: number | null
          source?: string
          start_date: string
          status?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          carbs_target_g?: number | null
          created_at?: string
          daily_calories_kcal?: number
          end_date?: string
          fat_target_g?: number | null
          id?: string
          protein_target_g?: number | null
          source?: string
          start_date?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diet_plans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dietary_preferences: {
        Row: {
          allergies: string[]
          budget_friendly: boolean
          created_at: string
          diet_type: string | null
          disliked_foods: string[]
          halal: boolean
          high_protein: boolean
          id: string
          prefers_south_asian: boolean
          restrictions: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allergies?: string[]
          budget_friendly?: boolean
          created_at?: string
          diet_type?: string | null
          disliked_foods?: string[]
          halal?: boolean
          high_protein?: boolean
          id?: string
          prefers_south_asian?: boolean
          restrictions?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          allergies?: string[]
          budget_friendly?: boolean
          created_at?: string
          diet_type?: string | null
          disliked_foods?: string[]
          halal?: boolean
          high_protein?: boolean
          id?: string
          prefers_south_asian?: boolean
          restrictions?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dietary_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorite_foods: {
        Row: {
          created_at: string
          food_item_id: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          food_item_id: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          food_item_id?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_foods_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_foods_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_items: {
        Row: {
          alt_names: string[]
          calories_kcal: number
          carbs_g: number
          category: string | null
          created_at: string
          data_source: string
          fat_g: number
          fiber_g: number | null
          id: string
          image_key: string | null
          is_active: boolean
          is_vegetarian: boolean
          name: string
          name_roman_urdu: string | null
          name_ur: string | null
          protein_g: number
          search_text: string
          serving_description: string
          serving_size_g: number
          sodium_mg: number | null
          sugar_g: number | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          alt_names?: string[]
          calories_kcal: number
          carbs_g: number
          category?: string | null
          created_at?: string
          data_source: string
          fat_g: number
          fiber_g?: number | null
          id?: string
          image_key?: string | null
          is_active?: boolean
          is_vegetarian?: boolean
          name: string
          name_roman_urdu?: string | null
          name_ur?: string | null
          protein_g: number
          search_text?: string
          serving_description: string
          serving_size_g: number
          sodium_mg?: number | null
          sugar_g?: number | null
          updated_at?: string
          verification_status?: string
        }
        Update: {
          alt_names?: string[]
          calories_kcal?: number
          carbs_g?: number
          category?: string | null
          created_at?: string
          data_source?: string
          fat_g?: number
          fiber_g?: number | null
          id?: string
          image_key?: string | null
          is_active?: boolean
          is_vegetarian?: boolean
          name?: string
          name_roman_urdu?: string | null
          name_ur?: string | null
          protein_g?: number
          search_text?: string
          serving_description?: string
          serving_size_g?: number
          sodium_mg?: number | null
          sugar_g?: number | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: []
      }
      food_servings: {
        Row: {
          created_at: string
          food_item_id: string
          grams: number
          id: string
          label: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          food_item_id: string
          grams: number
          id?: string
          label: string
          position?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          food_item_id?: string
          grams?: number
          id?: string
          label?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_servings_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_items: {
        Row: {
          calories_kcal: number
          carbs_g: number
          created_at: string
          fat_g: number
          fiber_g: number | null
          food_item_id: string | null
          id: string
          meal_id: string
          name: string
          position: number
          protein_g: number
          quantity: number
          serving_description: string
          serving_g: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calories_kcal: number
          carbs_g: number
          created_at?: string
          fat_g: number
          fiber_g?: number | null
          food_item_id?: string | null
          id?: string
          meal_id: string
          name: string
          position?: number
          protein_g: number
          quantity?: number
          serving_description: string
          serving_g?: number
          updated_at?: string
        }
        Update: {
          calories_kcal?: number
          carbs_g?: number
          created_at?: string
          fat_g?: number
          fiber_g?: number | null
          food_item_id?: string | null
          id?: string
          meal_id?: string
          name?: string
          position?: number
          protein_g?: number
          quantity?: number
          serving_description?: string
          serving_g?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_items_food_item_id_fkey"
            columns: ["food_item_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_items_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_photos: {
        Row: {
          analysis: Json | null
          analysis_status: string
          created_at: string
          id: string
          meal_id: string | null
          storage_path: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          analysis_status?: string
          created_at?: string
          id?: string
          meal_id?: string | null
          storage_path: string
          updated_at?: string
          user_id: string
        }
        Update: {
          analysis?: Json | null
          analysis_status?: string
          created_at?: string
          id?: string
          meal_id?: string | null
          storage_path?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_photos_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_photos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          created_at: string
          eaten_at: string
          id: string
          local_date: string
          meal_type: string
          note: string | null
          source: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eaten_at?: string
          id?: string
          local_date: string
          meal_type: string
          note?: string | null
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          eaten_at?: string
          id?: string
          local_date?: string
          meal_type?: string
          note?: string | null
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string | null
          gender: string | null
          health_conditions: string[]
          height_cm: number | null
          id: string
          notifications: NonNullable<Json>
          onboarding_completed_at: string | null
          onboarding_step: number
          preferred_language: string
          updated_at: string
          weight_kg: number | null
          weight_unit: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string | null
          gender?: string | null
          health_conditions?: string[]
          height_cm?: number | null
          id: string
          notifications?: NonNullable<Json>
          onboarding_completed_at?: string | null
          onboarding_step?: number
          preferred_language?: string
          updated_at?: string
          weight_kg?: number | null
          weight_unit?: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string | null
          gender?: string | null
          health_conditions?: string[]
          height_cm?: number | null
          id?: string
          notifications?: NonNullable<Json>
          onboarding_completed_at?: string | null
          onboarding_step?: number
          preferred_language?: string
          updated_at?: string
          weight_kg?: number | null
          weight_unit?: string
        }
        Relationships: []
      }
      user_consents: {
        Row: {
          consent_type: string
          created_at: string
          granted: boolean
          granted_at: string | null
          id: string
          policy_version: string
          revoked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consent_type: string
          created_at?: string
          granted: boolean
          granted_at?: string | null
          id?: string
          policy_version?: string
          revoked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          consent_type?: string
          created_at?: string
          granted?: boolean
          granted_at?: string | null
          id?: string
          policy_version?: string
          revoked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_consents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_goals: {
        Row: {
          activity_level: string | null
          created_at: string
          daily_calorie_target: number | null
          daily_routine: string | null
          goal: string | null
          id: string
          meal_times: NonNullable<Json>
          target_weight_kg: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_level?: string | null
          created_at?: string
          daily_calorie_target?: number | null
          daily_routine?: string | null
          goal?: string | null
          id?: string
          meal_times?: NonNullable<Json>
          target_weight_kg?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_level?: string | null
          created_at?: string
          daily_calorie_target?: number | null
          daily_routine?: string | null
          goal?: string | null
          id?: string
          meal_times?: NonNullable<Json>
          target_weight_kg?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weight_history: {
        Row: {
          created_at: string
          id: string
          measured_on: string
          note: string | null
          updated_at: string
          user_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          measured_on: string
          note?: string | null
          updated_at?: string
          user_id: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          id?: string
          measured_on?: string
          note?: string | null
          updated_at?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "weight_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      daily_nutrition_totals: {
        Row: {
          calories_kcal: number | null
          carbs_g: number | null
          fat_g: number | null
          fiber_g: number | null
          local_date: string | null
          meals_logged: number | null
          protein_g: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
