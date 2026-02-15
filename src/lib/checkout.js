const readRequiredEnv = (name) => {
  const value = import.meta.env[name];

  if (!value) {
    throw new Error(`Missing ${name}. Add it to your environment variables.`);
  }

  return value;
};

const getClientSessionId = () => {
  const storageKey = "fungate_client_session_id";
  const existing = window.localStorage.getItem(storageKey);

  if (existing) {
    return existing;
  }

  const generated = crypto.randomUUID();
  window.localStorage.setItem(storageKey, generated);

  return generated;
};

export const createCheckoutSession = async ({ eventId, quantity, accessToken }) => {
  if (!accessToken) {
    throw new Error("Please sign in before purchasing tickets.");
  }

  const supabaseUrl = readRequiredEnv("VITE_SUPABASE_URL");
  const supabaseAnonKey = readRequiredEnv("VITE_SUPABASE_ANON_KEY");

  const response = await fetch(`${supabaseUrl}/functions/v1/create-checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${accessToken}`,
      "x-client-session-id": getClientSessionId(),
    },
    body: JSON.stringify({
      eventId,
      quantity,
    }),
  });

  let responseBody = null;

  try {
    responseBody = await response.json();
  } catch {
    responseBody = null;
  }

  if (!response.ok) {
    throw new Error(responseBody?.message || "Checkout session creation failed.");
  }

  const confirmUrl = responseBody?.confirmUrl;

  if (!confirmUrl) {
    throw new Error("Checkout session created without confirm URL.");
  }

  return responseBody;
};

export const confirmPaidOrder = async ({ orderId, accessToken }) => {
  if (!accessToken) {
    throw new Error("Missing access token.");
  }

  const supabaseUrl = readRequiredEnv("VITE_SUPABASE_URL");
  const supabaseAnonKey = readRequiredEnv("VITE_SUPABASE_ANON_KEY");

  const response = await fetch(`${supabaseUrl}/functions/v1/confirm-order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      orderId,
    }),
  });

  let responseBody = null;

  try {
    responseBody = await response.json();
  } catch {
    responseBody = null;
  }

  if (!response.ok) {
    throw new Error(responseBody?.message || "Unable to confirm order.");
  }

  return responseBody;
};
