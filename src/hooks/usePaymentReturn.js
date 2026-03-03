import { useCallback, useEffect, useState } from "react";
import { confirmPaidOrder } from "../lib/checkout";
import { supabase } from "../lib/supabase";
import { downloadTicketsForOrder, orderHasDownloadableTickets } from "../lib/tickets";

const ORDER_WITH_QR_SELECT = `
  id,
  status,
  quantity,
  unit_price,
  event:events(title, event_date_text, image_url, price),
  tickets(id, ticket_code, qr_token, is_used, used_at, created_at)
`;

const ORDER_LEGACY_SELECT = `
  id,
  status,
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

const normalizeOrder = (order) => {
  if (!order) {
    return null;
  }

  return {
    ...order,
    tickets: (order.tickets || []).map((ticket) => ({
      qr_token: null,
      is_used: false,
      used_at: null,
      ...ticket,
    })),
  };
};

const loadOrderWithTickets = async (orderId) => {
  if (!orderId || orderId === "null" || orderId === "undefined") {
    return null;
  }

  let { data, error } = await supabase
    .from("orders")
    .select(ORDER_WITH_QR_SELECT)
    .eq("id", orderId)
    .single();

  if (error && isMissingTicketQrColumnsError(error)) {
    const legacyResult = await supabase
      .from("orders")
      .select(ORDER_LEGACY_SELECT)
      .eq("id", orderId)
      .single();

    data = legacyResult.data;
    error = legacyResult.error;
  }

  if (error) {
    return null;
  }

  return normalizeOrder(data);
};

export const usePaymentReturn = ({ session, fetchPaidOrders }) => {
  const [paymentNotice, setPaymentNotice] = useState(null);

  const closePaymentNotice = useCallback(() => {
    setPaymentNotice(null);
  }, []);

  useEffect(() => {
    if (!paymentNotice) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setPaymentNotice(null);
    }, 8000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [paymentNotice]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment");
    const rawOrderId = params.get("order_id") || params.get("orderId");
    const fallbackOrderId = window.sessionStorage.getItem("fungate_last_checkout_order_id");
    const initialOrderId = String(rawOrderId || fallbackOrderId || "").trim();
    const hasValidOrderId = Boolean(
      initialOrderId && initialOrderId !== "null" && initialOrderId !== "undefined",
    );

    if (paymentStatus === "failed") {
      setPaymentNotice({
        tone: "error",
        message: "Payment failed. Please try again.",
      });
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }

    if (paymentStatus !== "success" || !session?.user || !session?.access_token) {
      return;
    }

    let isCancelled = false;

    const run = async () => {
      let orderId = initialOrderId;

      if (!hasValidOrderId) {
        const { data: recentOrders } = await supabase
          .from("orders")
          .select("id, status, created_at")
          .eq("user_id", session.user.id)
          .in("status", ["pending", "paid"])
          .order("created_at", { ascending: false })
          .limit(5);

        orderId = String(recentOrders?.[0]?.id || "").trim();
      }

      const hasRecoveredOrderId = Boolean(orderId && orderId !== "null" && orderId !== "undefined");
      if (!hasRecoveredOrderId) {
        setPaymentNotice({
          tone: "warning",
          message: "Payment return is missing order id. Open Tickets to sync recent orders.",
        });
        void fetchPaidOrders();
        window.history.replaceState({}, "", window.location.pathname);
        return;
      }

      const downloadMarker = `fungate_order_downloaded_${orderId}`;

      for (let attempt = 0; attempt < 20; attempt += 1) {
        if (isCancelled) {
          return;
        }

        let order = null;

        try {
          const response = await confirmPaidOrder({
            orderId,
            accessToken: session.access_token,
          });
          order = response?.order || null;
        } catch {
          order = null;
        }

        if (!order) {
          order = await loadOrderWithTickets(orderId);
        }

        if (order && orderHasDownloadableTickets(order)) {
          if (!window.sessionStorage.getItem(downloadMarker)) {
            downloadTicketsForOrder(order);
            window.sessionStorage.setItem(downloadMarker, "1");
          }
          window.sessionStorage.removeItem("fungate_last_checkout_order_id");

          setPaymentNotice({
            tone: "success",
            message: "Payment confirmed. Ticket downloaded.",
          });
          await fetchPaidOrders();
          window.history.replaceState({}, "", window.location.pathname);
          return;
        }

        await new Promise((resolve) => {
          window.setTimeout(resolve, 2000);
        });
      }

      setPaymentNotice({
        tone: "warning",
        message: "Payment received. Ticket will appear in Tickets once confirmed.",
      });
      await fetchPaidOrders();
      window.history.replaceState({}, "", window.location.pathname);
    };

    run();

    return () => {
      isCancelled = true;
    };
  }, [fetchPaidOrders, session]);

  return {
    paymentNotice,
    closePaymentNotice,
  };
};
