import { UtensilsCrossed } from "lucide-react";

interface FoodIQLogoProps {
  size?: number;
  className?: string;
}

const FoodIQLogo = ({ size = 40, className = "" }: FoodIQLogoProps) => {
  const iconSize = Math.round(size * 0.5);

  return (
    <div
      className={`flex items-center justify-center rounded-xl ${className}`}
      style={{
        width: size,
        height: size,
        background: "linear-gradient(135deg, #fdd0a2 0%, #fdba74 30%, #fb923c 70%, #f97415 100%)",
      }}
    >
      <UtensilsCrossed
        className="text-white"
        style={{ width: iconSize, height: iconSize }}
        strokeWidth={2.2}
      />
    </div>
  );
};

export default FoodIQLogo;
