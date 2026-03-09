import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Utensils, ShoppingBag, DollarSign, TrendingUp, Store } from "lucide-react";
import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { apiService } from "@/services/apiService";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [restaurant, setRestaurant] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      if (!user) {
        navigate("/login");
        return;
      }

      try {
        setIsLoading(true);

        // Load restaurant info
        const restaurantResponse = await apiService.getRestaurant();
        if (restaurantResponse.success && restaurantResponse.data) {
          setRestaurant(restaurantResponse.data);
        }

        // Load menu items
        const menuResponse = await apiService.getMenuItems();
        if (menuResponse.success && menuResponse.data) {
          setMenuItems(menuResponse.data as any);
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, [user, navigate]);

  const stats = [
    {
      title: "Total Menu Items",
      value: menuItems.length.toString(),
      icon: Utensils,
      color: "text-primary",
    },
    {
      title: "Available Items",
      value: menuItems.filter(item => item.available).length.toString(),
      icon: ShoppingBag,
      color: "text-accent",
    },
    {
      title: "Average Price",
      value: menuItems.length > 0 
        ? `₹${(menuItems.reduce((sum, item) => sum + parseFloat(item.price), 0) / menuItems.length).toFixed(2)}`
        : "₹0.00",
      icon: DollarSign,
      color: "text-chart-3",
    },
    {
      title: "Status",
      value: restaurant?.is_open ? "Open" : "Closed",
      icon: TrendingUp,
      color: restaurant?.is_open ? "text-accent" : "text-destructive",
    },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            {restaurant ? `Overview of ${restaurant.name}` : 'Overview of your restaurant'}
          </p>
        </div>

        {!isLoading && !restaurant && (
          <Card className="border-dashed border-2 border-primary/30 bg-primary/5">
            <CardContent className="flex flex-col items-center justify-center py-10 space-y-4">
              <Store className="w-12 h-12 text-primary/60" />
              <div className="text-center">
                <h3 className="text-lg font-semibold">No Restaurant Profile Yet</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Create your restaurant profile to start managing your menu
                </p>
              </div>
              <Button onClick={() => navigate('/profile')}>
                <Store className="mr-2 h-4 w-4" />
                Create Restaurant Profile
              </Button>
            </CardContent>
          </Card>
        )}

        {restaurant && (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat, index) => (
                <Card key={index}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                    <stat.icon className={`h-4 w-4 ${stat.color}`} />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  {menuItems.length > 0 
                    ? `You have ${menuItems.length} menu items. ${menuItems.filter(i => i.available).length} are currently available.`
                    : "No menu items yet. Start by adding some items to your menu!"}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
