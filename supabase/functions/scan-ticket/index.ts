import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { verifyQrToken } from "../_shared/qr.ts";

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
    const ticketQrSecret = getRequiredEnv("TICKET_QR_SECRET");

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

    const adminId = userData.user.id;
    const { data: adminRecord, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", adminId)
      .maybeSingle();

    if (adminError || !adminRecord) {
      return jsonResponse({ message: "Forbidden" }, 403);
    }

    const payload = await request.json();
    const qrToken = String(payload?.qrToken || "").trim();
    const selectedEventId = String(payload?.eventId || "").trim();

    if (!qrToken || !selectedEventId) {
      return jsonResponse({ message: "qrToken and eventId are required." }, 400);
    }

    const decoded = await verifyQrToken(qrToken, ticketQrSecret);
    if (!decoded) {
      return jsonResponse({ ok: false, code: "INVALID_QR" }, 200);
    }

    if (decoded.eventId !== selectedEventId) {
      return jsonResponse({ ok: false, code: "EVENT_MISMATCH" }, 200);
    }

    const { data: ticket, error: ticketError } = await supabase
      .from("tickets")
      .select("id, order_id, event_id, ticket_code, qr_token, is_used, used_at")
      .eq("id", decoded.ticketId)
      .maybeSingle();

    if (ticketError || !ticket || ticket.qr_token !== qrToken) {
      return jsonResponse({ ok: false, code: "NOT_FOUND" }, 200);
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("status")
      .eq("id", ticket.order_id)
      .maybeSingle();

    if (orderError || !order || order.status !== "paid") {
      return jsonResponse({ ok: false, code: "NOT_PAID" }, 200);
    }

    if (ticket.is_used) {
      return jsonResponse({
        ok: true,
        status: "already_used",
        ticketId: ticket.id,
        ticketCode: ticket.ticket_code,
        eventId: ticket.event_id,
        usedAt: ticket.used_at,
      });
    }

    const nowIso = new Date().toISOString();
    const { data: updatedTicket, error: updateError } = await supabase
      .from("tickets")
      .update({
        is_used: true,
        used_at: nowIso,
        used_by: adminId,
      })
      .eq("id", ticket.id)
      .eq("is_used", false)
      .select("id, ticket_code, event_id, used_at")
      .maybeSingle();

    if (updateError) {
      console.error("scan-ticket update error", updateError);
      return jsonResponse({ message: "Unable to update ticket usage state." }, 500);
    }

    if (!updatedTicket) {
      const { data: reloadedTicket } = await supabase
        .from("tickets")
        .select("id, ticket_code, event_id, used_at, is_used")
        .eq("id", ticket.id)
        .maybeSingle();

      if (reloadedTicket?.is_used) {
        return jsonResponse({
          ok: true,
          status: "already_used",
          ticketId: reloadedTicket.id,
          ticketCode: reloadedTicket.ticket_code,
          eventId: reloadedTicket.event_id,
          usedAt: reloadedTicket.used_at,
        });
      }

      return jsonResponse({ message: "Unable to update ticket usage state." }, 500);
    }

    return jsonResponse({
      ok: true,
      status: "validated",
      ticketId: updatedTicket.id,
      ticketCode: updatedTicket.ticket_code,
      eventId: updatedTicket.event_id,
      usedAt: updatedTicket.used_at,
    });
  } catch (error) {
    console.error("scan-ticket error", error);
    return jsonResponse(
      {
        message: error instanceof Error ? error.message : "Internal server error",
      },
      500,
    );
  }
});
