import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createQrToken } from "../_shared/qr.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-token",
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

const getRequiredEnv = (name: string) => {
  const value = Deno.env.get(name);

  if (!value) {
    throw new Error(`Missing env var: ${name}`);
  }

  return value;
};

const isMissingTicketQrColumnsError = (error: { message?: string; code?: string } | null) => {
  const message = String(error?.message || "").toLowerCase();
  return (
    error?.code === "42703" ||
    message.includes("qr_token") ||
    message.includes("is_used") ||
    message.includes("used_at") ||
    message.includes("used_by")
  );
};

const hasStatusWord = (value: unknown, words: string[]) => {
  const normalized = String(value || "").toLowerCase();
  return words.some((word) => normalized.includes(word));
};

const resolveStatus = (payload: Record<string, unknown>, sdkOrder: Record<string, unknown> | null) => {
  const eventTypeRaw = payload?.event || payload?.type;
  const eventType = typeof eventTypeRaw === "string" ? eventTypeRaw.toLowerCase() : "";
  const statusHint =
    sdkOrder?.status ||
    sdkOrder?.paymentStatus ||
    sdkOrder?.orderStatus ||
    sdkOrder?.transactionStatus ||
    sdkOrder?.state ||
    payload?.status ||
    payload?.paymentStatus ||
    payload?.orderStatus ||
    payload?.transactionStatus ||
    payload?.state;

  const isCompleted =
    Boolean((sdkOrder?.isCompleted as boolean) ?? payload?.isCompleted) ||
    hasStatusWord(statusHint, ["paid", "success", "completed", "captured", "settled"]);
  const isRefunded =
    Boolean((sdkOrder?.isRefunded as boolean) ?? payload?.isRefunded) ||
    hasStatusWord(statusHint, ["refund"]);
  const isCancelled =
    Boolean(payload?.isCancelled ?? payload?.cancelled ?? sdkOrder?.isCancelled) ||
    hasStatusWord(statusHint, ["cancel", "void"]);
  const isFailed =
    eventType.includes("fail") ||
    eventType.includes("error") ||
    eventType.includes("declin") ||
    hasStatusWord(statusHint, ["fail", "declin", "error", "reject"]);

  if (isRefunded) return "refunded";
  if (isCompleted) return "paid";
  if (isCancelled) return "cancelled";
  if (isFailed) return "failed";
  return "pending";
};

serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ message: "Method not allowed" }, 405);
  }

  try {
    const webhookToken = Deno.env.get("POKPAY_WEBHOOK_TOKEN");
    if (webhookToken) {
      const urlToken = new URL(request.url).searchParams.get("token");
      const headerToken = request.headers.get("x-webhook-token");
      const providedToken = urlToken || headerToken;

      if (providedToken !== webhookToken) {
        return jsonResponse({ message: "Unauthorized webhook" }, 401);
      }
    }

    const payload = (await request.json()) as Record<string, unknown>;
    const sdkOrder =
      (payload?.data as Record<string, unknown> | undefined)?.sdkOrder as
        | Record<string, unknown>
        | undefined;

    const sdkOrderId =
      (sdkOrder?.id as string | undefined) ||
      (payload?.sdkOrderId as string | undefined) ||
      ((payload?.data as Record<string, unknown> | undefined)?.sdkOrderId as string | undefined);

    if (!sdkOrderId) {
      return jsonResponse({ message: "Missing sdkOrderId in webhook payload" }, 400);
    }

    const supabaseUrl = getRequiredEnv("SUPABASE_URL");
    const serviceRoleKey = getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY");
    const ticketQrSecret = getRequiredEnv("TICKET_QR_SECRET");

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, quantity, event_id")
      .eq("pokpay_sdk_order_id", sdkOrderId)
      .single();

    if (orderError || !order) {
      return jsonResponse({ message: "Order not found for this sdkOrderId" }, 404);
    }

    const status = resolveStatus(payload, sdkOrder || null);

    await supabase
      .from("orders")
      .update({
        status,
        pokpay_transaction_id:
          (sdkOrder?.transactionId as string | undefined) ||
          ((payload?.data as Record<string, unknown> | undefined)?.transactionId as string | undefined) ||
          null,
        last_webhook_payload: payload,
      })
      .eq("id", order.id);

    if (status === "paid") {
      const { count: existingTicketsCount } = await supabase
        .from("tickets")
        .select("id", { head: true, count: "exact" })
        .eq("order_id", order.id);

      if (!existingTicketsCount || existingTicketsCount === 0) {
        const ticketsToInsert = await Promise.all(
          Array.from({ length: order.quantity }, async (_, index) => {
            const ticketId = crypto.randomUUID();
            return {
              id: ticketId,
              order_id: order.id,
              event_id: order.event_id,
              ticket_code: `FG-${sdkOrderId.slice(0, 8).toUpperCase()}-${index + 1}-${crypto
                .randomUUID()
                .slice(0, 6)
                .toUpperCase()}`,
              qr_token: await createQrToken(ticketId, order.event_id, ticketQrSecret),
              is_used: false,
              used_at: null,
              used_by: null,
            };
          }),
        );

        const { error: insertError } = await supabase.from("tickets").insert(ticketsToInsert);
        if (insertError) {
          if (!isMissingTicketQrColumnsError(insertError)) {
            console.error("tickets insert error", insertError);
          } else {
            const legacyTicketsToInsert = Array.from({ length: order.quantity }, (_, index) => ({
              order_id: order.id,
              event_id: order.event_id,
              ticket_code: `FG-${sdkOrderId.slice(0, 8).toUpperCase()}-${index + 1}-${crypto
                .randomUUID()
                .slice(0, 6)
                .toUpperCase()}`,
            }));

            const { error: legacyInsertError } = await supabase
              .from("tickets")
              .insert(legacyTicketsToInsert);

            if (legacyInsertError) {
              console.error("legacy tickets insert error", legacyInsertError);
            }
          }
        }
      }
    }

    return jsonResponse({ success: true });
  } catch (error) {
    console.error("pokpay-webhook error", error);
    return jsonResponse(
      { message: error instanceof Error ? error.message : "Internal server error" },
      500,
    );
  }
});
