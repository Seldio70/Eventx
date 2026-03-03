import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createQrToken } from "../_shared/qr.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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

const parseJsonSafely = async (response: Response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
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

const resolveStatus = (sdkOrder: Record<string, unknown> | null) => {
  const statusHint =
    sdkOrder?.status ||
    sdkOrder?.paymentStatus ||
    sdkOrder?.orderStatus ||
    sdkOrder?.transactionStatus ||
    sdkOrder?.state;

  const isCompleted =
    Boolean(sdkOrder?.isCompleted) ||
    hasStatusWord(statusHint, ["paid", "success", "completed", "captured", "settled"]);
  const isRefunded =
    Boolean(sdkOrder?.isRefunded) ||
    hasStatusWord(statusHint, ["refund"]);
  const isCancelled =
    Boolean(sdkOrder?.isCancelled) ||
    hasStatusWord(statusHint, ["cancel", "void"]);
  const isFailed = hasStatusWord(statusHint, ["fail", "declin", "error", "reject"]);

  if (isRefunded) return "refunded";
  if (isCompleted) return "paid";
  if (isCancelled) return "cancelled";
  if (isFailed) return "failed";
  return "pending";
};

const ensureTickets = async (
  supabase: ReturnType<typeof createClient>,
  order: { id: string; quantity: number; event_id: string },
  sdkOrderId: string,
  qrSecret: string,
) => {
  const { count, error: countError } = await supabase
    .from("tickets")
    .select("id", { head: true, count: "exact" })
    .eq("order_id", order.id);

  if (countError) {
    console.error("tickets count error", countError);
    return;
  }

  if ((count || 0) > 0) {
    return;
  }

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
        qr_token: await createQrToken(ticketId, order.event_id, qrSecret),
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
      return;
    }

    const legacyTicketsToInsert = Array.from({ length: order.quantity }, (_, index) => ({
      order_id: order.id,
      event_id: order.event_id,
      ticket_code: `FG-${sdkOrderId.slice(0, 8).toUpperCase()}-${index + 1}-${crypto
        .randomUUID()
        .slice(0, 6)
        .toUpperCase()}`,
    }));

    const { error: legacyInsertError } = await supabase.from("tickets").insert(legacyTicketsToInsert);
    if (legacyInsertError) {
      console.error("legacy tickets insert error", legacyInsertError);
    }
  }
};

serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ message: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = getRequiredEnv("SUPABASE_URL");
    const serviceRoleKey = getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const authorizationHeader = request.headers.get("authorization");
    const accessToken = authorizationHeader?.startsWith("Bearer ")
      ? authorizationHeader.replace("Bearer ", "")
      : null;

    if (!accessToken) {
      return jsonResponse({ message: "Unauthorized" }, 401);
    }

    const { data: userData, error: userError } = await supabase.auth.getUser(accessToken);
    if (userError || !userData?.user?.id) {
      return jsonResponse({ message: "Unauthorized" }, 401);
    }

    const payload = await request.json();
    const orderId = payload?.orderId;

    if (!orderId || typeof orderId !== "string") {
      return jsonResponse({ message: "orderId is required" }, 400);
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(
        "id, user_id, event_id, quantity, status, merchant_reference, pokpay_sdk_order_id, pokpay_transaction_id",
      )
      .eq("id", orderId)
      .single();

    if (orderError || !order || order.user_id !== userData.user.id) {
      return jsonResponse({ message: "Order not found" }, 404);
    }

    if (!order.pokpay_sdk_order_id) {
      return jsonResponse(
        {
          message: "Order is pending confirmation",
          orderStatus: order.status,
          merchantReference: order.merchant_reference,
        },
        200,
      );
    }

    const pokpayBaseUrl = Deno.env.get("POKPAY_BASE_URL") || "https://api-staging.pokpay.io";
    const pokpayKeyId = getRequiredEnv("POKPAY_KEY_ID");
    const pokpayKeySecret = getRequiredEnv("POKPAY_KEY_SECRET");
    const pokpayMerchantId = getRequiredEnv("POKPAY_MERCHANT_ID");
    const ticketQrSecret = getRequiredEnv("TICKET_QR_SECRET");

    const loginResponse = await fetch(`${pokpayBaseUrl}/auth/sdk/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyId: pokpayKeyId, keySecret: pokpayKeySecret }),
    });

    const loginBody = await parseJsonSafely(loginResponse);

    if (!loginResponse.ok || !loginBody?.data?.accessToken) {
      return jsonResponse({ message: "Unable to verify payment status" }, 502);
    }

    const pokpayToken = loginBody.data.accessToken;

    const retrieveResponse = await fetch(
      `${pokpayBaseUrl}/merchants/${pokpayMerchantId}/sdk-orders/${order.pokpay_sdk_order_id}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${pokpayToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const retrieveBody = await parseJsonSafely(retrieveResponse);

    if (!retrieveResponse.ok) {
      return jsonResponse({ message: "Unable to retrieve order status" }, 502);
    }

    const sdkOrder = retrieveBody?.data?.sdkOrder || null;
    const status = resolveStatus(sdkOrder);

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status,
        pokpay_transaction_id: sdkOrder?.transactionId || order.pokpay_transaction_id || null,
        last_webhook_payload: retrieveBody,
      })
      .eq("id", order.id);

    if (updateError) {
      console.error("order update error", updateError);
    }

    if (status === "paid") {
      await ensureTickets(supabase, order, order.pokpay_sdk_order_id, ticketQrSecret);
    }

    let { data: resultOrder, error: resultError } = await supabase
      .from("orders")
      .select(
        `
          id,
          status,
          quantity,
          created_at,
          event:events(title, event_date_text, image_url),
          tickets(id, ticket_code, qr_token, is_used, used_at, created_at)
        `,
      )
      .eq("id", order.id)
      .single();

    if (resultError && isMissingTicketQrColumnsError(resultError)) {
      const legacyResult = await supabase
        .from("orders")
        .select(
          `
            id,
            status,
            quantity,
            created_at,
            event:events(title, event_date_text, image_url),
            tickets(id, ticket_code, created_at)
          `,
        )
        .eq("id", order.id)
        .single();

      resultOrder = legacyResult.data;
      resultError = legacyResult.error;
    }

    if (resultError || !resultOrder) {
      return jsonResponse({ message: "Order refreshed but could not be loaded" }, 500);
    }

    return jsonResponse({ order: resultOrder });
  } catch (error) {
    console.error("confirm-order error", error);
    return jsonResponse(
      { message: error instanceof Error ? error.message : "Internal server error" },
      500,
    );
  }
});
