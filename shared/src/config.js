// Business rules live here so they can change without touching logic.
// SAFETY_LIMITS ARE PLACEHOLDERS: a food safety advisor must set the real values before launch.
export const MIN_DISCOUNT = 0.3;
export const DEFAULT_MAX_PER_CUSTOMER = 3;
export const CANCEL_CUTOFF_MINUTES = 30;
export const NO_SHOW_PAUSE = { count: 3, days: 30 };
export const MAX_CART_ITEMS = 10;
export const CAIRO = { lat: 30.0444, lng: 31.2357 };

export const ALLERGENS = ['gluten', 'dairy', 'eggs', 'nuts', 'peanuts', 'sesame', 'soy', 'fish', 'shellfish'];
export const DIET_TAGS = ['vegetarian', 'vegan', 'halal'];
export const FOOD_TYPES = ['cooked_hot', 'cooked_chilled', 'baked', 'packaged'];
export const STORAGE = ['hot_held', 'chilled', 'room_temperature'];
export const PACKAGING = ['sealed', 'covered_tray', 'open'];
export const BUSINESS_TYPES = ['restaurant', 'cafe', 'hotel', 'bakery'];

export const SAFETY_LIMITS = {
  cooked_hot:     { maxListAfterPrepHours: 3,  maxUseByHours: 4,  needsReheatingNote: true },
  cooked_chilled: { maxListAfterPrepHours: 6,  maxUseByHours: 24, needsReheatingNote: true },
  baked:          { maxListAfterPrepHours: 12, maxUseByHours: 24, needsReheatingNote: false },
  packaged:       { maxListAfterPrepHours: 48, maxUseByHours: 72, needsReheatingNote: false },
};
