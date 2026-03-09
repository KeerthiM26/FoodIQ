import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import { FirebaseAuthService } from "@/services/authService";
import { apiService } from "@/services/apiService";
import { Clock, Store, Leaf, Drumstick, UtensilsCrossed } from "lucide-react";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

type OperatingHours = Record<DayOfWeek, DayHours>;

const DEFAULT_HOURS: OperatingHours = DAYS_OF_WEEK.reduce((acc, day) => {
  acc[day] = { open: "09:00", close: "22:00", closed: false };
  return acc;
}, {} as OperatingHours);

interface RestaurantProfile {
  name: string;
  address: string;
  cuisineType: string;
  foodType: "" | "pure_veg" | "non_veg" | "both";
  isOpen: boolean;
  phone: string;
  email: string;
}

const RestaurantProfilePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<RestaurantProfile>({
    name: "",
    address: "",
    cuisineType: "",
    foodType: "",
    isOpen: true,
    phone: "",
    email: "",
  });
  const [operatingHours, setOperatingHours] = useState<OperatingHours>(DEFAULT_HOURS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [hasExistingRestaurant, setHasExistingRestaurant] = useState(false);
  const [phoneError, setPhoneError] = useState("");

  useEffect(() => {
    const unsubscribe = FirebaseAuthService.onAuthStateChange(async (user) => {
      if (!user) {
        navigate("/login");
        return;
      }

      try {
        const response = await apiService.getRestaurant();
        if (response.success && response.data) {
          setHasExistingRestaurant(true);
          const d = response.data as any;

          // Parse address from JSON
          let addressStr = "";
          if (d.address) {
            if (typeof d.address === "string") {
              try {
                const parsed = JSON.parse(d.address);
                addressStr = parsed.street || d.address;
              } catch {
                addressStr = d.address;
              }
            } else if (typeof d.address === "object") {
              addressStr = d.address.street || JSON.stringify(d.address);
            }
          }

          setProfile({
            name: d.name,
            address: addressStr,
            cuisineType: d.cuisine_type || "",
            foodType: d.food_type || "",
            isOpen: Boolean(d.is_open),
            phone: d.phone || "",
            email: d.email || "",
          });

          // Parse operating hours from DB
          if (d.opening_hours) {
            let hours = d.opening_hours;
            if (typeof hours === "string") {
              try {
                hours = JSON.parse(hours);
              } catch {
                hours = null;
              }
            }
            if (hours && typeof hours === "object") {
              setOperatingHours({ ...DEFAULT_HOURS, ...hours });
            }
          }
        } else {
          setHasExistingRestaurant(false);
        }
      } catch (error) {
        setHasExistingRestaurant(false);
        console.log("Restaurant profile not found, will create on save");
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleToggleStatus = async () => {
    if (!hasExistingRestaurant) return;
    setIsTogglingStatus(true);
    try {
      const response = await apiService.toggleRestaurantStatus();
      if (response.success && response.data) {
        const newStatus = Boolean((response.data as any).is_open);
        setProfile((prev) => ({ ...prev, isOpen: newStatus }));
        toast({
          title: newStatus ? "Restaurant Opened" : "Restaurant Closed",
          description: newStatus
            ? "Your restaurant is now accepting orders"
            : "Your restaurant is now closed",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to toggle restaurant status",
        variant: "destructive",
      });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const updateDayHours = (day: DayOfWeek, field: keyof DayHours, value: string | boolean) => {
    setOperatingHours((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate food type - mandatory
    if (!profile.foodType) {
      toast({
        title: "Validation Error",
        description: "Please select a food type (Pure Veg, Non-Veg, or Both)",
        variant: "destructive",
      });
      return;
    }

    // Validate phone number
    const phoneDigits = profile.phone.replace(/\D/g, "");
    if (profile.phone && phoneDigits.length !== 10) {
      setPhoneError("Phone number must be exactly 10 digits");
      toast({
        title: "Validation Error",
        description: "Phone number must be exactly 10 digits",
        variant: "destructive",
      });
      return;
    }
    setPhoneError("");

    setIsSaving(true);

    try {
      const payload = {
        name: profile.name,
        address: profile.address,
        cuisine_type: profile.cuisineType,
        food_type: profile.foodType as 'pure_veg' | 'non_veg' | 'both',
        phone: profile.phone,
        email: profile.email,
        is_open: profile.isOpen,
        operating_hours: operatingHours,
      };

      let response;
      if (hasExistingRestaurant) {
        response = await apiService.updateRestaurant(payload);
      } else {
        response = await apiService.createRestaurant(payload);
      }

      if (response.success) {
        toast({
          title: hasExistingRestaurant ? "Profile updated" : "Restaurant created",
          description: hasExistingRestaurant
            ? "Your restaurant profile has been saved successfully"
            : "Your restaurant has been created successfully. Let's add your menu items!",
        });

        if (!hasExistingRestaurant) {
          setHasExistingRestaurant(true);
          setTimeout(() => navigate("/menu"), 500);
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${hasExistingRestaurant ? "update" : "create"} restaurant profile`,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-3xl font-bold">
            {hasExistingRestaurant ? "Restaurant Profile" : "Create Restaurant"}
          </h1>
          <p className="text-muted-foreground">
            {hasExistingRestaurant
              ? "Manage your restaurant information"
              : "Set up your restaurant profile to get started"}
          </p>
        </div>

        {/* ── Quick Status Toggle (only for existing restaurants) ── */}
        {hasExistingRestaurant && (
          <Card>
            <CardContent className="flex items-center justify-between py-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${profile.isOpen ? "bg-green-100" : "bg-red-100"}`}>
                  <Store className={`h-6 w-6 ${profile.isOpen ? "text-green-600" : "text-red-600"}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-lg">Restaurant Status</h3>
                    <Badge variant={profile.isOpen ? "default" : "destructive"}>
                      {profile.isOpen ? "Open" : "Closed"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {profile.isOpen
                      ? "Your restaurant is currently accepting orders"
                      : "Your restaurant is currently not accepting orders"}
                  </p>
                </div>
              </div>
              <Switch
                checked={profile.isOpen}
                onCheckedChange={handleToggleStatus}
                disabled={isTogglingStatus}
                className="scale-125"
              />
            </CardContent>
          </Card>
        )}

        {/* ── Basic Information Card ── */}
        <Card>
          <CardHeader>
            <CardTitle>
              {hasExistingRestaurant ? "Basic Information" : "Restaurant Setup"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Restaurant Name</Label>
                <Input
                  id="name"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  placeholder="Enter restaurant name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  placeholder="123 Main St, City, State"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cuisineType">Cuisine Type</Label>
                <Input
                  id="cuisineType"
                  value={profile.cuisineType}
                  onChange={(e) => setProfile({ ...profile, cuisineType: e.target.value })}
                  placeholder="Italian, Chinese, Mexican, etc."
                />
              </div>

              {/* ── Food Type Selector (Mandatory) ── */}
              <div className="space-y-2">
                <Label className="text-base font-semibold">
                  Food Type <span className="text-red-500">*</span>
                </Label>
                <p className="text-sm text-muted-foreground">
                  Select your restaurant's food preference
                </p>
                <div className="grid grid-cols-3 gap-3 pt-1">
                  {/* Pure Veg */}
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, foodType: "pure_veg" })}
                    className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                      profile.foodType === "pure_veg"
                        ? "border-green-500 bg-green-50 shadow-sm"
                        : "border-gray-200 hover:border-green-300 hover:bg-green-50/50"
                    }`}
                  >
                    <Leaf className={`h-6 w-6 ${profile.foodType === "pure_veg" ? "text-green-600" : "text-gray-400"}`} />
                    <span className={`text-sm font-medium ${profile.foodType === "pure_veg" ? "text-green-700" : "text-gray-600"}`}>
                      Pure Veg
                    </span>
                    {profile.foodType === "pure_veg" && (
                      <Badge variant="default" className="bg-green-500 text-xs">Selected</Badge>
                    )}
                  </button>

                  {/* Non-Veg */}
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, foodType: "non_veg" })}
                    className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                      profile.foodType === "non_veg"
                        ? "border-red-500 bg-red-50 shadow-sm"
                        : "border-gray-200 hover:border-red-300 hover:bg-red-50/50"
                    }`}
                  >
                    <Drumstick className={`h-6 w-6 ${profile.foodType === "non_veg" ? "text-red-600" : "text-gray-400"}`} />
                    <span className={`text-sm font-medium ${profile.foodType === "non_veg" ? "text-red-700" : "text-gray-600"}`}>
                      Non-Veg
                    </span>
                    {profile.foodType === "non_veg" && (
                      <Badge variant="default" className="bg-red-500 text-xs">Selected</Badge>
                    )}
                  </button>

                  {/* Both */}
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, foodType: "both" })}
                    className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                      profile.foodType === "both"
                        ? "border-orange-500 bg-orange-50 shadow-sm"
                        : "border-gray-200 hover:border-orange-300 hover:bg-orange-50/50"
                    }`}
                  >
                    <UtensilsCrossed className={`h-6 w-6 ${profile.foodType === "both" ? "text-orange-600" : "text-gray-400"}`} />
                    <span className={`text-sm font-medium ${profile.foodType === "both" ? "text-orange-700" : "text-gray-600"}`}>
                      Both
                    </span>
                    {profile.foodType === "both" && (
                      <Badge variant="default" className="bg-orange-500 text-xs">Selected</Badge>
                    )}
                  </button>
                </div>
                {!profile.foodType && (
                  <p className="text-xs text-amber-600 mt-1">⚠ You must select a food type before saving</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setProfile({ ...profile, phone: val });
                    if (val.length === 10 || val.length === 0) setPhoneError("");
                  }}
                  maxLength={10}
                  placeholder="10-digit phone number"
                  className={phoneError ? "border-red-500" : ""}
                />
                {phoneError && <p className="text-sm text-red-500">{phoneError}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Contact Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  placeholder="contact@restaurant.com"
                />
              </div>

              {/* ── Operating Hours Section ── */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <Label className="text-base font-semibold">Operating Hours</Label>
                </div>
                <div className="border rounded-lg divide-y">
                  {DAYS_OF_WEEK.map((day) => (
                    <div key={day} className="flex items-center gap-3 px-4 py-3">
                      <div className="w-24 shrink-0">
                        <span className="text-sm font-medium">{day}</span>
                      </div>
                      <Switch
                        checked={!operatingHours[day].closed}
                        onCheckedChange={(checked) => updateDayHours(day, "closed", !checked)}
                      />
                      <span className="text-xs text-muted-foreground w-10">
                        {operatingHours[day].closed ? "Closed" : "Open"}
                      </span>
                      {!operatingHours[day].closed && (
                        <div className="flex items-center gap-2 ml-auto">
                          <Input
                            type="time"
                            value={operatingHours[day].open}
                            onChange={(e) => updateDayHours(day, "open", e.target.value)}
                            className="w-[130px] h-8 text-sm"
                          />
                          <span className="text-muted-foreground text-sm">to</span>
                          <Input
                            type="time"
                            value={operatingHours[day].close}
                            onChange={(e) => updateDayHours(day, "close", e.target.value)}
                            className="w-[130px] h-8 text-sm"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Status toggle inside form — only for new restaurants */}
              {!hasExistingRestaurant && (
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-0.5">
                    <Label htmlFor="isOpen" className="text-base">
                      Restaurant Status
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {profile.isOpen ? "Open on creation" : "Closed on creation"}
                    </p>
                  </div>
                  <Switch
                    id="isOpen"
                    checked={profile.isOpen}
                    onCheckedChange={(checked) => setProfile({ ...profile, isOpen: checked })}
                  />
                </div>
              )}

              <Button type="submit" className="w-full" disabled={isSaving}>
                {isSaving
                  ? hasExistingRestaurant
                    ? "Updating..."
                    : "Creating..."
                  : hasExistingRestaurant
                  ? "Save Changes"
                  : "Create Restaurant"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default RestaurantProfilePage;
