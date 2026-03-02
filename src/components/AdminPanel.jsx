import { useEffect, useMemo, useState } from "react";
import { useAdminEvents } from "../hooks/useAdminEvents";
import AdminTicketScanner from "./AdminTicketScanner";

const defaultFormState = {
  title: "",
  location: "",
  event_date_text: "",
  image_url: "",
  price: "10",
  currency_code: "EUR",
  carousel_order: "0",
  listing_order: "0",
  is_active: true,
};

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
  const [formState, setFormState] = useState(defaultFormState);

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
    setFormState(defaultFormState);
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
      setFormState(defaultFormState);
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
      await archiveEventEntry(eventEntry.id);
      if (selectedEventId === eventEntry.id) {
        setFormState((current) => ({ ...current, is_active: false }));
      }
      return;
    }

    await restoreEventEntry(eventEntry.id);
    if (selectedEventId === eventEntry.id) {
      setFormState((current) => ({ ...current, is_active: true }));
    }
  };

  return (
    <section className="container mx-auto mt-32 min-h-[60vh] px-5 pb-20 2xl:px-0">
      <div className="rounded-3xl border border-neutral-700 bg-neutral-900 p-6 lg:p-8">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-3xl font-semibold text-white">Admin Panel</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCreateNew}
              className="rounded-full border border-neutral-600 bg-black/40 px-5 py-2 text-sm font-semibold text-white transition hover:border-white"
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
          <p className="mb-4 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-100">
            {successMessage}
          </p>
        )}
        {errorMessage && (
          <p className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {errorMessage}
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_1.4fr]">
          <aside className="rounded-2xl border border-neutral-700 bg-black/30 p-4">
            <h3 className="mb-4 text-lg font-semibold text-white">Events</h3>

            {isLoading ? (
              <p className="text-sm text-gray-400">Loading events...</p>
            ) : events.length === 0 ? (
              <p className="text-sm text-gray-400">No events found.</p>
            ) : (
              <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
                {events.map((eventEntry) => (
                  <article
                    key={eventEntry.id}
                    className={`rounded-xl border px-4 py-3 transition ${
                      selectedEventId === eventEntry.id
                        ? "border-blue-500/60 bg-blue-500/10"
                        : "border-neutral-700 bg-black/30"
                    }`}
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelectEvent(eventEntry)}
                        className="text-left"
                      >
                        <h4 className="text-sm font-semibold text-white">{eventEntry.title}</h4>
                        <p className="mt-1 text-xs text-gray-400">{eventEntry.location}</p>
                      </button>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          eventEntry.is_active
                            ? "bg-blue-500/20 text-blue-200"
                            : "bg-neutral-700 text-gray-300"
                        }`}
                      >
                        {eventEntry.is_active ? "Active" : "Archived"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-gray-400">
                      <p>Listing: {eventEntry.listing_order}</p>
                      <p>Carousel: {eventEntry.carousel_order}</p>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectEvent(eventEntry)}
                        className="rounded-full border border-neutral-600 px-3 py-1 text-xs font-semibold text-white transition hover:border-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleArchiveOrRestore(eventEntry)}
                        className="rounded-full border border-neutral-600 px-3 py-1 text-xs font-semibold text-white transition hover:border-white disabled:cursor-not-allowed disabled:opacity-50"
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
            className="rounded-2xl border border-neutral-700 bg-black/30 p-5"
          >
            <h3 className="mb-4 text-lg font-semibold text-white">
              {isEditing ? "Edit Event" : "Create Event"}
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-400">Title</label>
                <input
                  type="text"
                  required
                  value={formState.title}
                  onChange={(event) => handleFormChange("title", event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-400">Location</label>
                <input
                  type="text"
                  required
                  value={formState.location}
                  onChange={(event) => handleFormChange("location", event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-400">Date Text</label>
                <input
                  type="text"
                  required
                  value={formState.event_date_text}
                  onChange={(event) => handleFormChange("event_date_text", event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm text-gray-400">Image URL</label>
                <input
                  type="url"
                  required
                  value={formState.image_url}
                  onChange={(event) => handleFormChange("image_url", event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="https://..."
                />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer rounded-full border border-neutral-600 px-4 py-2 text-xs font-semibold text-white transition hover:border-white">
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
                <label className="mb-2 block text-sm text-gray-400">Price</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={formState.price}
                  onChange={(event) => handleFormChange("price", event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-400">Currency</label>
                <input
                  type="text"
                  maxLength={3}
                  required
                  value={formState.currency_code}
                  onChange={(event) =>
                    handleFormChange("currency_code", event.target.value.toUpperCase())
                  }
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white uppercase outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-400">Carousel Order</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={formState.carousel_order}
                  onChange={(event) => handleFormChange("carousel_order", event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-400">Listing Order</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={formState.listing_order}
                  onChange={(event) => handleFormChange("listing_order", event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={formState.is_active}
                    onChange={(event) => handleFormChange("is_active", event.target.checked)}
                    className="h-4 w-4 rounded border-neutral-600 bg-neutral-800 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="text-sm text-gray-300">Event is active</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSaving || isUploadingImage}
                className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:bg-blue-900/60 disabled:text-gray-300"
              >
                {isSaving ? "Saving..." : isEditing ? "Update Event" : "Create Event"}
              </button>
              <button
                type="button"
                onClick={handleCreateNew}
                className="rounded-full border border-neutral-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:border-white"
              >
                Reset Form
              </button>
            </div>
          </form>
        </div>

        <AdminTicketScanner session={session} events={events} />
      </div>
    </section>
  );
};

export default AdminPanel;
