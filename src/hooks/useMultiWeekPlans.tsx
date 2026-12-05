import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSecureAuth } from "@/hooks/useSecureAuth";

interface MultiWeekExercise {
  name?: string;
  exercise?: string;
  sets?: number;
  reps?: string | number;
  rest?: number;
  rest_seconds?: number;
  [key: string]: unknown;
}

interface MultiWeekWorkoutPlan {
  id: string;
  name: string;
  description: string;
  weeks: number;
  difficulty: string;
  weekly_plans: {
    week_number: number;
    focus: string;
    workouts: Array<{
      day: string;
      workout_name: string;
      type: string;
      duration: number;
      exercises: MultiWeekExercise[];
    }>;
  }[];
  created_at: string;
}

interface MultiWeekNutritionPlan {
  id: string;
  name: string;
  description: string;
  weeks: number;
  goal: string;
  weekly_plans: {
    week_number: number;
    focus: string;
    daily_calories: number;
    meal_plans: Array<{
      day: string;
      meals: Array<Record<string, unknown>>;
      shopping_list: Array<Record<string, unknown> | string>;
    }>;
  }[];
  created_at: string;
}

export const useMultiWeekPlans = () => {
  const { user } = useSecureAuth();
  const [workoutPlans, setWorkoutPlans] = useState<MultiWeekWorkoutPlan[]>([]);
  const [nutritionPlans, setNutritionPlans] = useState<MultiWeekNutritionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setWorkoutPlans([]);
      setNutritionPlans([]);
      setLoading(false);
      return;
    }

    fetchMultiWeekPlans();
  }, [user]);

  const fetchMultiWeekPlans = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Fetch multi-week workout plans
      const { data: workoutData, error: workoutError } = await supabase
        .from('multi_week_workout_plans')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (workoutError) throw workoutError;

      // Fetch multi-week nutrition plans  
      const { data: nutritionData, error: nutritionError } = await supabase
        .from('multi_week_nutrition_plans')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (nutritionError) throw nutritionError;

      setWorkoutPlans((workoutData || []) as unknown as MultiWeekWorkoutPlan[]);
      setNutritionPlans((nutritionData || []) as unknown as MultiWeekNutritionPlan[]);
    } catch (error) {
      console.error('Error fetching multi-week plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveMultiWeekWorkoutPlan = async (plan: Omit<MultiWeekWorkoutPlan, 'id' | 'created_at'>) => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      const { data, error } = await supabase
        .from('multi_week_workout_plans')
        .insert({
          user_id: user.id,
          name: plan.name,
          description: plan.description,
          weeks: plan.weeks,
          difficulty: plan.difficulty,
          weekly_plans: plan.weekly_plans as unknown as never,
        })
        .select()
        .single();

      if (error) throw error;

      setWorkoutPlans(prev => [data as unknown as MultiWeekWorkoutPlan, ...prev]);
      return { success: true, data };
    } catch (error: unknown) {
      console.error('Error saving multi-week workout plan:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to save workout plan' };
    }
  };

  const saveMultiWeekNutritionPlan = async (plan: Omit<MultiWeekNutritionPlan, 'id' | 'created_at'>) => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      const { data, error } = await supabase
        .from('multi_week_nutrition_plans')
        .insert({
          user_id: user.id,
          name: plan.name,
          description: plan.description,
          weeks: plan.weeks,
          goal: plan.goal,
          weekly_plans: plan.weekly_plans as unknown as never,
        })
        .select()
        .single();

      if (error) throw error;

      setNutritionPlans(prev => [data as unknown as MultiWeekNutritionPlan, ...prev]);
      return { success: true, data };
    } catch (error: unknown) {
      console.error('Error saving multi-week nutrition plan:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to save nutrition plan' };
    }
  };

  const deleteMultiWeekPlan = async (planId: string, type: 'workout' | 'nutrition') => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      const table = type === 'workout' ? 'multi_week_workout_plans' : 'multi_week_nutrition_plans';
      
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', planId)
        .eq('user_id', user.id);

      if (error) throw error;

      if (type === 'workout') {
        setWorkoutPlans(prev => prev.filter(plan => plan.id !== planId));
      } else {
        setNutritionPlans(prev => prev.filter(plan => plan.id !== planId));
      }

      return { success: true };
    } catch (error: unknown) {
      console.error('Error deleting multi-week plan:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to delete plan' };
    }
  };

  return {
    workoutPlans,
    nutritionPlans,
    loading,
    fetchMultiWeekPlans,
    saveMultiWeekWorkoutPlan,
    saveMultiWeekNutritionPlan,
    deleteMultiWeekPlan,
  };
};