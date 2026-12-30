import type { MetricCatalogEntry } from "./types.js";

export const DEFAULT_METRIC_CATALOG: MetricCatalogEntry[] = [
  {
    key: "project_progress",
    description: "Completed non-archived tasks / total non-archived tasks",
    unit: "ratio",
    aggregation: "latest",
    direction: "higher",
  },
  {
    key: "total_focus_time",
    description: "Sum of actualDurationSeconds for completed and endedEarly sessions",
    unit: "seconds",
    aggregation: "sum",
    direction: "higher",
  },
  {
    key: "focus_session_count",
    description: "Count of completed or endedEarly sessions with positive duration",
    unit: "count",
    aggregation: "sum",
    direction: "higher",
  },
  {
    key: "average_focus_duration",
    description: "Total focus time / valid session count",
    unit: "seconds",
    aggregation: "average",
    direction: "higher",
  },
  {
    key: "longest_focus_session",
    description: "Maximum valid actualDurationSeconds",
    unit: "seconds",
    aggregation: "max",
    direction: "higher",
  },
  {
    key: "tasks_completed",
    description: "Distinct tasks whose completion local date falls in the range",
    unit: "count",
    aggregation: "sum",
    direction: "higher",
  },
  {
    key: "daily_plan_completion_rate",
    description: "Completed plan items / planned items for a date",
    unit: "ratio",
    aggregation: "average",
    direction: "higher",
  },
  {
    key: "habit_completion_rate",
    description: "Completed eligible ended days / eligible ended days",
    unit: "ratio",
    aggregation: "average",
    direction: "higher",
  },
  {
    key: "habit_current_streak",
    description: "Consecutive eligible completed days",
    unit: "days",
    aggregation: "latest",
    direction: "higher",
  },
  {
    key: "aggregate_habit_consistency",
    description: "Total completed eligible habit-days / total eligible habit-days",
    unit: "ratio",
    aggregation: "average",
    direction: "higher",
  },
];
