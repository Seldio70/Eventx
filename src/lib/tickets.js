import QRCode from "qrcode";

const isJamesEvent = (title) => /james/i.test(String(title || ""));

const resolveTicketTypeLabel = (order) => {
  const eventTitle = order?.event?.title || "";
  const basePrice = Number(order?.event?.price || 0);
  const paidUnitPrice = Number(order?.unit_price || 0);

  if (!isJamesEvent(eventTitle) || !Number.isFinite(basePrice) || !Number.isFinite(paidUnitPrice)) {
    return "Entry Ticket Fan-Zone";
  }

  const delta = Number((paidUnitPrice - basePrice).toFixed(2));

  if (Math.abs(delta - 1200) < 0.01) return "Deluxe Sofa with 3 Bottle Service";
  if (Math.abs(delta - 900) < 0.01) return "Sofa with 2 Bottles";
  if (Math.abs(delta - 350) < 0.01) return "Only Bottle Service";
  if (Math.abs(delta - 240) < 0.01) return "VIP Table with Bottle Service";
  if (Math.abs(delta - 70) < 0.01) return "Backstage Ticket";
  return "Entry Ticket Fan-Zone";
};

const createTicketsHtml = async (order) => {
  const event = order?.event || {};
  const tickets = order?.tickets || [];
  const ticketTypeLabel = resolveTicketTypeLabel(order);

  const cards = await Promise.all(
    tickets.map(async (ticket, index) => {
      const qrDataUrl = ticket?.qr_token
        ? await QRCode.toDataURL(ticket.qr_token, {
            margin: 1,
            width: 180,
          })
        : "";

      const ticketStatus = ticket?.is_used ? "USED" : "ACTIVE";
      const usedAtText = ticket?.used_at
        ? `<p><strong>Used At:</strong> ${new Date(ticket.used_at).toLocaleString()}</p>`
        : "";

      const qrMarkup = qrDataUrl
        ? `<img class="qr-image" src="${qrDataUrl}" alt="Ticket QR" />`
        : `<p class="qr-missing">QR not available for this ticket.</p>`;

      return `
      <div class="ticket-card">
        <img class="event-image" src="${event.image_url || ""}" alt="${event.title || "Event"}" />
        <div class="ticket-content">
          <h2>${event.title || "Event"}</h2>
          <p><strong>Date:</strong> ${event.event_date_text || "TBA"}</p>
          <p><strong>Type:</strong> ${ticketTypeLabel}</p>
          <p><strong>Ticket:</strong> ${index + 1} / ${tickets.length}</p>
          <p><strong>Status:</strong> ${ticketStatus}</p>
          ${usedAtText}
          <p class="ticket-code">${ticket.ticket_code || ""}</p>
          <div class="qr-wrap">
            ${qrMarkup}
          </div>
        </div>
      </div>
    `;
    }),
  );

  return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${event.title || "Ticket"}</title>
        <style>
          body {
            margin: 0;
            padding: 24px;
            background: #0a0a0a;
            color: #ffffff;
            font-family: Arial, sans-serif;
          }
          .ticket-card {
            border: 1px solid #2b2b2b;
            border-radius: 16px;
            overflow: hidden;
            max-width: 640px;
            margin: 0 auto 20px auto;
            background: #111111;
          }
          .event-image {
            width: 100%;
            height: 320px;
            object-fit: cover;
            display: block;
          }
          .ticket-content {
            padding: 20px;
          }
          h2 {
            margin: 0 0 10px 0;
            font-size: 24px;
          }
          p {
            margin: 6px 0;
            color: #d4d4d4;
            font-size: 15px;
          }
          .ticket-code {
            color: #8ab4ff;
            font-family: monospace;
            letter-spacing: 1px;
            margin-top: 14px;
          }
          .qr-wrap {
            margin-top: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #0f0f0f;
            border: 1px solid #2b2b2b;
            border-radius: 12px;
            padding: 10px;
          }
          .qr-image {
            width: 180px;
            height: 180px;
            border-radius: 10px;
            background: #ffffff;
            padding: 6px;
          }
          .qr-missing {
            color: #9ca3af;
            font-size: 13px;
            margin: 0;
          }
        </style>
      </head>
      <body>
        ${cards.join("")}
      </body>
    </html>
  `;
};

export const downloadTicketsForOrder = async (order) => {
  try {
    const html = await createTicketsHtml(order);
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = (order?.event?.title || "event").replace(/[^a-z0-9]/gi, "_");

    anchor.href = url;
    anchor.download = `Fungate_Tickets_${safeName}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1500);
  } catch (error) {
    console.error("downloadTicketsForOrder error", error);
  }
};

export const orderHasDownloadableTickets = (order) => {
  const status = String(order?.status || "").toLowerCase();
  if (status === "failed" || status === "cancelled" || status === "refunded") {
    return false;
  }

  return Array.isArray(order?.tickets) && order.tickets.length > 0;
};
