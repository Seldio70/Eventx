import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-client-session-id",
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

const resolveWebhookUrl = () => {
  const explicitWebhookUrl = Deno.env.get("POKPAY_WEBHOOK_URL");
  const supabaseUrl = getRequiredEnv("SUPABASE_URL");
  const webhookToken = Deno.env.get("POKPAY_WEBHOOK_TOKEN");

  const baseWebhookUrl = explicitWebhookUrl || `${supabaseUrl}/functions/v1/pokpay-webhook`;

  if (!webhookToken) {
    return baseWebhookUrl;
  }

  const separator = baseWebhookUrl.includes("?") ? "&" : "?";

  return `${baseWebhookUrl}${separator}token=${encodeURIComponent(webhookToken)}`;
};

const withCheckoutParams = (inputUrl: string, paymentStatus: "success" | "failed", orderId: string) => {
  const parsed = new URL(inputUrl);
  parsed.searchParams.set("payment", paymentStatus);
  parsed.searchParams.set("order_id", orderId);
  return parsed.toString();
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

    const pokpayBaseUrl = Deno.env.get("POKPAY_BASE_URL") || "https://api-staging.pokpay.io";
    const pokpayKeyId = getRequiredEnv("POKPAY_KEY_ID");
    const pokpayKeySecret = getRequiredEnv("POKPAY_KEY_SECRET");
    const pokpayMerchantId = getRequiredEnv("POKPAY_MERCHANT_ID");
    const currencyCode = (Deno.env.get("POKPAY_CURRENCY_CODE") || "EUR").toUpperCase();

    const redirectUrl = Deno.env.get("POKPAY_REDIRECT_URL") || "http://localhost:5173/?payment=success";
    const failRedirectUrl =
      Deno.env.get("POKPAY_FAIL_REDIRECT_URL") || "http://localhost:5173/?payment=failed";
    const deeplink = Deno.env.get("POKPAY_DEEPLINK") || "pokpay://checkout";
    const webhookUrl = resolveWebhookUrl();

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

    const eventId = String(payload?.eventId ?? payload?.event_id ?? "").trim();
    const quantityRaw = payload?.quantity;
    const quantity = Number(quantityRaw);

    if (!eventId) {
      return jsonResponse({ message: "eventId is required" }, 400);
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return jsonResponse({ message: "quantity must be an integer between 1 and 10" }, 400);
    }

    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("id, title, price, currency_code, is_active")
      .eq("id", eventId)
      .single();

    if (eventError || !event) {
      return jsonResponse({ message: "Event not found" }, 404);
    }

    if (!event.is_active) {
      return jsonResponse({ message: "Event is not active" }, 400);
    }

    const unitPrice = Number(event.price);
    const totalAmount = Number((unitPrice * quantity).toFixed(2));

    const clientSessionId = request.headers.get("x-client-session-id");
    const merchantReference = `fg_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

    const { data: createdOrder, error: createOrderDbError } = await supabase
      .from("orders")
      .insert({
        event_id: event.id,
        user_id: userData.user.id,
        client_session_id: clientSessionId,
        quantity,
        unit_price: unitPrice,
        total_amount: totalAmount,
        currency_code: event.currency_code || currencyCode,
        status: "pending",
        merchant_reference: merchantReference,
      })
      .select("id")
      .single();

    if (createOrderDbError || !createdOrder) {
      console.error("order insert failed", createOrderDbError);
      return jsonResponse({ message: "Failed to create local order" }, 500);
    }

    const checkoutRedirectUrl = withCheckoutParams(redirectUrl, "success", createdOrder.id);
    const checkoutFailRedirectUrl = withCheckoutParams(failRedirectUrl, "failed", createdOrder.id);

    const loginResponse = await fetch(`${pokpayBaseUrl}/auth/sdk/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        keyId: pokpayKeyId,
        keySecret: pokpayKeySecret,
      }),
    });

    const loginBody = await parseJsonSafely(loginResponse);

    if (!loginResponse.ok) {
      await supabase
        .from("orders")
        .update({
          status: "failed",
          last_webhook_payload: loginBody,
        })
        .eq("id", createdOrder.id);

      return jsonResponse(
        {
          message: "PokPay login failed",
          details: loginBody?.message || null,
        },
        502,
      );
    }

    const pokpayAccessToken = loginBody?.data?.accessToken;

    if (!pokpayAccessToken) {
      return jsonResponse({ message: "PokPay access token missing" }, 502);
    }

    const orderPayload = {
      amount: totalAmount,
      currencyCode: event.currency_code || currencyCode,
      autoCapture: true,
      shippingCost: 0,
      webhookUrl,
      redirectUrl: checkoutRedirectUrl,
      failRedirectUrl: checkoutFailRedirectUrl,
      deeplink,
      description: `${event.title} tickets`,
      merchantCustomReference: merchantReference,
      products: [
        {
          name: event.title,
          quantity,
          price: unitPrice,
        },
      ],
    };

    const createOrderResponse = await fetch(
      `${pokpayBaseUrl}/merchants/${pokpayMerchantId}/sdk-orders`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${pokpayAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderPayload),
      },
    );

    const createOrderBody = await parseJsonSafely(createOrderResponse);

    if (!createOrderResponse.ok) {
      await supabase
        .from("orders")
        .update({
          status: "failed",
          last_webhook_payload: createOrderBody,
        })
        .eq("id", createdOrder.id);

      return jsonResponse(
        {
          message: "PokPay order creation failed",
          details: createOrderBody?.message || null,
        },
        502,
      );
    }

    const sdkOrder = createOrderBody?.data?.sdkOrder;
    const confirmUrl = sdkOrder?._self?.confirmUrl;

    if (!confirmUrl) {
      return jsonResponse({ message: "PokPay confirm URL missing" }, 502);
    }

    const { error: persistSdkOrderError } = await supabase
      .from("orders")
      .update({
        pokpay_sdk_order_id: sdkOrder?.id || null,
        pokpay_transaction_id: sdkOrder?.transactionId || null,
        status: sdkOrder?.isCompleted ? "paid" : "pending",
      })
      .eq("id", createdOrder.id);

    if (persistSdkOrderError) {
      console.error("failed to persist sdk order mapping", persistSdkOrderError);
      return jsonResponse(
        {
          message: "Failed to persist PokPay order mapping",
          details: persistSdkOrderError.message,
        },
        500,
      );
    }

    return jsonResponse({
      confirmUrl,
      orderId: createdOrder.id,
    });
  } catch (error) {
    console.error("create-checkout error", error);
    return jsonResponse(
      {
        message: error instanceof Error ? error.message : "Internal server error",
      },
      500,
    );
  }
});
