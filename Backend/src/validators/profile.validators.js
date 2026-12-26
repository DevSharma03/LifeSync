import { z } from "zod";

// Bounds mirror Models/schemas.py FullProfileInput so invalid values never reach the ML service.
// [min, max, integerOnly]
const B = {
  sleep_hours: [0, 24], sleep_time_variance: [0, 10], exercise_days_per_week: [0, 7, 1],
  diet_ratio: [0, 100], water_intake_liters: [0, 10], steps_count: [0, 50000, 1],
  distance_walked_km: [0, 100], calories_burned: [0, 10000], sedentary_hours: [0, 24],
  illness_days_monthly: [0, 31, 1],
  depression_score: [0, 100], anxiety_score: [0, 100], stress_score: [0, 100],
  childhood_trauma_score: [0, 100], mood_stability_score: [0, 100],
  meditation_days_per_week: [0, 7, 1], meditation_completion_ratio: [0, 100],
  breathing_days_per_week: [0, 7, 1], breathing_completion_ratio: [0, 100],
  distraction_ratio: [0, 100], screen_time_non_work_hours: [0, 24],
  family_support_ratio: [0, 100], friends_support_ratio: [0, 100],
  tasks_assigned: [0, 200, 1], tasks_completed: [0, 200, 1], task_completion_ratio: [0, 100],
  planned_task_hours: [0, 24], actual_task_hours: [0, 24], time_efficiency_ratio: [0, 100],
  priority_task_completion_ratio: [0, 100], focus_level: [0, 100], productivity_gap: [0, 100],
  daily_energy_level: [0, 100],
  budget_limit: [0, 1e9], total_expense: [0, 1e9], budget_adherence_ratio: [0, 100],
  expense_exceeding_ratio: [0, 100], expense_tracking_score: [0, 100], savings_ratio: [0, 100],
  emergency_fund_score: [0, 100], debt_pressure_score: [0, 100],
};

// Unknown keys are stripped (zod default), not rejected.
export const profilePatchSchema = z.object(
  Object.fromEntries(
    Object.entries(B).map(([k, [lo, hi, int]]) => {
      const n = z.number().min(lo).max(hi);
      return [k, (int ? n.int() : n).optional()];
    })
  )
);
