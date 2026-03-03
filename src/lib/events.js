import { supabase } from "./supabase";

const EVENT_SELECT_FIELDS = `
  id,
  title,
  location,
  event_date_text,
  image_url,
  price,
  currency_code,
  is_active,
  carousel_order,
  listing_order,
  created_at,
  updated_at
`;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 3 * 1024 * 1024;

const toEventModel = (rawEvent) => ({
  ...rawEvent,
  id: String(rawEvent?.id || rawEvent?.event_id || "").trim(),
  price: Number(rawEvent.price),
  carousel_order: Number(rawEvent.carousel_order || 0),
  listing_order: Number(rawEvent.listing_order || 0),
  currency_code: (rawEvent.currency_code || "EUR").toUpperCase(),
});

const sanitizeEventPayload = (payload) => {
  const title = String(payload.title || "").trim();
  const location = String(payload.location || "").trim();
  const eventDateText = String(payload.event_date_text || "").trim();
  const imageUrl = String(payload.image_url || "").trim();
  const currencyCode = String(payload.currency_code || "EUR")
    .trim()
    .toUpperCase();
  const price = Number(payload.price);
  const carouselOrder = Number(payload.carousel_order || 0);
  const listingOrder = Number(payload.listing_order || 0);

  if (!title || !location || !eventDateText || !imageUrl) {
    throw new Error("Title, location, date, and image are required.");
  }

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Price must be a number greater than 0.");
  }

  if (!/^[A-Z]{3}$/.test(currencyCode)) {
    throw new Error("Currency code must be a 3-letter value like EUR.");
  }

  if (!Number.isInteger(carouselOrder) || carouselOrder < 0) {
    throw new Error("Carousel order must be an integer >= 0.");
  }

  if (!Number.isInteger(listingOrder) || listingOrder < 0) {
    throw new Error("Listing order must be an integer >= 0.");
  }

  return {
    title,
    location,
    event_date_text: eventDateText,
    image_url: imageUrl,
    price,
    currency_code: currencyCode,
    carousel_order: carouselOrder,
    listing_order: listingOrder,
    is_active: Boolean(payload.is_active),
  };
};

const extractErrorMessage = (error, fallback) => {
  if (!error) {
    return fallback;
  }

  if (error.message) {
    return error.message;
  }

  return fallback;
};

export const fetchPublicEvents = async () => {
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_SELECT_FIELDS)
    .eq("is_active", true)
    .order("carousel_order", { ascending: true })
    .order("listing_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to load events."));
  }

  return (data || [])
    .map(toEventModel)
    .filter((event) => Boolean(event.id));
};

export const fetchAdminEvents = async () => {
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_SELECT_FIELDS)
    .order("is_active", { ascending: false })
    .order("carousel_order", { ascending: true })
    .order("listing_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to load admin events."));
  }

  return (data || [])
    .map(toEventModel)
    .filter((event) => Boolean(event.id));
};

export const createEvent = async (payload) => {
  const safePayload = sanitizeEventPayload(payload);

  const { data, error } = await supabase
    .from("events")
    .insert(safePayload)
    .select(EVENT_SELECT_FIELDS)
    .single();

  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to create event."));
  }

  return toEventModel(data);
};

export const updateEvent = async (eventId, payload) => {
  if (!eventId) {
    throw new Error("Event id is required.");
  }

  const safePayload = sanitizeEventPayload(payload);

  const { data, error } = await supabase
    .from("events")
    .update(safePayload)
    .eq("id", eventId)
    .select(EVENT_SELECT_FIELDS)
    .single();

  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to update event."));
  }

  return toEventModel(data);
};

export const archiveEvent = async (eventId) => {
  if (!eventId) {
    throw new Error("Event id is required.");
  }

  const { error } = await supabase.from("events").update({ is_active: false }).eq("id", eventId);

  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to archive event."));
  }
};

export const restoreEvent = async (eventId) => {
  if (!eventId) {
    throw new Error("Event id is required.");
  }

  const { error } = await supabase.from("events").update({ is_active: true }).eq("id", eventId);

  if (error) {
    throw new Error(extractErrorMessage(error, "Unable to restore event."));
  }
};

export const uploadEventImage = async (file) => {
  if (!file) {
    throw new Error("Please choose an image file.");
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Only JPG, PNG, and WEBP files are allowed.");
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("Image size must be 3MB or less.");
  }

  const fileExtension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const fileName = `${Date.now()}_${crypto.randomUUID()}.${fileExtension}`;
  const filePath = `events/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from("event-images")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(extractErrorMessage(uploadError, "Unable to upload image."));
  }

  const { data: publicUrlData } = supabase.storage.from("event-images").getPublicUrl(filePath);
  const publicUrl = publicUrlData?.publicUrl;

  if (!publicUrl) {
    throw new Error("Image uploaded but public URL could not be generated.");
  }

  return publicUrl;
};
