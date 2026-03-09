// Nutrition Analysis Service for FoodIQ Healthy Mode
// This service analyzes dishes and provides nutritional information

export interface NutritionalInfo {
  dish: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  micronutrient_score: 'low' | 'medium' | 'high';
  health_score: 'Low' | 'Moderate' | 'High' | 'Super';
}

export interface DishInput {
  name: string;
  description?: string;
  ingredients?: string[];
  category?: string;
}

// Nutritional database with common food items and their approximate values per 100g
const NUTRITION_DATABASE: Record<string, { calories: number; protein: number; carbs: number; fat: number; micronutrients: number }> = {
  // Proteins
  'chicken': { calories: 165, protein: 31, carbs: 0, fat: 3.6, micronutrients: 7 },
  'beef': { calories: 250, protein: 26, carbs: 0, fat: 17, micronutrients: 6 },
  'fish': { calories: 120, protein: 25, carbs: 0, fat: 2.5, micronutrients: 9 },
  'salmon': { calories: 208, protein: 22, carbs: 0, fat: 13, micronutrients: 10 },
  'tuna': { calories: 144, protein: 25, carbs: 0, fat: 4.9, micronutrients: 9 },
  'eggs': { calories: 155, protein: 13, carbs: 1.1, fat: 11, micronutrients: 8 },
  'egg': { calories: 155, protein: 13, carbs: 1.1, fat: 11, micronutrients: 8 },
  'tofu': { calories: 76, protein: 8, carbs: 1.9, fat: 4.8, micronutrients: 6 },
  'lentils': { calories: 116, protein: 9, carbs: 20, fat: 0.4, micronutrients: 9 },
  'lentil': { calories: 116, protein: 9, carbs: 20, fat: 0.4, micronutrients: 9 },
  'dal': { calories: 116, protein: 9, carbs: 20, fat: 0.4, micronutrients: 9 },
  'beans': { calories: 132, protein: 7.5, carbs: 23, fat: 0.5, micronutrients: 8 },
  'chickpeas': { calories: 164, protein: 7.6, carbs: 27, fat: 2.6, micronutrients: 9 },
  'paneer': { calories: 265, protein: 18, carbs: 1.2, fat: 21, micronutrients: 7 },
  'mutton': { calories: 294, protein: 25, carbs: 0, fat: 21, micronutrients: 7 },
  'lamb': { calories: 294, protein: 25, carbs: 0, fat: 21, micronutrients: 7 },
  'prawns': { calories: 99, protein: 24, carbs: 0, fat: 0.3, micronutrients: 8 },
  'shrimp': { calories: 99, protein: 24, carbs: 0, fat: 0.3, micronutrients: 8 },

  // Vegetables
  'broccoli': { calories: 34, protein: 2.8, carbs: 7, fat: 0.4, micronutrients: 10 },
  'spinach': { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, micronutrients: 10 },
  'palak': { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, micronutrients: 10 },
  'kale': { calories: 49, protein: 4.3, carbs: 8.8, fat: 0.9, micronutrients: 10 },
  'carrots': { calories: 41, protein: 0.9, carbs: 10, fat: 0.2, micronutrients: 9 },
  'carrot': { calories: 41, protein: 0.9, carbs: 10, fat: 0.2, micronutrients: 9 },
  'sweet potato': { calories: 86, protein: 1.6, carbs: 20, fat: 0.1, micronutrients: 9 },
  'potato': { calories: 77, protein: 2, carbs: 17, fat: 0.1, micronutrients: 6 },
  'potatoes': { calories: 77, protein: 2, carbs: 17, fat: 0.1, micronutrients: 6 },
  'aloo': { calories: 77, protein: 2, carbs: 17, fat: 0.1, micronutrients: 6 },
  'tomatoes': { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, micronutrients: 8 },
  'tomato': { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, micronutrients: 8 },
  'onions': { calories: 40, protein: 1.1, carbs: 9.3, fat: 0.1, micronutrients: 7 },
  'onion': { calories: 40, protein: 1.1, carbs: 9.3, fat: 0.1, micronutrients: 7 },
  'garlic': { calories: 149, protein: 6.4, carbs: 33, fat: 0.5, micronutrients: 8 },
  'bell peppers': { calories: 31, protein: 1, carbs: 7.6, fat: 0.3, micronutrients: 9 },
  'capsicum': { calories: 31, protein: 1, carbs: 7.6, fat: 0.3, micronutrients: 9 },
  'cauliflower': { calories: 25, protein: 1.9, carbs: 5, fat: 0.3, micronutrients: 8 },
  'gobi': { calories: 25, protein: 1.9, carbs: 5, fat: 0.3, micronutrients: 8 },
  'peas': { calories: 81, protein: 5.4, carbs: 14, fat: 0.4, micronutrients: 8 },
  'matar': { calories: 81, protein: 5.4, carbs: 14, fat: 0.4, micronutrients: 8 },
  'mushroom': { calories: 22, protein: 3.1, carbs: 3.3, fat: 0.3, micronutrients: 7 },
  'mushrooms': { calories: 22, protein: 3.1, carbs: 3.3, fat: 0.3, micronutrients: 7 },
  'corn': { calories: 86, protein: 3.2, carbs: 19, fat: 1.2, micronutrients: 6 },
  'eggplant': { calories: 25, protein: 1, carbs: 6, fat: 0.2, micronutrients: 6 },
  'brinjal': { calories: 25, protein: 1, carbs: 6, fat: 0.2, micronutrients: 6 },

  // Fruits
  'apples': { calories: 52, protein: 0.3, carbs: 14, fat: 0.2, micronutrients: 8 },
  'bananas': { calories: 89, protein: 1.1, carbs: 23, fat: 0.3, micronutrients: 9 },
  'berries': { calories: 57, protein: 0.7, carbs: 14, fat: 0.3, micronutrients: 10 },
  'oranges': { calories: 47, protein: 0.9, carbs: 12, fat: 0.1, micronutrients: 9 },
  'lemons': { calories: 29, protein: 1.1, carbs: 9.3, fat: 0.3, micronutrients: 8 },
  'mango': { calories: 60, protein: 0.8, carbs: 15, fat: 0.4, micronutrients: 9 },
  'coconut': { calories: 354, protein: 3.3, carbs: 15, fat: 33, micronutrients: 6 },

  // Grains & Indian staples
  'rice': { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, micronutrients: 5 },
  'brown rice': { calories: 111, protein: 2.6, carbs: 23, fat: 0.9, micronutrients: 7 },
  'quinoa': { calories: 120, protein: 4.4, carbs: 21, fat: 1.9, micronutrients: 8 },
  'oats': { calories: 68, protein: 2.4, carbs: 12, fat: 1.4, micronutrients: 7 },
  'whole wheat': { calories: 81, protein: 3.2, carbs: 17, fat: 0.4, micronutrients: 6 },
  'wheat': { calories: 81, protein: 3.2, carbs: 17, fat: 0.4, micronutrients: 6 },
  'roti': { calories: 120, protein: 3.5, carbs: 20, fat: 3.7, micronutrients: 5 },
  'naan': { calories: 262, protein: 8.7, carbs: 45, fat: 5.1, micronutrients: 4 },
  'chapati': { calories: 120, protein: 3.5, carbs: 20, fat: 3.7, micronutrients: 5 },
  'dosa': { calories: 168, protein: 3.9, carbs: 27, fat: 5, micronutrients: 5 },
  'idli': { calories: 39, protein: 2, carbs: 8, fat: 0.1, micronutrients: 5 },
  'paratha': { calories: 260, protein: 6, carbs: 36, fat: 10, micronutrients: 4 },
  'biryani': { calories: 250, protein: 10, carbs: 35, fat: 9, micronutrients: 6 },
  'samosa': { calories: 308, protein: 5.3, carbs: 32, fat: 18, micronutrients: 4 },
  'vada': { calories: 290, protein: 8, carbs: 30, fat: 16, micronutrients: 5 },
  'upma': { calories: 150, protein: 4, carbs: 24, fat: 5, micronutrients: 5 },
  'poha': { calories: 130, protein: 2.5, carbs: 24, fat: 3, micronutrients: 5 },
  'puri': { calories: 297, protein: 5, carbs: 36, fat: 15, micronutrients: 4 },

  // Dairy
  'milk': { calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3, micronutrients: 8 },
  'cheese': { calories: 402, protein: 7, carbs: 3.4, fat: 33, micronutrients: 6 },
  'yogurt': { calories: 59, protein: 3.5, carbs: 4.7, fat: 3.3, micronutrients: 7 },
  'curd': { calories: 59, protein: 3.5, carbs: 4.7, fat: 3.3, micronutrients: 7 },
  'raita': { calories: 50, protein: 3, carbs: 5, fat: 2, micronutrients: 7 },
  'ghee': { calories: 900, protein: 0, carbs: 0, fat: 100, micronutrients: 3 },
  'cream': { calories: 340, protein: 2, carbs: 3, fat: 36, micronutrients: 3 },

  // Oils & Fats
  'olive oil': { calories: 884, protein: 0, carbs: 0, fat: 100, micronutrients: 4 },
  'butter': { calories: 717, protein: 0.9, carbs: 0.1, fat: 81, micronutrients: 3 },
  'avocado': { calories: 160, protein: 2, carbs: 8.5, fat: 15, micronutrients: 8 },

  // Common cooking ingredients
  'salt': { calories: 0, protein: 0, carbs: 0, fat: 0, micronutrients: 1 },
  'sugar': { calories: 387, protein: 0, carbs: 100, fat: 0, micronutrients: 1 },
  'jaggery': { calories: 383, protein: 0.4, carbs: 98, fat: 0.1, micronutrients: 3 },
  'flour': { calories: 361, protein: 12, carbs: 76, fat: 1, micronutrients: 4 },
  'bread': { calories: 265, protein: 9, carbs: 49, fat: 3.2, micronutrients: 5 },
  'pasta': { calories: 157, protein: 5.8, carbs: 31, fat: 0.9, micronutrients: 4 },
  'noodles': { calories: 138, protein: 4.5, carbs: 25, fat: 2, micronutrients: 4 },

  // Spices & condiments (per 100g but used in small quantities)
  'masala': { calories: 250, protein: 10, carbs: 30, fat: 12, micronutrients: 8 },
  'turmeric': { calories: 312, protein: 7.8, carbs: 67, fat: 3.3, micronutrients: 9 },
  'cumin': { calories: 375, protein: 18, carbs: 44, fat: 22, micronutrients: 8 },
  'coriander': { calories: 23, protein: 2.1, carbs: 3.7, fat: 0.5, micronutrients: 8 },
  'ginger': { calories: 80, protein: 1.8, carbs: 18, fat: 0.8, micronutrients: 8 },
  'chili': { calories: 40, protein: 2, carbs: 9, fat: 0.4, micronutrients: 8 },
  'chilli': { calories: 40, protein: 2, carbs: 9, fat: 0.4, micronutrients: 8 },
};

// Category-based nutritional estimates (per serving)
const CATEGORY_ESTIMATES: Record<string, { calories: number; protein: number; carbs: number; fat: number; micronutrients: number }> = {
  'appetizers': { calories: 250, protein: 12, carbs: 20, fat: 15, micronutrients: 6 },
  'appetizer': { calories: 250, protein: 12, carbs: 20, fat: 15, micronutrients: 6 },
  'starters': { calories: 250, protein: 12, carbs: 20, fat: 15, micronutrients: 6 },
  'soups': { calories: 180, protein: 10, carbs: 25, fat: 8, micronutrients: 7 },
  'soup': { calories: 180, protein: 10, carbs: 25, fat: 8, micronutrients: 7 },
  'salads': { calories: 220, protein: 15, carbs: 20, fat: 12, micronutrients: 9 },
  'salad': { calories: 220, protein: 15, carbs: 20, fat: 12, micronutrients: 9 },
  'sandwiches': { calories: 450, protein: 25, carbs: 45, fat: 20, micronutrients: 6 },
  'burgers': { calories: 550, protein: 30, carbs: 40, fat: 30, micronutrients: 5 },
  'burger': { calories: 550, protein: 30, carbs: 40, fat: 30, micronutrients: 5 },
  'pizzas': { calories: 280, protein: 12, carbs: 30, fat: 12, micronutrients: 5 },
  'pizza': { calories: 280, protein: 12, carbs: 30, fat: 12, micronutrients: 5 },
  'pasta': { calories: 380, protein: 15, carbs: 50, fat: 12, micronutrients: 6 },
  'rice dishes': { calories: 320, protein: 12, carbs: 55, fat: 8, micronutrients: 6 },
  'curries': { calories: 350, protein: 18, carbs: 35, fat: 18, micronutrients: 7 },
  'curry': { calories: 350, protein: 18, carbs: 35, fat: 18, micronutrients: 7 },
  'grilled meats': { calories: 280, protein: 35, carbs: 5, fat: 15, micronutrients: 7 },
  'seafood': { calories: 220, protein: 28, carbs: 8, fat: 10, micronutrients: 9 },
  'vegetarian': { calories: 280, protein: 15, carbs: 35, fat: 12, micronutrients: 8 },
  'vegan': { calories: 260, protein: 12, carbs: 40, fat: 10, micronutrients: 8 },
  'desserts': { calories: 320, protein: 6, carbs: 45, fat: 15, micronutrients: 4 },
  'dessert': { calories: 320, protein: 6, carbs: 45, fat: 15, micronutrients: 4 },
  'beverages': { calories: 120, protein: 2, carbs: 25, fat: 1, micronutrients: 3 },
  'beverage': { calories: 120, protein: 2, carbs: 25, fat: 1, micronutrients: 3 },
  'drinks': { calories: 120, protein: 2, carbs: 25, fat: 1, micronutrients: 3 },
  // Indian categories
  'south indian': { calories: 250, protein: 8, carbs: 40, fat: 8, micronutrients: 6 },
  'north indian': { calories: 350, protein: 15, carbs: 40, fat: 15, micronutrients: 7 },
  'chinese': { calories: 320, protein: 14, carbs: 40, fat: 14, micronutrients: 6 },
  'indo-chinese': { calories: 340, protein: 12, carbs: 42, fat: 16, micronutrients: 5 },
  'tandoori': { calories: 260, protein: 28, carbs: 10, fat: 14, micronutrients: 7 },
  'biryani': { calories: 400, protein: 18, carbs: 50, fat: 15, micronutrients: 6 },
  'thali': { calories: 600, protein: 20, carbs: 80, fat: 22, micronutrients: 7 },
  'street food': { calories: 350, protein: 8, carbs: 40, fat: 18, micronutrients: 5 },
  'snacks': { calories: 300, protein: 8, carbs: 35, fat: 16, micronutrients: 5 },
  'breakfast': { calories: 280, protein: 10, carbs: 40, fat: 10, micronutrients: 6 },
  'main course': { calories: 350, protein: 18, carbs: 40, fat: 14, micronutrients: 7 },
  'main_course': { calories: 350, protein: 18, carbs: 40, fat: 14, micronutrients: 7 },
  'side': { calories: 180, protein: 6, carbs: 25, fat: 7, micronutrients: 6 },
  'sides': { calories: 180, protein: 6, carbs: 25, fat: 7, micronutrients: 6 },
};

// Well-known dish estimates (per serving)
const KNOWN_DISHES: Record<string, { calories: number; protein: number; carbs: number; fat: number; micronutrients: number }> = {
  'masala dosa': { calories: 250, protein: 6, carbs: 35, fat: 10, micronutrients: 6 },
  'plain dosa': { calories: 168, protein: 4, carbs: 27, fat: 5, micronutrients: 5 },
  'idli': { calories: 78, protein: 4, carbs: 16, fat: 0.2, micronutrients: 5 },
  'idli sambar': { calories: 150, protein: 7, carbs: 26, fat: 2, micronutrients: 7 },
  'vada': { calories: 170, protein: 6, carbs: 17, fat: 9, micronutrients: 5 },
  'medu vada': { calories: 170, protein: 6, carbs: 17, fat: 9, micronutrients: 5 },
  'sambar': { calories: 120, protein: 5, carbs: 18, fat: 3, micronutrients: 8 },
  'rasam': { calories: 50, protein: 2, carbs: 8, fat: 1, micronutrients: 8 },
  'upma': { calories: 200, protein: 5, carbs: 30, fat: 7, micronutrients: 5 },
  'poha': { calories: 180, protein: 4, carbs: 30, fat: 5, micronutrients: 5 },
  'uttapam': { calories: 210, protein: 5, carbs: 30, fat: 8, micronutrients: 6 },
  'pongal': { calories: 220, protein: 6, carbs: 30, fat: 8, micronutrients: 6 },
  'chicken biryani': { calories: 450, protein: 22, carbs: 50, fat: 18, micronutrients: 7 },
  'mutton biryani': { calories: 500, protein: 25, carbs: 50, fat: 22, micronutrients: 7 },
  'veg biryani': { calories: 350, protein: 10, carbs: 52, fat: 12, micronutrients: 6 },
  'fried rice': { calories: 350, protein: 10, carbs: 48, fat: 14, micronutrients: 5 },
  'butter chicken': { calories: 430, protein: 28, carbs: 15, fat: 30, micronutrients: 6 },
  'chicken tikka': { calories: 260, protein: 32, carbs: 8, fat: 12, micronutrients: 7 },
  'tandoori chicken': { calories: 260, protein: 32, carbs: 5, fat: 13, micronutrients: 7 },
  'palak paneer': { calories: 300, protein: 16, carbs: 12, fat: 22, micronutrients: 8 },
  'paneer butter masala': { calories: 380, protein: 18, carbs: 14, fat: 28, micronutrients: 6 },
  'paneer tikka': { calories: 280, protein: 18, carbs: 10, fat: 20, micronutrients: 7 },
  'dal makhani': { calories: 280, protein: 12, carbs: 28, fat: 14, micronutrients: 8 },
  'dal tadka': { calories: 200, protein: 10, carbs: 26, fat: 6, micronutrients: 8 },
  'dal fry': { calories: 200, protein: 10, carbs: 26, fat: 6, micronutrients: 8 },
  'chole bhature': { calories: 500, protein: 12, carbs: 55, fat: 26, micronutrients: 6 },
  'chole': { calories: 240, protein: 10, carbs: 32, fat: 8, micronutrients: 7 },
  'aloo gobi': { calories: 180, protein: 5, carbs: 22, fat: 8, micronutrients: 7 },
  'aloo paratha': { calories: 320, protein: 7, carbs: 42, fat: 14, micronutrients: 5 },
  'naan': { calories: 262, protein: 9, carbs: 45, fat: 5, micronutrients: 4 },
  'garlic naan': { calories: 280, protein: 9, carbs: 46, fat: 6, micronutrients: 5 },
  'butter naan': { calories: 300, protein: 9, carbs: 45, fat: 10, micronutrients: 4 },
  'roti': { calories: 120, protein: 3.5, carbs: 20, fat: 3.7, micronutrients: 5 },
  'samosa': { calories: 260, protein: 5, carbs: 28, fat: 15, micronutrients: 4 },
  'pav bhaji': { calories: 380, protein: 10, carbs: 48, fat: 17, micronutrients: 6 },
  'pizza': { calories: 280, protein: 12, carbs: 30, fat: 12, micronutrients: 5 },
  'burger': { calories: 450, protein: 22, carbs: 38, fat: 24, micronutrients: 5 },
  'french fries': { calories: 365, protein: 3.4, carbs: 44, fat: 20, micronutrients: 3 },
  'pasta': { calories: 350, protein: 14, carbs: 48, fat: 12, micronutrients: 5 },
  'noodles': { calories: 320, protein: 10, carbs: 42, fat: 14, micronutrients: 4 },
  'manchurian': { calories: 280, protein: 8, carbs: 32, fat: 14, micronutrients: 5 },
  'gobi manchurian': { calories: 260, protein: 6, carbs: 30, fat: 14, micronutrients: 5 },
  'spring roll': { calories: 220, protein: 6, carbs: 25, fat: 12, micronutrients: 5 },
  'momos': { calories: 200, protein: 10, carbs: 24, fat: 8, micronutrients: 5 },
  'gulab jamun': { calories: 380, protein: 5, carbs: 52, fat: 18, micronutrients: 3 },
  'rasgulla': { calories: 186, protein: 4, carbs: 32, fat: 5, micronutrients: 3 },
  'kheer': { calories: 200, protein: 6, carbs: 30, fat: 7, micronutrients: 5 },
  'lassi': { calories: 150, protein: 4, carbs: 22, fat: 5, micronutrients: 6 },
  'chai': { calories: 80, protein: 2, carbs: 12, fat: 3, micronutrients: 4 },
  'coffee': { calories: 60, protein: 1, carbs: 8, fat: 2, micronutrients: 3 },
  'smoothie': { calories: 180, protein: 5, carbs: 30, fat: 4, micronutrients: 7 },
  'juice': { calories: 110, protein: 1, carbs: 26, fat: 0.3, micronutrients: 6 },
};

export class NutritionService {
  /**
   * Analyze a dish and return nutritional information
   */
  static analyzeDish(input: DishInput): NutritionalInfo {
    const { name, description, ingredients, category } = input;

    // 1. First try known dish lookup
    const knownNutrition = this.lookupKnownDish(name);
    if (knownNutrition) {
      const healthScore = this.calculateHealthScore(knownNutrition);
      return {
        dish: name,
        calories: Math.round(knownNutrition.calories),
        protein_g: Math.round(knownNutrition.protein * 10) / 10,
        carbs_g: Math.round(knownNutrition.carbs * 10) / 10,
        fat_g: Math.round(knownNutrition.fat * 10) / 10,
        micronutrient_score: this.getMicronutrientRating(knownNutrition.micronutrients),
        health_score: healthScore
      };
    }

    // 2. Extract ingredients from name + description
    const extractedIngredients = ingredients || this.extractIngredients(`${name} ${description || ''}`);

    // 3. Calculate from ingredients / category
    const nutrition = this.calculateNutrition(name, extractedIngredients, category);
    const healthScore = this.calculateHealthScore(nutrition);

    return {
      dish: name,
      calories: Math.round(nutrition.calories),
      protein_g: Math.round(nutrition.protein * 10) / 10,
      carbs_g: Math.round(nutrition.carbs * 10) / 10,
      fat_g: Math.round(nutrition.fat * 10) / 10,
      micronutrient_score: this.getMicronutrientRating(nutrition.micronutrients),
      health_score: healthScore
    };
  }

  /**
   * Look up a dish by its full name in the known-dishes database
   */
  private static lookupKnownDish(name: string): { calories: number; protein: number; carbs: number; fat: number; micronutrients: number } | null {
    const lower = name.toLowerCase().trim();

    // Exact match
    if (KNOWN_DISHES[lower]) return KNOWN_DISHES[lower];

    // Partial match — e.g. "Hyderabadi Chicken Biryani" should match "chicken biryani"
    for (const [dish, val] of Object.entries(KNOWN_DISHES)) {
      if (lower.includes(dish) || dish.includes(lower)) return val;
    }

    return null;
  }

  /**
   * Extract ingredients from dish name + description
   */
  private static extractIngredients(text: string): string[] {
    const lower = text.toLowerCase();
    const ingredients: string[] = [];

    // Try multi-word keys first (e.g. "sweet potato", "brown rice", "olive oil")
    for (const key of Object.keys(NUTRITION_DATABASE)) {
      if (key.includes(' ') && lower.includes(key)) {
        ingredients.push(key);
      }
    }

    // Then single-word keys
    const words = lower.split(/[\s,;()/&+\-]+/).filter(w => w.length > 2);
    for (const word of words) {
      if (NUTRITION_DATABASE[word] && !ingredients.includes(word)) {
        ingredients.push(word);
      }
    }

    return [...new Set(ingredients)];
  }

  /**
   * Calculate nutritional values based on ingredients and category
   */
  private static calculateNutrition(name: string, ingredients: string[], category?: string) {
    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    let totalMicronutrients = 0;
    let ingredientCount = 0;

    for (const ingredient of ingredients) {
      const nutrition = NUTRITION_DATABASE[ingredient.toLowerCase()];
      if (nutrition) {
        // Assume ~50g serving per ingredient
        const serving = 50;
        totalCalories += (nutrition.calories * serving) / 100;
        totalProtein += (nutrition.protein * serving) / 100;
        totalCarbs += (nutrition.carbs * serving) / 100;
        totalFat += (nutrition.fat * serving) / 100;
        totalMicronutrients += nutrition.micronutrients;
        ingredientCount++;
      }
    }

    // If no ingredients matched, fall back to category-based estimation
    if (ingredientCount === 0 && category) {
      const cat = CATEGORY_ESTIMATES[category.toLowerCase()];
      if (cat) {
        return { calories: cat.calories, protein: cat.protein, carbs: cat.carbs, fat: cat.fat, micronutrients: cat.micronutrients };
      }
    }

    // Absolute fallback
    if (ingredientCount === 0) {
      return { calories: 300, protein: 15, carbs: 35, fat: 12, micronutrients: 6 };
    }

    const avgMicro = totalMicronutrients / ingredientCount;
    return { calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat, micronutrients: avgMicro };
  }

  /**
   * Calculate health score
   */
  private static calculateHealthScore(n: { calories: number; protein: number; carbs: number; fat: number; micronutrients: number }): 'Low' | 'Moderate' | 'High' | 'Super' {
    const proteinScore = Math.min(n.protein / 30, 1) * 25;
    const fatScore = n.calories > 0 ? Math.max(0, 20 - (n.fat / n.calories * 100 * 2)) : 10;
    const carbScore = n.carbs > 0 ? Math.max(0, 20 - Math.abs(n.carbs - 40) * 0.5) : 0;
    const microScore = (n.micronutrients / 10) * 25;
    const calorieScore = Math.max(0, 10 - Math.abs(n.calories - 350) * 0.02);

    const total = proteinScore + fatScore + carbScore + microScore + calorieScore;

    if (total >= 80) return 'Super';
    if (total >= 60) return 'High';
    if (total >= 40) return 'Moderate';
    return 'Low';
  }

  private static getMicronutrientRating(score: number): 'low' | 'medium' | 'high' {
    if (score >= 8) return 'high';
    if (score >= 6) return 'medium';
    return 'low';
  }

  /** UI helper — health score badge color class */
  static getHealthScoreColor(score: 'Low' | 'Moderate' | 'High' | 'Super'): string {
    switch (score) {
      case 'Super': return 'bg-green-500 text-white';
      case 'High': return 'bg-green-400 text-white';
      case 'Moderate': return 'bg-yellow-500 text-white';
      case 'Low': return 'bg-red-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  }
}
