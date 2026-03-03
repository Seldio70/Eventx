import { downloadTicketsForOrder } from "../lib/tickets";

const TicketsModal = ({ isOpen, onClose, orders, isLoading, errorMessage }) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-white/85 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-2xl text-gray-900 transition-opacity hover:opacity-70"
        >
          x
        </button>

        <h2 className="mb-6 text-2xl font-semibold text-gray-900">My Tickets</h2>

        {isLoading && <p className="text-sm text-gray-600">Loading tickets...</p>}

        {!isLoading && !errorMessage && orders.length === 0 && (
          <p className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
            No paid tickets yet.
          </p>
        )}

        {errorMessage && (
          <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </p>
        )}

        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
            >
              <img
                src={order.event?.image_url}
                alt={order.event?.title}
                className="h-44 w-full object-cover"
              />
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-900">{order.event?.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{order.event?.event_date_text}</p>
                <p className="mt-1 text-sm text-gray-600">Tickets: {order.tickets?.length || 0}</p>
                <button
                  type="button"
                  onClick={() => downloadTicketsForOrder(order)}
                  className="mt-4 rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-white hover:text-black"
                >
                  Download Tickets
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TicketsModal;


