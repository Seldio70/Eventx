import { useCallback, useState } from "react";
import { confirmPaidOrder } from "../lib/checkout";
import { supabase } from "../lib/supabase";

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

    const { data, error } = await supabase
      .from("orders")
      .select(
        `
          id,
          status,
          created_at,
          quantity,
          event:events(title, event_date_text, image_url),
          tickets(id, ticket_code, created_at)
        `,
      )
      .eq("status", "paid")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setTicketsError(error.message || "Unable to load tickets.");
      setIsTicketsLoading(false);
      return [];
    }

    const orders = data || [];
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
