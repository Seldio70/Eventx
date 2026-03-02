const readRequiredEnv = (name) => {
  const value = import.meta.env[name];

  if (!value) {
    throw new Error(`Missing ${name}. Add it to your environment variables.`);
  }

  return value;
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

export const scanTicket = async ({ qrToken, eventId, accessToken }) => {
  if (!accessToken) {
    throw new Error("Please sign in to scan tickets.");
  }

  const supabaseUrl = readRequiredEnv("VITE_SUPABASE_URL");
  const supabaseAnonKey = readRequiredEnv("VITE_SUPABASE_ANON_KEY");

  const response = await fetch(`${supabaseUrl}/functions/v1/scan-ticket`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      qrToken,
      eventId,
    }),
  });

  const responseBody = await parseResponseBody(response);
  if (!response.ok) {
    throw new Error(responseBody?.message || "Unable to scan ticket.");
  }

  return responseBody;
};
