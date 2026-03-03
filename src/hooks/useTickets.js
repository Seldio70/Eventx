import { useCallback, useState } from "react";
import { confirmPaidOrder } from "../lib/checkout";
import { supabase } from "../lib/supabase";

const ORDER_SELECT_WITH_QR = `
  id,
  status,
  created_at,
  quantity,
  unit_price,
  event:events(title, event_date_text, image_url, price),
  tickets(id, ticket_code, qr_token, is_used, used_at, created_at)
`;

const ORDER_SELECT_LEGACY = `
  id,
  status,
  created_at,
  quantity,
  unit_price,
  event:events(title, event_date_text, image_url, price),
  tickets(id, ticket_code, created_at)
`;

const isMissingTicketQrColumnsError = (error) => {
  const message = String(error?.message || "").toLowerCase();
  return (
    error?.code === "42703" ||
    message.includes("qr_token") ||
    message.includes("is_used") ||
    message.includes("used_at")
  );
};

const normalizeOrders = (orders) =>
  (orders || []).map((order) => ({
    ...order,
    tickets: (order.tickets || []).map((ticket) => ({
      qr_token: null,
      is_used: false,
      used_at: null,
      ...ticket,
    })),
  }));

export const useTickets = ({ session }) => {
  const [isTicketsModalOpen, setIsTicketsModalOpen] = useState(false);
  const [isTicketsLoading, setIsTicketsLoading] = useState(false);
  const [ticketsError, setTicketsError] = useState("");
  const [paidOrders, setPaidOrders] = useState([]);

  const resetTickets = useCallback(() => {
    setPaidOrders([]);
    setTicketsError("");
    setIsTicketsLoading(false);
    setIsTicketsModalOpen(false);
  }, []);

  const reconcilePendingOrders = useCallback(async () => {
    if (!session?.user || !session?.access_token) {
      return;
    }

    const { data: recentOrders, error } = await supabase
      .from("orders")
      .select("id, status, created_at")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    if (error || !recentOrders?.length) {
      return;
    }

    const pendingOrders = recentOrders.filter((order) => order.status === "pending");
    if (!pendingOrders.length) {
      return;
    }

    await Promise.allSettled(
      pendingOrders.map((order) =>
        confirmPaidOrder({
          orderId: order.id,
          accessToken: session.access_token,
        }),
      ),
    );
  }, [session]);

  const fetchPaidOrders = useCallback(async () => {
    if (!session?.user) {
      setPaidOrders([]);
      return [];
    }

    setIsTicketsLoading(true);
    setTicketsError("");

    await reconcilePendingOrders();

    let { data, error } = await supabase
      .from("orders")
      .select(ORDER_SELECT_WITH_QR)
      .in("status", ["paid", "pending"])
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error && isMissingTicketQrColumnsError(error)) {
      const legacyResult = await supabase
        .from("orders")
        .select(ORDER_SELECT_LEGACY)
        .in("status", ["paid", "pending"])
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      data = legacyResult.data;
      error = legacyResult.error;
    }

    if (error) {
      setTicketsError(error.message || "Unable to load tickets.");
      setIsTicketsLoading(false);
      return [];
    }

    const orders = normalizeOrders(data).filter((order) => {
      const hasTickets = Array.isArray(order?.tickets) && order.tickets.length > 0;
      return order?.status === "paid" || hasTickets;
    });
    setPaidOrders(orders);
    setIsTicketsLoading(false);
    return orders;
  }, [reconcilePendingOrders, session]);

  const openTicketsModal = useCallback(async () => {
    setIsTicketsModalOpen(true);
    await fetchPaidOrders();
  }, [fetchPaidOrders]);

  const closeTicketsModal = useCallback(() => {
    setIsTicketsModalOpen(false);
  }, []);

  return {
    isTicketsModalOpen,
    isTicketsLoading,
    ticketsError,
    paidOrders,
    resetTickets,
    fetchPaidOrders,
    openTicketsModal,
    closeTicketsModal,
  };
};
