import { useState } from "react";
import { createPokPayOrder } from "../lib/pokpay";

const events = [
  {
    title: "JAMES HYPE",
    image: "/events/james.jpeg",
    location: "CINCO - TIRANE",
    date: "20 MARCH, 2026",
    price: 45.0,
  },
  {
    title: "RENATO ZERO - L'ORAZERO TOUR 2026",
    image:
      "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&h=600&fit=crop",
    location: "Various Venues",
    date: "January 24 - April 16, 2026",
    price: 65.0,
  },
  {
    title: "BRUNO MARS - THE ROMANTIC TOUR",
    image:
      "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&h=600&fit=crop",
    location: "San Siro Stadium - MILAN",
    date: "Tuesday, July 14, 2026",
    price: 120.0,
  },
  {
    title: "ROMEO SANTOS / PRINCE ROYCE",
    image:
      "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=800&h=600&fit=crop",
    location: "Fiera Milano Live - RHO",
    date: "July 9 - 10, 2026",
    price: 85.0,
  },
];

const formatPrice = (value, currencyCode) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const ProductViewer = () => {
  const [activeEvent, setActiveEvent] = useState(null);
  const [ticketCount, setTicketCount] = useState(1);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  const currencyCode =
    (import.meta.env.VITE_POKPAY_CURRENCY_CODE || "EUR").toUpperCase();
  const totalPrice = activeEvent
    ? Number((activeEvent.price * ticketCount).toFixed(2))
    : 0;

  const handleEventClick = (event) => {
    setActiveEvent(event);
    setTicketCount(1);
    setCheckoutError("");
    setIsRedirecting(false);
  };

  const incrementTickets = () => {
    if (ticketCount < 10) {
      setTicketCount((currentTicketCount) => currentTicketCount + 1);
    }
  };

  const decrementTickets = () => {
    if (ticketCount > 1) {
      setTicketCount((currentTicketCount) => currentTicketCount - 1);
    }
  };

  const closeEventModal = () => {
    if (isRedirecting) {
      return;
    }

    setActiveEvent(null);
    setCheckoutError("");
  };

  const handlePurchase = async () => {
    if (!activeEvent || isRedirecting) {
      return;
    }

    setCheckoutError("");
    setIsRedirecting(true);

    try {
      const { confirmUrl } = await createPokPayOrder({
        eventTitle: activeEvent.title,
        quantity: ticketCount,
        unitPrice: activeEvent.price,
        totalPrice,
        currencyCode,
      });

      window.location.assign(confirmUrl);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start PokPay checkout.";

      setCheckoutError(message);
      setIsRedirecting(false);
    }
  };

  return (
    <section className="container mx-auto mt-40 px-5 2xl:px-0">
      <h2 className="text-white font-semibold text-3xl lg:text-6xl mb-10">
        Trending Right Now
      </h2>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {events.map((event, index) => (
          <article
            key={index}
            onClick={() => handleEventClick(event)}
            className="cursor-pointer group"
          >
            <div className="relative overflow-hidden rounded-2xl bg-neutral-900">
              <img
                src={event.image}
                alt={event.title}
                className="w-full h-80 object-cover group-hover:scale-110 transition-all duration-500 ease-in-out"
              />
              <div className="absolute top-4 right-4 rounded-full bg-black/80 px-3 py-1.5 backdrop-blur-sm">
                <p className="text-white text-sm font-semibold">
                  {formatPrice(event.price, currencyCode)}
                </p>
              </div>
            </div>

            <h3 className="mt-4 text-base font-semibold leading-snug text-white line-clamp-2">
              {event.title}
            </h3>
            <p className="mt-2 text-sm text-gray-400">{event.location}</p>
            <p className="text-sm text-gray-400">{event.date}</p>
          </article>
        ))}
      </div>

      {activeEvent && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={closeEventModal}
        >
          <div
            className="relative w-full max-w-md rounded-3xl bg-neutral-900 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeEventModal}
              disabled={isRedirecting}
              className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-3xl text-white transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40"
            >
              x
            </button>

            <img
              src={activeEvent.image}
              alt={activeEvent.title}
              className="mb-6 h-64 w-full rounded-2xl object-cover"
            />

            <h3 className="mb-3 text-xl font-semibold text-white">
              {activeEvent.title}
            </h3>
            <p className="mt-2 text-sm text-gray-400">{activeEvent.location}</p>
            <p className="mb-6 text-sm text-gray-400">{activeEvent.date}</p>

            <div className="my-6 border-t border-gray-700"></div>

            <div className="mb-6 flex items-center justify-between">
              <span className="text-base font-semibold text-white">
                Number of Tickets
              </span>
              <div className="flex items-center gap-4 rounded-full bg-black/40 px-4 py-2">
                <button
                  type="button"
                  onClick={decrementTickets}
                  disabled={isRedirecting}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xl font-bold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  -
                </button>
                <span className="w-8 text-center text-lg font-semibold text-white">
                  {ticketCount}
                </span>
                <button
                  type="button"
                  onClick={incrementTickets}
                  disabled={isRedirecting}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xl font-bold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mb-6 flex items-center justify-between">
              <span className="text-base text-gray-400">Price per ticket</span>
              <span className="text-lg font-semibold text-white">
                {formatPrice(activeEvent.price, currencyCode)}
              </span>
            </div>

            <div className="mb-6 flex items-center justify-between border-b border-gray-700 pb-6">
              <span className="text-lg font-semibold text-white">
                Total Price
              </span>
              <span className="text-2xl font-bold text-white">
                {formatPrice(totalPrice, currencyCode)}
              </span>
            </div>

            {checkoutError && (
              <p className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {checkoutError}
              </p>
            )}

            <button
              type="button"
              onClick={handlePurchase}
              disabled={isRedirecting}
              className="w-full rounded-full bg-blue-600 py-3.5 text-base font-semibold text-white transition-all duration-300 hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:bg-blue-900/70 disabled:text-gray-300"
            >
              {isRedirecting ? "Redirecting to PokPay..." : "Pay on PokPay"}
            </button>

            <p className="mt-3 text-center text-xs text-gray-500">
              You will be redirected to the PokPay hosted checkout page.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProductViewer;