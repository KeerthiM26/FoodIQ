import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Flame, Beef, Wheat, Droplets } from "lucide-react";
import { MenuItem } from "@/types/menu";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3004/api';
const SERVER_URL = API_BASE_URL.replace(/\/api\/?$/, '');

function resolveImageUrl(image: string | undefined): string | null {
  if (!image) return null;
  if (image.startsWith('http')) return image;
  return `${SERVER_URL}${image}`;
}

function getHealthBadgeVariant(score: string): "default" | "secondary" | "destructive" | "outline" {
  switch (score) {
    case 'Super':
    case 'High': return 'default';
    case 'Moderate': return 'secondary';
    case 'Low': return 'destructive';
    default: return 'outline';
  }
}

interface MenuItemCardProps {
  item: MenuItem;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: string) => void;
  onToggleAvailability: (id: string) => void;
}

const MenuItemCard = ({ item, onEdit, onDelete, onToggleAvailability }: MenuItemCardProps) => {
  const n = item.nutritionalInfo;

  return (
    <Card className={!item.available ? "opacity-60" : ""}>
      <CardContent className="p-4">
        {resolveImageUrl(item.image) && (
          <img 
            src={resolveImageUrl(item.image)!} 
            alt={item.name}
            className="w-full h-48 object-cover rounded-md mb-3"
          />
        )}
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <h3 className="font-semibold text-lg">{item.name}</h3>
            <Badge variant={item.available ? "default" : "secondary"}>
              {item.available ? "Available" : "Unavailable"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold text-primary">₹{item.price}</span>
            <Badge variant="outline">{item.category}</Badge>
          </div>

          {/* ── Nutrition Info ── */}
          {n && (
            <div className="pt-2 border-t mt-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Nutrition</span>
                <Badge variant={getHealthBadgeVariant(n.health_score)} className="text-xs">
                  {n.health_score === 'Super' ? '🌟 Super Healthy' :
                   n.health_score === 'High' ? '💚 Healthy' :
                   n.health_score === 'Moderate' ? '🟡 Moderate' :
                   '🔴 Low'}
                </Badge>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <div className="flex flex-col items-center p-1.5 rounded-md bg-orange-50 dark:bg-orange-950/30">
                  <Flame className="h-3.5 w-3.5 text-orange-500 mb-0.5" />
                  <span className="text-xs font-bold">{n.calories}</span>
                  <span className="text-[10px] text-muted-foreground">kcal</span>
                </div>
                <div className="flex flex-col items-center p-1.5 rounded-md bg-red-50 dark:bg-red-950/30">
                  <Beef className="h-3.5 w-3.5 text-red-500 mb-0.5" />
                  <span className="text-xs font-bold">{n.protein_g}g</span>
                  <span className="text-[10px] text-muted-foreground">Protein</span>
                </div>
                <div className="flex flex-col items-center p-1.5 rounded-md bg-amber-50 dark:bg-amber-950/30">
                  <Wheat className="h-3.5 w-3.5 text-amber-500 mb-0.5" />
                  <span className="text-xs font-bold">{n.carbs_g}g</span>
                  <span className="text-[10px] text-muted-foreground">Carbs</span>
                </div>
                <div className="flex flex-col items-center p-1.5 rounded-md bg-blue-50 dark:bg-blue-950/30">
                  <Droplets className="h-3.5 w-3.5 text-blue-500 mb-0.5" />
                  <span className="text-xs font-bold">{n.fat_g}g</span>
                  <span className="text-[10px] text-muted-foreground">Fat</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 hover:bg-[#f97415] hover:text-white hover:border-[#f97415]"
          onClick={() => onToggleAvailability(item.id)}
        >
          {item.available ? "Mark Unavailable" : "Mark Available"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(item)}
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onDelete(item.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
};

export default MenuItemCard;
