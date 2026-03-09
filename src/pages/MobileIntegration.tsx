import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import { apiService } from "@/services/apiService";
import { MenuItem } from "@/types/menu";
import {
  Smartphone,
  Download,
  QrCode,
  Bell,
  Eye,
  EyeOff,
  ChefHat,
  Wifi,
  WifiOff,
  ExternalLink,
  Copy,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3004/api";
const SERVER_URL = API_BASE_URL.replace(/\/api\/?$/, "");

function resolveImageUrl(image: string | undefined): string | null {
  if (!image) return null;
  if (image.startsWith("http")) return image;
  return `${SERVER_URL}${image}`;
}

interface MobileSettings {
  pushNotifications: boolean;
  orderNotifications: boolean;
  reviewNotifications: boolean;
  autoAcceptOrders: boolean;
  qrCodeEnabled: boolean;
}

interface OperatingHours {
  [day: string]: { open: string; close: string; closed: boolean };
}

function getNextOpeningTime(operatingHours: OperatingHours | null): string | null {
  if (!operatingHours) return null;

  const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const now = new Date();
  const currentDay = now.getDay(); // 0=Sunday

  // Check the next 7 days starting from today
  for (let offset = 0; offset < 7; offset++) {
    const dayIndex = (currentDay + offset) % 7;
    const dayName = dayNames[dayIndex];
    const schedule = operatingHours[dayName];

    if (schedule && !schedule.closed && schedule.open) {
      // If it's today, only show if the opening time is still in the future
      if (offset === 0) {
        const [h, m] = schedule.open.split(":").map(Number);
        const openTime = new Date(now);
        openTime.setHours(h, m, 0, 0);
        if (openTime > now) {
          return `Today at ${schedule.open}`;
        }
        continue; // Already past today's opening, check next day
      }

      const label = offset === 1 ? "Tomorrow" : dayName.charAt(0).toUpperCase() + dayName.slice(1);
      return `${label} at ${schedule.open}`;
    }
  }
  return null;
}

const MobileIntegration = () => {
  const { toast } = useToast();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [restaurantName, setRestaurantName] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  const [isOpen, setIsOpen] = useState(true);
  const [operatingHours, setOperatingHours] = useState<OperatingHours | null>(null);
  const [urlCopied, setUrlCopied] = useState(false);
  const [settings, setSettings] = useState<MobileSettings>({
    pushNotifications: true,
    orderNotifications: true,
    reviewNotifications: true,
    autoAcceptOrders: false,
    qrCodeEnabled: true,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Load restaurant info
      const restaurantRes = await apiService.getRestaurant();
      if (restaurantRes.success && restaurantRes.data) {
        const d = restaurantRes.data as any;
        setRestaurantName(d.name || "My Restaurant");
        setRestaurantId(d.id || "");
        setIsOpen(Boolean(d.is_open));

        // Parse operating hours
        if (d.operating_hours) {
          const hours = typeof d.operating_hours === "string"
            ? JSON.parse(d.operating_hours)
            : d.operating_hours;
          setOperatingHours(hours);
        }
      }

      // Load menu items
      const menuRes = await apiService.getMenuItems();
      if (menuRes.success && menuRes.data) {
        const items = (menuRes.data as any[]).map((item: any) => ({
          id: String(item.id),
          name: item.name,
          description: item.description || "",
          price: String(item.price),
          image: item.image_url || "",
          category: item.category || "other",
          available: Boolean(item.available),
          nutritionalInfo: item.nutritional_info
            ? typeof item.nutritional_info === "string"
              ? JSON.parse(item.nutritional_info)
              : item.nutritional_info
            : undefined,
        }));
        setMenuItems(items);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
      toast({
        title: "Error",
        description: "Failed to load restaurant data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleMobileVisibility = async (itemId: string) => {
    try {
      const response = await apiService.toggleMenuItemAvailability(itemId);
      if (response.success) {
        setMenuItems((prev) =>
          prev.map((item) =>
            item.id === itemId ? { ...item, available: !item.available } : item
          )
        );
        const item = menuItems.find((i) => i.id === itemId);
        toast({
          title: item?.available ? "Hidden from mobile" : "Visible on mobile",
          description: `"${item?.name}" ${item?.available ? "will no longer appear" : "will now appear"} on the mobile app`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update item visibility",
        variant: "destructive",
      });
    }
  };

  const copyRestaurantUrl = () => {
    const url = `${window.location.origin}/r/${restaurantId}`;
    navigator.clipboard.writeText(url);
    setUrlCopied(true);
    toast({
      title: "URL Copied!",
      description: "Share this link or generate a QR code from it",
    });
    setTimeout(() => setUrlCopied(false), 2000);
  };

  const updateSetting = (key: keyof MobileSettings, value: boolean) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const availableItems = menuItems.filter((item) => item.available);
  const hiddenItems = menuItems.filter((item) => !item.available);

  const categoryGroups = availableItems.reduce(
    (acc, item) => {
      const cat = item.category || "Other";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    },
    {} as Record<string, MenuItem[]>
  );

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Loading mobile integration...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-3xl font-bold">Mobile Integration</h1>
          <p className="text-muted-foreground">
            Manage how your menu items appear on the FoodIQ mobile app
          </p>
        </div>

        {/* Mobile App Status Overview */}
        <Card>
          <CardContent className="flex items-center justify-between py-6">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${isOpen ? "bg-primary/10" : "bg-red-500/10"}`}>
                <Smartphone className={`h-6 w-6 ${isOpen ? "text-primary" : "text-red-500"}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-lg">
                    {isOpen ? "Mobile App Live" : "Restaurant Closed"}
                  </h3>
                  {isOpen ? (
                    <Badge variant="default" className="bg-green-500">
                      <Wifi className="h-3 w-3 mr-1" />
                      Connected
                    </Badge>
                  ) : (
                    <Badge variant="destructive">
                      <WifiOff className="h-3 w-3 mr-1" />
                      Offline
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {isOpen ? (
                    <>
                      <span className="font-medium text-foreground">{availableItems.length}</span> of{" "}
                      <span className="font-medium text-foreground">{menuItems.length}</span> items visible on mobile
                    </>
                  ) : (
                    "All items are hidden from customers while the restaurant is closed"
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Closed Banner with next opening time */}
        {!isOpen && (
          <Card className="border-amber-400 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700">
            <CardContent className="flex items-start gap-4 py-5">
              <div className="p-2 rounded-full bg-amber-100 dark:bg-amber-900/50 shrink-0 mt-0.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="space-y-1">
                <h4 className="font-semibold text-amber-800 dark:text-amber-300">
                  Menu Hidden From Customers
                </h4>
                <p className="text-sm text-amber-700 dark:text-amber-400">
                  Your restaurant status is set to <strong>Closed</strong>. All menu items are automatically
                  marked as unavailable on the mobile app. Customers cannot place orders until you reopen.
                </p>
                {(() => {
                  const nextOpen = getNextOpeningTime(operatingHours);
                  return nextOpen ? (
                    <div className="flex items-center gap-2 mt-2 text-sm font-medium text-amber-800 dark:text-amber-300">
                      <Clock className="h-4 w-4" />
                      <span>Next opening: {nextOpen}</span>
                    </div>
                  ) : null;
                })()}
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                  Toggle your restaurant to <strong>Open</strong> from the Restaurant Profile page to go live again.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* QR Code & Sharing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              QR Code & Customer Access
            </CardTitle>
            <CardDescription>
              Share your menu with customers via QR code or direct link
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Enable QR Code Access</h4>
                  <p className="text-sm text-muted-foreground">
                    Let customers scan to view your menu on their phones
                  </p>
                </div>
                <Switch
                  checked={settings.qrCodeEnabled}
                  onCheckedChange={(checked) => updateSetting("qrCodeEnabled", checked)}
                />
              </div>

              {settings.qrCodeEnabled && (
                <div className="border rounded-lg p-4 bg-muted/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{restaurantName}</h4>
                      <p className="text-xs text-muted-foreground font-mono">
                        {window.location.origin}/r/{restaurantId.slice(0, 8)}...
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={copyRestaurantUrl}>
                        {urlCopied ? (
                          <CheckCircle2 className="h-4 w-4 mr-1 text-green-500" />
                        ) : (
                          <Copy className="h-4 w-4 mr-1" />
                        )}
                        {urlCopied ? "Copied!" : "Copy URL"}
                      </Button>
                      <Button variant="outline" size="sm">
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Preview
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Print this QR code and place it at table tops for customers to scan & order
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Menu Items on Mobile */}
        <Card className={!isOpen ? "opacity-75" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ChefHat className="h-5 w-5" />
              Menu Items on Mobile
              {!isOpen && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  All hidden while closed
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              {isOpen
                ? "Toggle which items appear on the mobile app. Unavailable items are hidden from customers."
                : "All items are automatically hidden while the restaurant is closed. Individual toggles are disabled."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {menuItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ChefHat className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No menu items yet. Add items from the Menu page first.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Available items by category */}
                {Object.entries(categoryGroups).map(([category, items]) => (
                  <div key={category}>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                      {category} ({items.length})
                    </h4>
                    <div className="space-y-2">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                            !isOpen
                              ? "border-dashed opacity-60 bg-muted/30"
                              : "hover:bg-muted/50"
                          }`}
                        >
                          {resolveImageUrl(item.image) ? (
                            <img
                              src={resolveImageUrl(item.image)!}
                              alt={item.name}
                              className={`w-12 h-12 rounded-lg object-cover flex-shrink-0 ${!isOpen ? "grayscale" : ""}`}
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                              <ChefHat className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium truncate">{item.name}</h4>
                              <Badge variant={isOpen ? "outline" : "secondary"} className="text-xs shrink-0">
                                ₹{parseFloat(item.price).toFixed(0)}
                              </Badge>
                              {!isOpen && (
                                <Badge variant="destructive" className="text-[10px] px-1.5 py-0 shrink-0">
                                  Unavailable
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {item.description || "No description"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isOpen ? (
                              <Eye className="h-4 w-4 text-green-500" />
                            ) : (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            )}
                            <Switch
                              checked={isOpen ? item.available : false}
                              onCheckedChange={() => handleToggleMobileVisibility(item.id)}
                              disabled={!isOpen}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Hidden items */}
                {hiddenItems.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                      Hidden from Mobile ({hiddenItems.length})
                    </h4>
                    <div className="space-y-2">
                      {hiddenItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-3 rounded-lg border border-dashed opacity-60 hover:opacity-100 transition-opacity"
                        >
                          {resolveImageUrl(item.image) ? (
                            <img
                              src={resolveImageUrl(item.image)!}
                              alt={item.name}
                              className="w-12 h-12 rounded-lg object-cover flex-shrink-0 grayscale"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                              <ChefHat className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium truncate">{item.name}</h4>
                              <Badge variant="secondary" className="text-xs shrink-0">
                                ₹{parseFloat(item.price).toFixed(0)}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {item.description || "No description"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                            <Switch
                              checked={item.available}
                              onCheckedChange={() => handleToggleMobileVisibility(item.id)}
                              disabled={!isOpen}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Mobile Notifications
            </CardTitle>
            <CardDescription>
              Configure what notifications you receive on your device
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium">Push Notifications</label>
                  <p className="text-sm text-muted-foreground">
                    Receive real-time notifications on your mobile device
                  </p>
                </div>
                <Switch
                  checked={settings.pushNotifications}
                  onCheckedChange={(checked) => updateSetting("pushNotifications", checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium">New Order Alerts</label>
                  <p className="text-sm text-muted-foreground">
                    Get notified instantly when customers place orders
                  </p>
                </div>
                <Switch
                  checked={settings.orderNotifications}
                  onCheckedChange={(checked) => updateSetting("orderNotifications", checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium">Customer Reviews</label>
                  <p className="text-sm text-muted-foreground">
                    Be notified when customers leave reviews or ratings
                  </p>
                </div>
                <Switch
                  checked={settings.reviewNotifications}
                  onCheckedChange={(checked) => updateSetting("reviewNotifications", checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium">Auto-Accept Orders</label>
                  <p className="text-sm text-muted-foreground">
                    Automatically accept incoming orders for faster service
                  </p>
                </div>
                <Switch
                  checked={settings.autoAcceptOrders}
                  onCheckedChange={(checked) => updateSetting("autoAcceptOrders", checked)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Mobile App Download */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Download Mobile App
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Download the FoodIQ Restaurant app for on-the-go order management:
            </p>
            <div className="flex gap-3">
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download for iOS
              </Button>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download for Android
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Version 2.1.0 • Last updated: February 2026
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default MobileIntegration;
