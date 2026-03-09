export interface NutritionalInfo {
  dish: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  micronutrient_score: 'low' | 'medium' | 'high';
  health_score: 'Low' | 'Moderate' | 'High' | 'Super';
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: string;
  image: string;
  category: string;
  available: boolean;
  nutritionalInfo?: NutritionalInfo;
}
