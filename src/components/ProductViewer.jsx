import { useState } from "react";

const events = [
  {
    title: "CHRIS GREY",
    image: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&h=600&fit=crop",
    location: "Santeria Toscana 31 - MILAN",
    date: "Thursday, May 21, 2026",
    price: 45.00
  },
  {
    title: "RENATO ZERO - L'ORAZERO TOUR 2026",
    image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&h=600&fit=crop",
    location: "Various Venues",
    date: "January 24 - April 16, 2026",
    price: 65.00
  },
  {
    title: "BRUNO MARS - THE ROMANTIC TOUR",
    image: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&h=600&fit=crop",
    location: "San Siro Stadium - MILAN",
    date: "Tuesday, July 14, 2026",
    price: 120.00
  },
  {
    title: "ROMEO SANTOS / PRINCE ROYCE",
    image: "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&h=600&fit=crop",
    location: "Fiera Milano Live - RHO",
    date: "July 9 - 10, 2026",
    price: 85.00
  },
];

// QR Code Generator Component
const QRCode = ({ text }) => {
  return (
    <div className="w-32 h-32 bg-white p-2 rounded-lg">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <rect width="100" height="100" fill="white"/>
        {/* Simple QR-like pattern */}
        <rect x="10" y="10" width="30" height="30" fill="black"/>
        <rect x="60" y="10" width="30" height="30" fill="black"/>
        <rect x="10" y="60" width="30" height="30" fill="black"/>
        <rect x="15" y="15" width="20" height="20" fill="white"/>
        <rect x="65" y="15" width="20" height="20" fill="white"/>
        <rect x="15" y="65" width="20" height="20" fill="white"/>
        <rect x="20" y="20" width="10" height="10" fill="black"/>
        <rect x="70" y="20" width="10" height="10" fill="black"/>
        <rect x="20" y="70" width="10" height="10" fill="black"/>
        {/* Data pattern */}
        <rect x="50" y="45" width="5" height="5" fill="black"/>
        <rect x="60" y="50" width="5" height="5" fill="black"/>
        <rect x="45" y="55" width="5" height="5" fill="black"/>
        <rect x="55" y="60" width="5" height="5" fill="black"/>
        <rect x="70" y="65" width="5" height="5" fill="black"/>
      </svg>
    </div>
  );
};

const TicketCheckout = () => {
  const [activeEvent, setActiveEvent] = useState(null);
  const [ticketCount, setTicketCount] = useState(1);
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [cardDetails, setCardDetails] = useState({
    number: "",
    name: "",
    expiry: "",
    cvv: ""
  });

  const handleEventClick = (event) => {
    setActiveEvent(event);
    setTicketCount(1);
  };

  const incrementTickets = () => {
    if (ticketCount < 10) setTicketCount(ticketCount + 1);
  };

  const decrementTickets = () => {
    if (ticketCount > 1) setTicketCount(ticketCount - 1);
  };

  const totalPrice = activeEvent ? (activeEvent.price * ticketCount).toFixed(2) : 0;

  const generateTicketID = () => {
    return `FG${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  };

  const handlePurchase = () => {
    setShowCheckout(true);
  };

  const downloadTickets = () => {
    const ticketHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { 
            font-family: Arial, sans-serif; 
            background: #000; 
            color: #fff; 
            padding: 20px;
            margin: 0;
          }
          .ticket { 
            background: #1a1a1a; 
            border: 2px solid #333;
            border-radius: 20px; 
            padding: 30px; 
            margin: 20px auto; 
            max-width: 600px;
            page-break-after: always;
          }
          .header { 
            text-align: center; 
            border-bottom: 2px dashed #444; 
            padding-bottom: 20px;
            margin-bottom: 20px;
          }
          .logo { 
            font-size: 32px; 
            font-weight: bold; 
            color: #0071e3;
            margin-bottom: 10px;
          }
          .title { 
            font-size: 24px; 
            font-weight: bold; 
            margin: 10px 0;
          }
          .details { 
            margin: 20px 0;
            line-height: 1.8;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #333;
          }
          .label { 
            color: #86868b; 
            font-weight: 600;
          }
          .value { 
            font-weight: bold;
          }
          .qr-section { 
            text-align: center; 
            padding: 20px;
            background: #fff;
            border-radius: 15px;
            margin: 20px 0;
          }
          .ticket-id { 
            text-align: center;
            font-size: 14px;
            color: #86868b;
            margin-top: 15px;
            font-family: monospace;
            letter-spacing: 2px;
          }
          .footer {
            text-align: center;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 2px dashed #444;
            color: #86868b;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        ${Array.from({ length: ticketCount }, (_, index) => {
          const ticketID = generateTicketID();
          return `
            <div class="ticket">
              <div class="header">
                <div class="logo">FunGate</div>
                <div class="title">${activeEvent.title}</div>
              </div>
              
              <div class="details">
                <div class="detail-row">
                  <span class="label">Location</span>
                  <span class="value">${activeEvent.location}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Date</span>
                  <span class="value">${activeEvent.date}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Ticket Number</span>
                  <span class="value">${index + 1} of ${ticketCount}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Price</span>
                  <span class="value">€${activeEvent.price.toFixed(2)}</span>
                </div>
                <div class="detail-row">
                  <span class="label">Payment Method</span>
                  <span class="value">${paymentMethod === 'card' ? 'Credit Card' : 'Cash on Arrival'}</span>
                </div>
              </div>

              <div class="qr-section">
                <svg viewBox="0 0 100 100" width="150" height="150">
                  <rect width="100" height="100" fill="white"/>
                  <rect x="10" y="10" width="30" height="30" fill="black"/>
                  <rect x="60" y="10" width="30" height="30" fill="black"/>
                  <rect x="10" y="60" width="30" height="30" fill="black"/>
                  <rect x="15" y="15" width="20" height="20" fill="white"/>
                  <rect x="65" y="15" width="20" height="20" fill="white"/>
                  <rect x="15" y="65" width="20" height="20" fill="white"/>
                  <rect x="20" y="20" width="10" height="10" fill="black"/>
                  <rect x="70" y="20" width="10" height="10" fill="black"/>
                  <rect x="20" y="70" width="10" height="10" fill="black"/>
                  <rect x="50" y="45" width="5" height="5" fill="black"/>
                  <rect x="60" y="50" width="5" height="5" fill="black"/>
                  <rect x="45" y="55" width="5" height="5" fill="black"/>
                  <rect x="55" y="60" width="5" height="5" fill="black"/>
                  <rect x="70" y="65" width="5" height="5" fill="black"/>
                </svg>
              </div>

              <div class="ticket-id">TICKET ID: ${ticketID}</div>

              <div class="footer">
                <p>Please present this ticket at the venue entrance</p>
                <p>Valid for one entry only • Non-transferable</p>
              </div>
            </div>
          `;
        }).join('')}
      </body>
      </html>
    `;

    const blob = new Blob([ticketHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FunGate_Tickets_${activeEvent.title.replace(/[^a-z0-9]/gi, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setTimeout(() => {
      setShowCheckout(false);
      setActiveEvent(null);
      setPaymentMethod("card");
      setCardDetails({ number: "", name: "", expiry: "", cvv: "" });
    }, 500);
  };

  const handleCardInput = (field, value) => {
    setCardDetails({ ...cardDetails, [field]: value });
  };

  return (
    <section className="container mx-auto mt-40 px-5 2xl:px-0">
      <h2 className="text-white font-semibold text-3xl lg:text-6xl mb-10">
        Trending Right Now
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {events.map((event, i) => (
          <article
            key={i}
            onClick={() => handleEventClick(event)}
            className="cursor-pointer group"
          >
            <div className="relative overflow-hidden rounded-2xl bg-neutral-900">
              <img
                src={event.image}
                alt={event.title}
                className="w-full h-80 object-cover group-hover:scale-110 transition-all duration-500 ease-in-out"
              />
              <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-sm px-3 py-1.5 rounded-full">
                <p className="text-white text-sm font-semibold">
                  €{event.price.toFixed(2)}
                </p>
              </div>
            </div>

            <h3 className="text-white font-semibold text-base mt-4 leading-snug line-clamp-2">
              {event.title}
            </h3>
            <p className="text-gray-400 text-sm mt-2">
              📍 {event.location}
            </p>
            <p className="text-gray-400 text-sm">
              📅 {event.date}
            </p>
          </article>
        ))}
      </div>

      {/* EVENT DETAILS DIALOG */}
      {activeEvent && !showCheckout && (
        <div 
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveEvent(null)}
        >
          <div 
            className="relative bg-neutral-900 rounded-3xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveEvent(null)}
              className="absolute top-4 right-4 text-white text-3xl hover:opacity-70 transition-opacity w-10 h-10 flex items-center justify-center bg-black/50 rounded-full"
            >
              ×
            </button>

            <img
              src={activeEvent.image}
              alt={activeEvent.title}
              className="w-full h-64 object-cover rounded-2xl mb-6"
            />

            <h3 className="text-white font-semibold text-xl mb-3">
              {activeEvent.title}
            </h3>
            <p className="text-gray-400 text-sm mt-2">
              📍 {activeEvent.location}
            </p>
            <p className="text-gray-400 text-sm mb-6">
              📅 {activeEvent.date}
            </p>

            <div className="border-t border-gray-700 my-6"></div>

            <div className="flex items-center justify-between mb-6">
              <span className="text-white font-semibold text-base">
                Number of Tickets
              </span>
              <div className="flex items-center gap-4 bg-black/40 rounded-full px-4 py-2">
                <button
                  onClick={decrementTickets}
                  className="text-white text-xl font-bold w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-full transition"
                >
                  −
                </button>
                <span className="text-white font-semibold text-lg w-8 text-center">
                  {ticketCount}
                </span>
                <button
                  onClick={incrementTickets}
                  className="text-white text-xl font-bold w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-full transition"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between mb-6">
              <span className="text-gray-400 text-base">
                Price per ticket
              </span>
              <span className="text-white font-semibold text-lg">
                €{activeEvent.price.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-700">
              <span className="text-white font-semibold text-lg">
                Total Price
              </span>
              <span className="text-white font-bold text-2xl">
                €{totalPrice}
              </span>
            </div>

            <button 
              onClick={handlePurchase}
              className="w-full bg-blue-600 text-white py-3.5 rounded-full font-semibold text-base hover:bg-white hover:text-black transition-all duration-300"
            >
              Purchase Tickets
            </button>
          </div>
        </div>
      )}

      {/* CHECKOUT PAGE */}
      {showCheckout && activeEvent && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative bg-neutral-900 rounded-3xl max-w-2xl w-full p-8 my-8">
            <button
              onClick={() => setShowCheckout(false)}
              className="absolute top-4 right-4 text-white text-3xl hover:opacity-70 transition-opacity w-10 h-10 flex items-center justify-center bg-black/50 rounded-full"
            >
              ×
            </button>

            <h2 className="text-white font-bold text-2xl mb-6">Checkout</h2>

            {/* ORDER SUMMARY */}
            <div className="bg-black/40 rounded-2xl p-6 mb-6">
              <h3 className="text-white font-semibold text-lg mb-4">Order Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-gray-400">
                  <span>{activeEvent.title}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Number of Tickets</span>
                  <span className="text-white font-semibold">{ticketCount}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Price per Ticket</span>
                  <span className="text-white font-semibold">€{activeEvent.price.toFixed(2)}</span>
                </div>
                <div className="border-t border-gray-700 pt-3 flex justify-between">
                  <span className="text-white font-bold text-xl">Total</span>
                  <span className="text-white font-bold text-xl">€{totalPrice}</span>
                </div>
              </div>
            </div>

            {/* PAYMENT METHOD */}
            <div className="mb-6">
              <h3 className="text-white font-semibold text-lg mb-4">Payment Method</h3>
              <div className="flex gap-4">
                <button
                  onClick={() => setPaymentMethod("card")}
                  className={`flex-1 py-3 rounded-full font-semibold transition-all ${
                    paymentMethod === "card"
                      ? "bg-blue-600 text-white"
                      : "bg-neutral-800 text-gray-400 hover:bg-neutral-700"
                  }`}
                >
                  Credit Card
                </button>
                <button
                  onClick={() => setPaymentMethod("cash")}
                  className={`flex-1 py-3 rounded-full font-semibold transition-all ${
                    paymentMethod === "cash"
                      ? "bg-blue-600 text-white"
                      : "bg-neutral-800 text-gray-400 hover:bg-neutral-700"
                  }`}
                >
                  Cash on Arrival
                </button>
              </div>
            </div>

            {/* CARD DETAILS */}
            {paymentMethod === "card" && (
              <div className="mb-6 space-y-4">
                <h3 className="text-white font-semibold text-lg mb-4">Card Details</h3>
                
                <div>
                  <label className="text-gray-400 text-sm mb-2 block">Card Number</label>
                  <input
                    type="text"
                    placeholder="1234 5678 9012 3456"
                    maxLength="19"
                    value={cardDetails.number}
                    onChange={(e) => handleCardInput("number", e.target.value)}
                    className="w-full bg-neutral-800 text-white px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                  />
                </div>

                <div>
                  <label className="text-gray-400 text-sm mb-2 block">Cardholder Name</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={cardDetails.name}
                    onChange={(e) => handleCardInput("name", e.target.value)}
                    className="w-full bg-neutral-800 text-white px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-gray-400 text-sm mb-2 block">Expiry Date</label>
                    <input
                      type="text"
                      placeholder="MM/YY"
                      maxLength="5"
                      value={cardDetails.expiry}
                      onChange={(e) => handleCardInput("expiry", e.target.value)}
                      className="w-full bg-neutral-800 text-white px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 text-sm mb-2 block">CVV</label>
                    <input
                      type="text"
                      placeholder="123"
                      maxLength="3"
                      value={cardDetails.cvv}
                      onChange={(e) => handleCardInput("cvv", e.target.value)}
                      className="w-full bg-neutral-800 text-white px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* CASH MESSAGE */}
            {paymentMethod === "cash" && (
              <div className="mb-6 bg-yellow-600/10 border border-yellow-600/30 rounded-2xl p-4">
                <p className="text-yellow-500 text-sm">
                  You have selected to pay cash on arrival. Please present this ticket at the venue and make the payment at the entrance.
                </p>
              </div>
            )}

            {/* COMPLETE PURCHASE BUTTON */}
            <button
              onClick={downloadTickets}
              className="w-full bg-blue-600 text-white py-4 rounded-full font-bold text-lg hover:bg-white hover:text-black transition-all duration-300"
            >
              Complete Purchase & Download Tickets
            </button>

            <p className="text-gray-500 text-xs text-center mt-4">
              By completing this purchase, you agree to our terms and conditions
            </p>
          </div>
        </div>
      )}
    </section>
  );
};

export default TicketCheckout;