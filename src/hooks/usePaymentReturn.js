import { useCallback, useEffect, useState } from "react";
import { confirmPaidOrder } from "../lib/checkout";
import { supabase } from "../lib/supabase";
import { downloadTicketsForOrder, orderHasDownloadableTickets } from "../lib/tickets";

const loadOrderWithTickets = async (orderId) => {
  const { data, error } = await supabase
    .from("orders")
    .select(
      `
        id,
        status,
        quantity,
        event:events(title, event_date_text, image_url),
        tickets(id, ticket_code, created_at)
      `,
    )
    .eq("id", orderId)
    .single();

  if (error) {
    return null;
  }

  return data;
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
    const orderId = params.get("order_id");

    if (paymentStatus === "failed") {
      setPaymentNotice({
        tone: "error",
        message: "Payment failed. Please try again.",
      });
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }

    if (paymentStatus !== "success" || !orderId || !session?.user || !session?.access_token) {
      return;
    }

    let isCancelled = false;

    const run = async () => {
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
