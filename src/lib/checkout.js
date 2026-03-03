import { supabase } from "./supabase";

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

const decodeJwtPayload = (token) => {
  if (!token || typeof token !== "string") {
    return null;
  }

  try {
    const parts = token.split(".");
    if (parts.length < 2) {
      return null;
    }

    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
};

const getJwtExp = (token) => Number(decodeJwtPayload(token)?.exp || 0);

const getProjectRefFromSupabaseUrl = (supabaseUrl) => {
  try {
    return new URL(supabaseUrl).hostname.split(".")[0] || "";
  } catch {
    return "";
  }
};

const isTokenUsableForProject = (token, projectRef) => {
  const payload = decodeJwtPayload(token);
  if (!payload) {
    return false;
  }

  const exp = Number(payload.exp || 0);
  const nowInSeconds = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(exp) || exp <= nowInSeconds + 15) {
    return false;
  }

  const tokenRef = String(payload.ref || "");
  if (projectRef && tokenRef && tokenRef !== projectRef) {
    return false;
  }

  return true;
};

const verifyTokenWithSupabase = async (token) => {
  if (!token) {
    return false;
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    return !error && Boolean(data?.user?.id);
  } catch {
    return false;
  }
};

const getSessionAccessToken = async () => {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || null;
  } catch {
    return null;
  }
};

const resolveValidAccessToken = async ({ preferredToken, supabaseUrl }) => {
  const projectRef = getProjectRefFromSupabaseUrl(supabaseUrl);
  const sessionToken = await getSessionAccessToken();

  const candidates = [preferredToken, sessionToken]
    .filter((token, index, list) => Boolean(token) && list.indexOf(token) === index)
    .sort((a, b) => getJwtExp(b) - getJwtExp(a));

  for (const token of candidates) {
    if (!isTokenUsableForProject(token, projectRef)) {
      continue;
    }

    if (await verifyTokenWithSupabase(token)) {
      return token;
    }
  }

  const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
  if (refreshError) {
    return null;
  }

  const refreshedToken = refreshed?.session?.access_token || (await getSessionAccessToken());
  if (!isTokenUsableForProject(refreshedToken, projectRef)) {
    return null;
  }

  return (await verifyTokenWithSupabase(refreshedToken)) ? refreshedToken : null;
};

const parseResponseBody = async (response) => {
  const responseText = await response.text();
  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText);
  } catch {
    return { message: responseText };
  }
};

const isInvalidJwtResponse = (response, responseBody) => {
  const message = String(responseBody?.message || responseBody?.error || "");
  return response.status === 401 && /invalid jwt/i.test(message);
};

const postWithAuthRetry = async ({ url, headers, body, accessToken, supabaseUrl }) => {
  const token = await resolveValidAccessToken({
    preferredToken: accessToken,
    supabaseUrl,
  });
  if (!token) {
    await supabase.auth.signOut();
    throw new Error("Session expired. Please sign in again.");
  }

  const run = async (authToken) =>
    fetch(url, {
      method: "POST",
      headers: {
        ...headers,
        Authorization: `Bearer ${authToken}`,
      },
      body,
    });

  let response = await run(token);
  let responseBody = await parseResponseBody(response);

  if (!isInvalidJwtResponse(response, responseBody)) {
    return { response, responseBody };
  }

  const refreshedToken = await resolveValidAccessToken({
    preferredToken: null,
    supabaseUrl,
  });
  if (!refreshedToken) {
    await supabase.auth.signOut();
    throw new Error("Session expired. Please sign in again.");
  }

  response = await run(refreshedToken);
  responseBody = await parseResponseBody(response);

  if (isInvalidJwtResponse(response, responseBody)) {
    await supabase.auth.signOut();
    throw new Error("Session expired. Please sign in again.");
  }

  return { response, responseBody };
};

export const createCheckoutSession = async ({ eventId, quantity, ticketOptionId, accessToken }) => {
  const supabaseUrl = readRequiredEnv("VITE_SUPABASE_URL");
  const supabaseAnonKey = readRequiredEnv("VITE_SUPABASE_ANON_KEY");

  const { response, responseBody } = await postWithAuthRetry({
    url: `${supabaseUrl}/functions/v1/create-checkout`,
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseAnonKey,
      "x-client-session-id": getClientSessionId(),
    },
    body: JSON.stringify({
      eventId,
      quantity,
      ticketOptionId: ticketOptionId || "entry",
    }),
    accessToken,
    supabaseUrl,
  });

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
  const safeOrderId = String(orderId || "").trim();
  if (!safeOrderId || safeOrderId === "null" || safeOrderId === "undefined") {
    throw new Error("Invalid order id in payment return URL.");
  }

  const supabaseUrl = readRequiredEnv("VITE_SUPABASE_URL");
  const supabaseAnonKey = readRequiredEnv("VITE_SUPABASE_ANON_KEY");

  const { response, responseBody } = await postWithAuthRetry({
    url: `${supabaseUrl}/functions/v1/confirm-order`,
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseAnonKey,
    },
    body: JSON.stringify({
      orderId: safeOrderId,
    }),
    accessToken,
    supabaseUrl,
  });

  if (!response.ok) {
    throw new Error(responseBody?.message || "Unable to confirm order.");
  }

  return responseBody;
};
