import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/Layout";
import { apiService } from "@/services/apiService";
import {
  Eye,
  Clock,
  CheckCircle,
  ChefHat,
  XCircle,
  PackageCheck,
  ShoppingBag,
  IndianRupee,
  Loader2,
  DatabaseZap,
} from "lucide-react";

/* ── Types ── */
interface Order {
  id: string;
  user_id: string;
  restaurant_id: string;
  order_number: string;
  order_type: "delivery" | "takeaway" | "dine_in";
  status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";
  subtotal: number;
  tax_amount: number;
  delivery_fee: number;
  discount_amount: number;
  total_amount: number;
  payment_method: "cash" | "card" | "digital_wallet" | null;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  delivery_address: any;
  special_instructions: string | null;
  created_at: string;
  updated_at: string;
}

interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_requests: string | null;
  item_name?: string;
  item_image?: string;
}

interface OrderDetail extends Order {
  order_items: OrderItem[];
}

interface OrderStats {
  total: number;
  pending: number;
  confirmed: number;
  preparing: number;
  ready: number;
  delivered: number;
  cancelled: number;
  total_revenue: number;
}

/* ── Helpers ── */
const statusConfig: Record<
  Order["status"],
  { label: string; color: string; icon: React.ReactNode }
> = {
  pending: { label: "Pending", color: "bg-yellow-100 text-yellow-800", icon: <Clock className="h-3.5 w-3.5" /> },
  confirmed: { label: "Confirmed", color: "bg-blue-100 text-blue-800", icon: <CheckCircle className="h-3.5 w-3.5" /> },
  preparing: { label: "Preparing", color: "bg-orange-100 text-orange-800", icon: <ChefHat className="h-3.5 w-3.5" /> },
  ready: { label: "Ready", color: "bg-green-100 text-green-800", icon: <PackageCheck className="h-3.5 w-3.5" /> },
  delivered: { label: "Delivered", color: "bg-gray-100 text-gray-800", icon: <CheckCircle className="h-3.5 w-3.5" /> },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800", icon: <XCircle className="h-3.5 w-3.5" /> },
};

const typeConfig: Record<Order["order_type"], { label: string; color: string }> = {
  dine_in: { label: "DINE IN", color: "bg-purple-100 text-purple-800" },
  takeaway: { label: "TAKEAWAY", color: "bg-indigo-100 text-indigo-800" },
  delivery: { label: "DELIVERY", color: "bg-cyan-100 text-cyan-800" },
};

const formatDate = (d: string) => new Date(d).toLocaleString();
const formatCurrency = (n: number) => `₹${Number(n).toFixed(2)}`;

/* ── Component ── */
const OrdersManagement = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedDetail, setSelectedDetail] = useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const [ordersRes, statsRes] = await Promise.all([
        apiService.getOrders(),
        apiService.getOrderStats(),
      ]);
      if (ordersRes.success) setOrders(ordersRes.data as Order[]);
      if (statsRes.success) setStats(statsRes.data as OrderStats);
    } catch (error) {
      console.error("Failed to load orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const openDetail = async (orderId: string) => {
    setDetailLoading(true);
    try {
      const res = await apiService.getOrderDetail(orderId);
      if (res.success) setSelectedDetail(res.data as OrderDetail);
    } catch (error) {
      toast({ title: "Error", description: "Failed to load order details", variant: "destructive" });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: Order["status"]) => {
    try {
      const res = await apiService.updateOrderStatus(orderId, newStatus);
      if (res.success) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
        if (selectedDetail && selectedDetail.id === orderId) {
          setSelectedDetail({ ...selectedDetail, status: newStatus });
        }
        toast({ title: "Status updated", description: `Order → ${newStatus}` });
        // refresh stats
        const statsRes = await apiService.getOrderStats();
        if (statsRes.success) setStats(statsRes.data as OrderStats);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    }
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const res = await apiService.seedDemoOrders();
      if (res.success) {
        toast({ title: "Demo orders created", description: (res.data as any)?.created + " orders added" });
        await loadOrders();
      } else {
        toast({ title: "Info", description: res.message || "No new orders created (may already exist)" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to seed demo orders", variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const sm = statusFilter === "all" || o.status === statusFilter;
    const tm = typeFilter === "all" || o.order_type === typeFilter;
    return sm && tm;
  });

  /* ── Render ── */
  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Orders Management</h1>
            <p className="text-muted-foreground">
              Manage orders received through the FoodIQ app
            </p>
          </div>
          {orders.length === 0 && (
            <Button variant="outline" onClick={handleSeedDemo} disabled={seeding}>
              {seeding ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <DatabaseZap className="h-4 w-4 mr-2" />}
              Generate Demo Orders
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6 flex items-center gap-3">
                <ShoppingBag className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{Number(stats.total)}</p>
                  <p className="text-xs text-muted-foreground">Total Orders</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 flex items-center gap-3">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {Number(stats.pending) + Number(stats.confirmed) + Number(stats.preparing)}
                  </p>
                  <p className="text-xs text-muted-foreground">Active</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 flex items-center gap-3">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{Number(stats.delivered)}</p>
                  <p className="text-xs text-muted-foreground">Delivered</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 flex items-center gap-3">
                <IndianRupee className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-2xl font-bold">₹{Number(stats.total_revenue).toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">Revenue</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Type</label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="dine_in">Dine In</SelectItem>
                  <SelectItem value="takeaway">Takeaway</SelectItem>
                  <SelectItem value="delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle>Orders ({filteredOrders.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredOrders.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <ShoppingBag className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No orders found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="w-16"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => {
                    const sc = statusConfig[order.status];
                    const tc = typeConfig[order.order_type];
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-sm">
                          {order.order_number || `#${order.id.slice(-8)}`}
                        </TableCell>
                        <TableCell>
                          <Badge className={tc.color}>{tc.label}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={sc.color}>
                            <span className="flex items-center gap-1">
                              {sc.icon}
                              {sc.label}
                            </span>
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(order.total_amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={order.payment_status === "paid" ? "default" : "outline"}>
                            {order.payment_status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(order.created_at)}
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openDetail(order.id)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>
                                  Order — {order.order_number || `#${order.id.slice(-8)}`}
                                </DialogTitle>
                              </DialogHeader>

                              {detailLoading ? (
                                <div className="flex justify-center py-8">
                                  <Loader2 className="h-6 w-6 animate-spin" />
                                </div>
                              ) : selectedDetail ? (
                                <div className="space-y-5">
                                  {/* Summary */}
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div className="space-y-1">
                                      <p>
                                        <strong>Type:</strong>{" "}
                                        {selectedDetail.order_type.replace("_", " ")}
                                      </p>
                                      <p>
                                        <strong>Status:</strong>{" "}
                                        <Badge className={statusConfig[selectedDetail.status].color}>
                                          {statusConfig[selectedDetail.status].label}
                                        </Badge>
                                      </p>
                                      <p>
                                        <strong>Payment:</strong> {selectedDetail.payment_method || "N/A"} —{" "}
                                        {selectedDetail.payment_status}
                                      </p>
                                    </div>
                                    <div className="space-y-1">
                                      <p>
                                        <strong>Subtotal:</strong>{" "}
                                        {formatCurrency(selectedDetail.subtotal)}
                                      </p>
                                      <p>
                                        <strong>Tax:</strong>{" "}
                                        {formatCurrency(selectedDetail.tax_amount)}
                                      </p>
                                      {selectedDetail.delivery_fee > 0 && (
                                        <p>
                                          <strong>Delivery Fee:</strong>{" "}
                                          {formatCurrency(selectedDetail.delivery_fee)}
                                        </p>
                                      )}
                                      <p className="font-semibold">
                                        <strong>Total:</strong>{" "}
                                        {formatCurrency(selectedDetail.total_amount)}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Delivery address */}
                                  {selectedDetail.delivery_address && (
                                    <div>
                                      <h4 className="font-semibold text-sm mb-1">
                                        Delivery Address
                                      </h4>
                                      <p className="text-sm text-muted-foreground">
                                        {typeof selectedDetail.delivery_address === "string"
                                          ? selectedDetail.delivery_address
                                          : [
                                              selectedDetail.delivery_address.name,
                                              selectedDetail.delivery_address.phone,
                                              selectedDetail.delivery_address.street,
                                              selectedDetail.delivery_address.city,
                                            ]
                                              .filter(Boolean)
                                              .join(", ")}
                                      </p>
                                    </div>
                                  )}

                                  {/* Special instructions */}
                                  {selectedDetail.special_instructions && (
                                    <div>
                                      <h4 className="font-semibold text-sm mb-1">
                                        Special Instructions
                                      </h4>
                                      <p className="text-sm text-muted-foreground">
                                        {selectedDetail.special_instructions}
                                      </p>
                                    </div>
                                  )}

                                  {/* Order items */}
                                  <div>
                                    <h4 className="font-semibold text-sm mb-2">Items</h4>
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>Item</TableHead>
                                          <TableHead className="text-center">Qty</TableHead>
                                          <TableHead className="text-right">Price</TableHead>
                                          <TableHead className="text-right">Total</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {selectedDetail.order_items?.map((item) => (
                                          <TableRow key={item.id}>
                                            <TableCell>
                                              {item.item_name || "Deleted item"}
                                              {item.special_requests && (
                                                <p className="text-xs text-muted-foreground">
                                                  Note: {item.special_requests}
                                                </p>
                                              )}
                                            </TableCell>
                                            <TableCell className="text-center">
                                              {item.quantity}
                                            </TableCell>
                                            <TableCell className="text-right">
                                              {formatCurrency(item.unit_price)}
                                            </TableCell>
                                            <TableCell className="text-right font-medium">
                                              {formatCurrency(item.total_price)}
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>

                                  {/* Action buttons */}
                                  <div className="flex flex-wrap gap-2 pt-2">
                                    {selectedDetail.status === "pending" && (
                                      <Button
                                        size="sm"
                                        onClick={() =>
                                          handleStatusUpdate(selectedDetail.id, "confirmed")
                                        }
                                      >
                                        Confirm Order
                                      </Button>
                                    )}
                                    {selectedDetail.status === "confirmed" && (
                                      <Button
                                        size="sm"
                                        onClick={() =>
                                          handleStatusUpdate(selectedDetail.id, "preparing")
                                        }
                                      >
                                        Start Preparing
                                      </Button>
                                    )}
                                    {selectedDetail.status === "preparing" && (
                                      <Button
                                        size="sm"
                                        onClick={() =>
                                          handleStatusUpdate(selectedDetail.id, "ready")
                                        }
                                      >
                                        Mark Ready
                                      </Button>
                                    )}
                                    {selectedDetail.status === "ready" && (
                                      <Button
                                        size="sm"
                                        onClick={() =>
                                          handleStatusUpdate(selectedDetail.id, "delivered")
                                        }
                                      >
                                        Mark Delivered
                                      </Button>
                                    )}
                                    {selectedDetail.status !== "cancelled" &&
                                      selectedDetail.status !== "delivered" && (
                                        <Button
                                          size="sm"
                                          variant="destructive"
                                          onClick={() =>
                                            handleStatusUpdate(selectedDetail.id, "cancelled")
                                          }
                                        >
                                          Cancel Order
                                        </Button>
                                      )}
                                  </div>
                                </div>
                              ) : null}
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default OrdersManagement;
