const createTicketsHtml = (order) => {
  const event = order?.event || {};
  const tickets = order?.tickets || [];

  const cards = tickets
    .map(
      (ticket, index) => `
      <div class="ticket-card">
        <img class="event-image" src="${event.image_url || ""}" alt="${event.title || "Event"}" />
        <div class="ticket-content">
          <h2>${event.title || "Event"}</h2>
          <p><strong>Date:</strong> ${event.event_date_text || "TBA"}</p>
          <p><strong>Ticket:</strong> ${index + 1} / ${tickets.length}</p>
          <p class="ticket-code">${ticket.ticket_code || ""}</p>
        </div>
      </div>
    `,
    )
    .join("");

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
        </style>
      </head>
      <body>
        ${cards}
      </body>
    </html>
  `;
};

export const downloadTicketsForOrder = (order) => {
  const html = createTicketsHtml(order);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const safeName = (order?.event?.title || "event").replace(/[^a-z0-9]/gi, "_");

  anchor.href = url;
  anchor.download = `Fungate_Tickets_${safeName}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};

export const orderHasDownloadableTickets = (order) => {
  return order?.status === "paid" && Array.isArray(order?.tickets) && order.tickets.length > 0;
};
