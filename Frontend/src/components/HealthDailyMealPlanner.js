import React, { useState, useEffect } from "react";
import {
  AlertTriangle,
  Check,
  Plus,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import useTracker from "../hooks/useTracker";
import "../styles/HealthDailyMealPlanner.css";

const FOOD_DB = [
  {
    name: "Paneer",
    tags: ["veg"],
    calories: 260,
    protein: 20,
    carbs: 10,
    fats: 15,
    iron: 2,
    vitamins: ["B12"],
  },
  {
    name: "Tofu",
    tags: ["veg", "vegan"],
    calories: 240,
    protein: 20,
    carbs: 10,
    fats: 8,
    iron: 3,
    vitamins: [],
  },
  {
    name: "Chicken",
    tags: ["nonveg"],
    calories: 280,
    protein: 35,
    carbs: 0,
    fats: 8,
    iron: 3,
    vitamins: ["B12"],
  },
  {
    name: "Eggs",
    tags: ["nonveg"],
    calories: 155,
    protein: 13,
    carbs: 1,
    fats: 11,
    iron: 1.5,
    vitamins: ["B12"],
  },
  {
    name: "Brown Rice",
    tags: ["veg", "vegan"],
    calories: 220,
    protein: 5,
    carbs: 45,
    fats: 2,
    iron: 1,
    vitamins: [],
  },
  {
    name: "Vegetables",
    tags: ["veg", "vegan"],
    calories: 90,
    protein: 4,
    carbs: 15,
    fats: 1,
    iron: 2,
    vitamins: ["A", "C"],
  },
  {
    name: "Avocado",
    tags: ["veg", "vegan"],
    calories: 160,
    protein: 2,
    carbs: 12,
    fats: 15,
    iron: 1,
    vitamins: ["E"],
  },
];

const FILTERS = [
  { id: "all", label: "All" },
  { id: "veg", label: "Veg" },
  { id: "vegan", label: "Vegan" },
  { id: "nonveg", label: "Non-Veg" },
];

export default function HealthDailyMealPlanner({ onClose }) {
  const [filter, setFilter] = useState("all");
  const [justSaved, setJustSaved] = useState(false);
  // Saved to the user's account so the plan survives a reload
  const [plan, setPlan] = useTracker("mealplan", {
    selectedItems: [],
    portions: {},
  });
  const selectedItems = plan?.selectedItems || [];
  const portions = plan?.portions || {};
  const setSelectedItems = (u) =>
    setPlan((p) => ({
      ...p,
      selectedItems:
        typeof u === "function" ? u(p?.selectedItems || []) : u,
    }));
  const setPortions = (u) =>
    setPlan((p) => ({
      ...p,
      portions: typeof u === "function" ? u(p?.portions || {}) : u,
    }));

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  /* ---------- HELPERS ---------- */
  const addItem = (item) => {
    if (selectedItems.find((i) => i.name === item.name)) return;
    setSelectedItems([...selectedItems, item]);
  };

  const removeItem = (name) => {
    setSelectedItems((prev) => prev.filter((i) => i.name !== name));
  };

  const updatePortion = (item, value) => {
    setPortions((prev) => ({ ...prev, [item.name]: value }));
  };

  const calc = (key) =>
    Math.round(
      selectedItems.reduce(
        (sum, item) => sum + (item[key] || 0) * (portions[item.name] || 1),
        0
      )
    );

  const totalCalories = calc("calories");
  const totalProtein = calc("protein");
  const totalCarbs = calc("carbs");
  const totalFats = calc("fats");
  const totalIron = calc("iron");

  const hasB12 = selectedItems.some((i) => i.vitamins?.includes("B12"));

  const aiExplain = () => {
    if (selectedItems.length === 0)
      return "Add foods to build your plate and inspect macro balance.";
    if (totalProtein >= 35)
      return "High-protein meal — great for muscle recovery and satiety.";
    if (totalCalories < 400)
      return "Light meal — suitable for a lighter calorie window.";
    return "Balanced meal — supports steady energy and overall wellness.";
  };

  const handleSave = () => {
    setJustSaved(true);
    setTimeout(() => {
      setJustSaved(false);
      onClose();
    }, 650);
  };

  /* ---------- RENDER ---------- */
  return (
    <div
      className="health_daily_meal_overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="health_daily_meal_modal">
        {/* HEADER */}
        <div className="health_daily_meal_header">
          <div className="health_daily_meal_header_left">
            <div className="health_daily_meal_icon">
              <Utensils size={18} strokeWidth={2.2} />
            </div>
            <div>
              <h3 id="meal-modal-title">Daily Meal Planner</h3>
              <p>Build your meal by selecting foods and adjusting portions</p>
            </div>
          </div>
          <div className="health_daily_meal_header_right">
            <span className="health_daily_meal_badge">
              Saved only (not scored)
            </span>
            <button
              type="button"
              className="health_daily_meal_close_icon"
              onClick={onClose}
              aria-label="Close Daily Meal Planner"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* FILTER */}
        <div className="health_daily_meal_filter" role="group" aria-label="Dietary filter">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={filter === f.id ? "active" : ""}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* GRID */}
        <div className="health_daily_meal_grid">
          {/* FOOD LIST */}
          <div className="health_daily_meal_foods">
            {FOOD_DB.filter(
              (item) => filter === "all" || item.tags.includes(filter)
            ).map((item) => {
              const added = selectedItems.some((i) => i.name === item.name);
              return (
                <div
                  key={item.name}
                  className={`health_daily_meal_food_card ${added ? "added" : ""}`}
                >
                  <div>
                    <h4>{item.name}</h4>
                    <p className="ls-tabular">
                      {item.calories} kcal · {item.protein}g protein
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={added}
                    onClick={() => addItem(item)}
                  >
                    {added ? (
                      <>
                        <Check size={13} /> Added
                      </>
                    ) : (
                      <>
                        <Plus size={13} /> Add
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* MY PLATE */}
          <div className="health_daily_meal_plate">
            <div className="health_daily_meal_plate_head">
              <h4>My Plate</h4>
              <span className="ls-mono ls-tabular">
                {selectedItems.length} item{selectedItems.length === 1 ? "" : "s"}
              </span>
            </div>

            {selectedItems.length === 0 && (
              <p className="health_daily_meal_empty">
                No food selected yet. Pick items from the left to build your
                plate.
              </p>
            )}

            <div className="health_daily_meal_plate_items">
              {selectedItems.map((item) => (
                <div key={item.name} className="health_daily_meal_selected">
                  <div className="health_daily_meal_selected_header">
                    <span>{item.name}</span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.name)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="health_daily_meal_portions">
                    {[0.5, 1, 1.5, 2].map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={
                          (portions[item.name] || 1) === p ? "active" : ""
                        }
                        onClick={() => updatePortion(item, p)}
                      >
                        {p}×
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {selectedItems.length > 0 && (
              <div className="health_daily_meal_summary">
                <div className="macro_cell">
                  <span>Calories</span>
                  <strong className="ls-mono ls-tabular">
                    {totalCalories} kcal
                  </strong>
                </div>
                <div className="macro_cell">
                  <span>Protein</span>
                  <strong className="ls-mono ls-tabular">
                    {totalProtein} g
                  </strong>
                </div>
                <div className="macro_cell">
                  <span>Carbs</span>
                  <strong className="ls-mono ls-tabular">{totalCarbs} g</strong>
                </div>
                <div className="macro_cell">
                  <span>Fats</span>
                  <strong className="ls-mono ls-tabular">{totalFats} g</strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FEEDBACK */}
        <div className="health_daily_meal_feedback">
          {selectedItems.length > 0 && (!hasB12 || totalIron < 18) && (
            <div className="health_daily_meal_warnings">
              {!hasB12 && (
                <p className="warn">
                  <AlertTriangle size={14} /> Vitamin B12 missing
                </p>
              )}
              {totalIron < 18 && (
                <p className="warn">
                  <AlertTriangle size={14} /> Low Iron ({totalIron} mg)
                </p>
              )}
            </div>
          )}
          <p className="ai">
            <Sparkles size={14} /> {aiExplain()}
          </p>
        </div>

        {/* ACTIONS */}
        <div className="health_daily_meal_actions">
          <button type="button" className="cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="save" onClick={handleSave}>
            {justSaved ? "Saved ✓" : "Save Meal"}
          </button>
        </div>
      </div>
    </div>
  );
}
