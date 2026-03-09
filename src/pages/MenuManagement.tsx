import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Layout from "@/components/Layout";
import MenuItemCard from "@/components/MenuItemCard";
import MenuItemDialog from "@/components/MenuItemDialog";
import { MenuItem } from "@/types/menu";
import { FirebaseAuthService } from "@/services/authService";
import { apiService } from "@/services/apiService";
import { useToast } from "@/hooks/use-toast";

const MenuManagement = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = FirebaseAuthService.onAuthStateChange((user) => {
      if (!user) {
        navigate("/login");
        return;
      }
      loadMenuItems();
    });

    return () => unsubscribe();
  }, [navigate]);

  const loadMenuItems = async () => {
    try {
      setIsLoading(true);
      const response = await apiService.getMenuItems();
      if (response.success && response.data) {
        // Convert API response to match our MenuItem interface
        const items: MenuItem[] = (response.data as any[]).map((item: any) => ({
          id: item.id.toString(),
          name: item.name,
          description: item.description || "",
          price: item.price.toString(),
          image: item.image_url,
          category: item.category,
          available: item.available,
          nutritionalInfo: item.nutritional_info || undefined,
        }));
        setMenuItems(items);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load menu items",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveMenuItems = (items: MenuItem[]) => {
    localStorage.setItem("menu_items", JSON.stringify(items));
    setMenuItems(items);
  };

  const handleAddItem = async (item: Omit<MenuItem, "id">) => {
    try {
      const response = await apiService.createMenuItem({
        name: item.name,
        description: item.description,
        price: parseFloat(item.price),
        image_url: item.image,
        category: item.category,
        available: item.available,
      });

      if (response.success) {
        toast({
          title: "Success",
          description: "Menu item added successfully",
        });
        loadMenuItems(); // Reload items
        setIsDialogOpen(false);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add menu item",
        variant: "destructive",
      });
    }
  };

  const handleEditItem = async (item: MenuItem) => {
    try {
      const response = await apiService.updateMenuItem(item.id, {
        name: item.name,
        description: item.description,
        price: parseFloat(item.price),
        image_url: item.image,
        category: item.category,
        available: item.available,
      });

      if (response.success) {
        toast({
          title: "Success",
          description: "Menu item updated successfully",
        });
        loadMenuItems(); // Reload items
        setEditingItem(null);
        setIsDialogOpen(false);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update menu item",
        variant: "destructive",
      });
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      const response = await apiService.deleteMenuItem(id);

      if (response.success) {
        toast({
          title: "Success",
          description: "Menu item deleted successfully",
        });
        loadMenuItems(); // Reload items
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete menu item",
        variant: "destructive",
      });
    }
  };

  const handleToggleAvailability = async (id: string) => {
    try {
      const response = await apiService.toggleMenuItemAvailability(id);

      if (response.success) {
        loadMenuItems(); // Reload items
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update item availability",
        variant: "destructive",
      });
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Menu Management</h1>
            <p className="text-muted-foreground">Manage your restaurant's menu items</p>
          </div>
          <Button onClick={() => {
            setEditingItem(null);
            setIsDialogOpen(true);
          }}>
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Button>
        </div>

        {menuItems.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed rounded-lg">
            <p className="text-muted-foreground mb-4">No menu items yet</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Item
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {menuItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onEdit={(item) => {
                  setEditingItem(item);
                  setIsDialogOpen(true);
                }}
                onDelete={handleDeleteItem}
                onToggleAvailability={handleToggleAvailability}
              />
            ))}
          </div>
        )}

        <MenuItemDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onSave={editingItem ? handleEditItem : handleAddItem}
          initialData={editingItem}
        />
      </div>
    </Layout>
  );
};

export default MenuManagement;
