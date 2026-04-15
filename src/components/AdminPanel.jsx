import { useEffect, useMemo, useState } from "react";
import { useAdminEvents } from "../hooks/useAdminEvents";
import AdminTicketScanner from "./AdminTicketScanner";

const createDefaultFormState = () => ({
  title: "",
  location: "",
  event_date_text: "",
  image_url: "",
  price: "10",
  currency_code: "EUR",
  carousel_order: "0",
  listing_order: "0",
  is_active: true,
});

const toFormState = (event) => ({
  title: event.title || "",
  location: event.location || "",
  event_date_text: event.event_date_text || "",
  image_url: event.image_url || "",
  price: String(event.price ?? "10"),
  currency_code: (event.currency_code || "EUR").toUpperCase(),
  carousel_order: String(event.carousel_order ?? 0),
  listing_order: String(event.listing_order ?? 0),
  is_active: Boolean(event.is_active),
});

const AdminPanel = ({ session, onExit, onEventsChanged }) => {
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [formState, setFormState] = useState(createDefaultFormState);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const {
    events,
    isLoading,
    isSaving,
    isUploadingImage,
    errorMessage,
    successMessage,
    clearFeedback,
    createEventEntry,
    updateEventEntry,
    archiveEventEntry,
    restoreEventEntry,
    uploadImage,
  } = useAdminEvents({
    enabled: true,
    onEventsChanged,
  });

  const selectedEvent = useMemo(
    () => events.find((event) => event.id === selectedEventId) || null,
    [events, selectedEventId],
  );

  useEffect(() => {
    if (!selectedEvent) {
      return;
    }

    setFormState(toFormState(selectedEvent));
  }, [selectedEvent]);

  const isEditing = Boolean(selectedEventId);

  const handleFormChange = (field, value) => {
    setFormState((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSelectEvent = (event) => {
    clearFeedback();
    setSelectedEventId(event.id);
    setFormState(toFormState(event));
  };

  const handleCreateNew = () => {
    clearFeedback();
    setSelectedEventId(null);
    setFormState(createDefaultFormState());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      title: formState.title,
      location: formState.location,
      event_date_text: formState.event_date_text,
      image_url: formState.image_url,
      price: Number(formState.price),
      currency_code: formState.currency_code,
      carousel_order: Number(formState.carousel_order),
      listing_order: Number(formState.listing_order),
      is_active: formState.is_active,
    };

    if (isEditing) {
      await updateEventEntry(selectedEventId, payload);
      return;
    }

    const created = await createEventEntry(payload);
    if (created) {
      setFormState(createDefaultFormState());
    }
  };

  const handleImageUpload = async (inputEvent) => {
    const file = inputEvent.target.files?.[0];
    if (!file) {
      return;
    }

    const uploadedUrl = await uploadImage(file);
    if (uploadedUrl) {
      setFormState((current) => ({
        ...current,
        image_url: uploadedUrl,
      }));
    }

    inputEvent.target.value = "";
  };

  const handleArchiveOrRestore = async (eventEntry) => {
    if (eventEntry.is_active) {
      const archived = await archiveEventEntry(eventEntry.id);
      if (archived && selectedEventId === eventEntry.id) {
        setFormState((current) => ({ ...current, is_active: false }));
      }
      return;
    }

    const restored = await restoreEventEntry(eventEntry.id);
    if (restored && selectedEventId === eventEntry.id) {
      setFormState((current) => ({ ...current, is_active: true }));
    }
  };

  return (
    <section className="container mx-auto mt-32 min-h-[60vh] px-5 pb-20 2xl:px-0">
      <div className="rounded-3xl border border-gray-200 bg-white p-6 lg:p-8">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-3xl font-semibold text-gray-900">Admin Panel</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCreateNew}
              className="rounded-full border border-gray-300 bg-gray-100 px-5 py-2 text-sm font-semibold text-gray-900 transition hover:border-gray-500"
            >
              New Event
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-white hover:text-black"
            >
              Back to Website
            </button>
          </div>
        </div>

        {successMessage && (
          <p className="mb-4 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-700">
            {successMessage}
          </p>
        )}
        {errorMessage && (
          <p className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_1.4fr]">
          <aside className="rounded-2xl border border-gray-200 bg-white p-4">
            <h3 className="mb-4 text-lg font-semibold text-gray-900">Events</h3>

            {isLoading ? (
              <p className="text-sm text-gray-600">Loading events...</p>
            ) : events.length === 0 ? (
              <p className="text-sm text-gray-600">No events found.</p>
            ) : (
              <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
                {events.map((eventEntry) => (
                  <article
                    key={eventEntry.id}
                    className={`rounded-xl border px-4 py-3 transition ${
                      selectedEventId === eventEntry.id
                        ? "border-blue-500/60 bg-blue-500/10"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelectEvent(eventEntry)}
                        className="w-full text-left"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-sm font-semibold text-gray-900">{eventEntry.title}</h4>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              eventEntry.is_active
                                ? "bg-blue-500/20 text-blue-700"
                                : "bg-gray-200 text-gray-700"
                            }`}
                          >
                            {eventEntry.is_active ? "Active" : "Archived"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-gray-600">{eventEntry.location}</p>
                        <p className="mt-1 text-xs text-gray-500">{eventEntry.event_date_text}</p>
                      </button>
                    </div>

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleArchiveOrRestore(eventEntry)}
                        className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-900 transition hover:border-gray-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {eventEntry.is_active ? "Archive" : "Restore"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </aside>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-gray-200 bg-white p-5"
          >
            <h3 className="mb-4 text-lg font-semibold text-gray-900">
              {isEditing ? "Edit Event" : "Create Event"}
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-600">Title</label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(event) => handleFormChange("title", event.target.value)}
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-600">Location</label>
                <input
                  type="text"
                  required
                  value={formState.location}
                  onChange={(event) => handleFormChange("location", event.target.value)}
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-600">Date Text</label>
                <input
                  type="text"
                  required
                  value={formState.event_date_text}
                  onChange={(event) => handleFormChange("event_date_text", event.target.value)}
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-600">Image URL</label>
                <input
                  type="url"
                  required
                  value={formState.image_url}
                  onChange={(event) => handleFormChange("image_url", event.target.value)}
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="https://..."
                />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer rounded-full border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-900 transition hover:border-gray-500">
                    {isUploadingImage ? "Uploading..." : "Upload Image"}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={isUploadingImage}
                    />
                  </label>
                  <p className="text-xs text-gray-500">JPG, PNG, WEBP. Max 3MB.</p>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-600">Price</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={formState.price}
                  onChange={(event) => handleFormChange("price", event.target.value)}
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-600">Currency</label>
                <input
                  type="text"
                  maxLength={3}
                  required
                  value={formState.currency_code}
                  onChange={(event) =>
                    handleFormChange("currency_code", event.target.value.toUpperCase())
                  }
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 uppercase outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-600">Carousel Order</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={formState.carousel_order}
                  onChange={(event) => handleFormChange("carousel_order", event.target.value)}
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-600">Listing Order</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={formState.listing_order}
                  onChange={(event) => handleFormChange("listing_order", event.target.value)}
                  className="w-full rounded-xl bg-gray-100 px-4 py-3 text-gray-900 outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={formState.is_active}
                    onChange={(event) => handleFormChange("is_active", event.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 bg-gray-100 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="text-sm text-gray-700">Event is active</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSaving || isUploadingImage}
                className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:bg-blue-900/60 disabled:text-gray-700"
              >
                {isSaving ? "Saving..." : isEditing ? "Update Event" : "Create Event"}
              </button>
              <button
                type="button"
                onClick={handleCreateNew}
                className="rounded-full border border-gray-300 px-6 py-2.5 text-sm font-semibold text-gray-900 transition hover:border-gray-500"
              >
                Reset Form
              </button>
            </div>
          </form>
        </div>

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold text-gray-900">Ticket Scanner</h3>
            <button
              type="button"
              onClick={() => setIsScannerOpen((current) => !current)}
              className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-semibold text-gray-900 transition hover:border-gray-500"
            >
              {isScannerOpen ? "Hide" : "Show"}
            </button>
          </div>
          {isScannerOpen && (
            <AdminTicketScanner
              session={session}
              events={events}
              className="mt-4"
              showHeading={false}
            />
          )}
        </section>
      </div>
    </section>
  );
};

export default AdminPanel;


