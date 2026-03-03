import { useEffect, useMemo, useState } from "react";
import { createCheckoutSession } from "../lib/checkout";

const formatPrice = (value, currencyCode) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const DEFAULT_CURRENCY_CODE = "EUR";

const isJamesEvent = (title) => /james/i.test(String(title || ""));

const buildTicketOptions = (event) => {
  const basePrice = Number(event?.price || 0);
  if (!isJamesEvent(event?.title)) {
    return [
      {
        id: "entry",
        label: "Entry Ticket",
        price: basePrice,
      },
    ];
  }

  const safePrice = Number(basePrice.toFixed(2));
  return [
    { id: "entry", label: "Entry Ticket Fan-Zone", price: safePrice },
    { id: "vip", label: "Backstage Ticket", price: Number((safePrice + 70).toFixed(2)) },
    { id: "backstage", label: "VIP Table with Bottle Service", price: Number((safePrice + 240).toFixed(2)) },
    { id: "premium", label: "Only Bottle Service", price: Number((safePrice + 350).toFixed(2)) },
    { id: "meet_greet", label: "Sofa with 2 Bottles", price: Number((safePrice + 900).toFixed(2)) },
    { id: "all_access", label: "Deluxe Sofa with 3 Bottle Service", price: Number((safePrice + 1200).toFixed(2)) },
  ];
};

const ProductViewer = ({
  session,
  onRequireAuth,
  events,
  isEventsLoading,
  eventsErrorMessage,
}) => {
  const [activeEvent, setActiveEvent] = useState(null);
  const [ticketCount, setTicketCount] = useState(1);
  const [selectedTicketOptionId, setSelectedTicketOptionId] = useState("entry");
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  const sortedEvents = useMemo(
    () => (events || []).slice().sort((a, b) => a.listing_order - b.listing_order),
    [events],
  );

  const activeTicketOptions = useMemo(() => {
    if (!activeEvent) {
      return [];
    }

    return buildTicketOptions(activeEvent);
  }, [activeEvent]);

  const selectedTicketOption = useMemo(() => {
    if (!activeTicketOptions.length) {
      return null;
    }

    return (
      activeTicketOptions.find((option) => option.id === selectedTicketOptionId) ||
      activeTicketOptions[0]
    );
  }, [activeTicketOptions, selectedTicketOptionId]);

  const currencyCode = (
    activeEvent?.currency_code ||
    import.meta.env.VITE_POKPAY_CURRENCY_CODE ||
    DEFAULT_CURRENCY_CODE
  ).toUpperCase();
  const unitPrice = Number(selectedTicketOption?.price ?? activeEvent?.price ?? 0);
  const totalPrice = Number((unitPrice * ticketCount).toFixed(2));

  useEffect(() => {
    if (!activeEvent) {
      return;
    }

    const existingEvent = sortedEvents.find((event) => event.id === activeEvent.id);
    if (!existingEvent) {
      setActiveEvent(null);
      setCheckoutError("");
      setIsRedirecting(false);
      return;
    }

    setActiveEvent(existingEvent);
  }, [activeEvent, sortedEvents]);

  const handleEventClick = (event) => {
    setActiveEvent(event);
    setTicketCount(1);
    setSelectedTicketOptionId(buildTicketOptions(event)[0]?.id || "entry");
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

    if (!session?.access_token) {
      setCheckoutError("Please sign in to continue.");
      if (onRequireAuth) {
        onRequireAuth();
      }
      return;
    }

    setCheckoutError("");
    setIsRedirecting(true);

    try {
      const resolvedEventId = String(activeEvent?.id || activeEvent?.event_id || "").trim();
      if (!resolvedEventId) {
        throw new Error("Selected event is missing ID. Please refresh and try again.");
      }

      const { confirmUrl, orderId } = await createCheckoutSession({
        eventId: resolvedEventId,
        quantity: ticketCount,
        ticketOptionId: selectedTicketOption?.id || "entry",
        accessToken: session.access_token,
      });

      if (orderId) {
        window.sessionStorage.setItem("fungate_last_checkout_order_id", String(orderId));
      }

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
      <h2 className="text-gray-900 font-semibold text-3xl lg:text-6xl mb-10">
        Trending Right Now
      </h2>

      {isEventsLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <article key={`event-loading-${index}`} className="animate-pulse">
              <div className="h-80 rounded-2xl bg-white" />
              <div className="mt-4 h-5 rounded bg-white" />
              <div className="mt-2 h-4 w-2/3 rounded bg-white" />
              <div className="mt-2 h-4 w-1/2 rounded bg-white" />
            </article>
          ))}
        </div>
      ) : eventsErrorMessage ? (
        <p className="rounded-2xl border border-red-500/40 bg-red-500/10 px-5 py-4 text-red-700">
          {eventsErrorMessage}
        </p>
      ) : sortedEvents.length === 0 ? (
        <p className="rounded-2xl border border-gray-200 bg-white px-5 py-4 text-gray-600">
          No active events available.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {sortedEvents.map((event) => (
            <article
              key={event.id}
              onClick={() => handleEventClick(event)}
              className="cursor-pointer group"
            >
              <div className="relative overflow-hidden rounded-2xl bg-white">
                <img
                  src={event.image_url}
                  alt={event.title}
                  className="w-full h-80 object-cover group-hover:scale-110 transition-all duration-500 ease-in-out"
                />
                <div className="absolute top-4 right-4 rounded-full bg-white/85 px-3 py-1.5 backdrop-blur-sm">
                  <p className="text-gray-900 text-sm font-semibold">
                    {formatPrice(event.price, (event.currency_code || currencyCode).toUpperCase())}
                  </p>
                </div>
              </div>

              <h3 className="mt-4 text-base font-semibold leading-snug text-gray-900 line-clamp-2">
                {event.title}
              </h3>
              <p className="mt-2 text-sm text-gray-600">{event.location}</p>
              <p className="text-sm text-gray-600">{event.event_date_text}</p>
            </article>
          ))}
        </div>
      )}

      {activeEvent && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white/85 p-4 backdrop-blur-sm"
          onClick={closeEventModal}
        >
          <div
            className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeEventModal}
              disabled={isRedirecting}
              className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-3xl text-gray-900 transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40"
            >
              x
            </button>

            <img
              src={activeEvent.image_url}
              alt={activeEvent.title}
              className="mb-6 h-64 w-full rounded-2xl object-cover"
            />

            <h3 className="mb-3 text-xl font-semibold text-gray-900">
              {activeEvent.title}
            </h3>
            <p className="mt-2 text-sm text-gray-600">{activeEvent.location}</p>
            <p className="mb-6 text-sm text-gray-600">{activeEvent.event_date_text}</p>

            <div className="my-6 border-t border-gray-200"></div>

            <div className="mb-6">
              <label className="mb-2 block text-base font-semibold text-gray-900">
                Ticket Type
              </label>
              <select
                value={selectedTicketOption?.id || "entry"}
                onChange={(event) => setSelectedTicketOptionId(event.target.value)}
                disabled={isRedirecting}
                className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-900 outline-none ring-1 ring-gray-300 transition focus:ring-2 focus:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {activeTicketOptions.map((option) => (
                  <option key={option.id} value={option.id} className="bg-white text-gray-900">
                    {option.label} - {formatPrice(option.price, currencyCode)}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-6 flex items-center justify-between">
              <span className="text-base font-semibold text-gray-900">
                Number of Tickets
              </span>
              <div className="flex items-center gap-4 rounded-full bg-gray-100 px-4 py-2">
                <button
                  type="button"
                  onClick={decrementTickets}
                  disabled={isRedirecting}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xl font-bold text-gray-900 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  -
                </button>
                <span className="w-8 text-center text-lg font-semibold text-gray-900">
                  {ticketCount}
                </span>
                <button
                  type="button"
                  onClick={incrementTickets}
                  disabled={isRedirecting}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xl font-bold text-gray-900 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mb-6 flex items-center justify-between">
              <span className="text-base text-gray-600">Price per ticket</span>
              <span className="text-lg font-semibold text-gray-900">
                {formatPrice(unitPrice, currencyCode)}
              </span>
            </div>

            <div className="mb-6 flex items-center justify-between border-b border-gray-200 pb-6">
              <span className="text-lg font-semibold text-gray-900">
                Total Price
              </span>
              <span className="text-2xl font-bold text-gray-900">
                {formatPrice(totalPrice, currencyCode)}
              </span>
            </div>

            {checkoutError && (
              <p className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700">
                {checkoutError}
              </p>
            )}

            <button
              type="button"
              onClick={handlePurchase}
              disabled={isRedirecting}
              className="w-full rounded-full bg-blue-600 py-3.5 text-base font-semibold text-white transition-all duration-300 hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:bg-blue-900/70 disabled:text-gray-700"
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


