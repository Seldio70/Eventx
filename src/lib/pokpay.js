const DEFAULT_POKPAY_BASE_URL = "https://api-staging.pokpay.io";

const parseJsonSafely = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const getErrorMessage = (responseBody, fallbackMessage) => {
  const apiMessage = responseBody?.message;
  const errorMessages = Array.isArray(responseBody?.errors)
    ? responseBody.errors
        .map((errorItem) => errorItem?.message)
        .filter(Boolean)
        .join(" ")
    : "";

  return errorMessages || apiMessage || fallbackMessage;
};

const readRequiredEnv = (keyName) => {
  const value = import.meta.env[keyName];

  if (!value) {
    throw new Error(`Missing ${keyName}. Add it to your .env file.`);
  }

  return value;
};

export const createPokPayOrder = async ({
  eventTitle,
  quantity,
  unitPrice,
  totalPrice,
  currencyCode,
}) => {
  const baseUrl = import.meta.env.VITE_POKPAY_BASE_URL || DEFAULT_POKPAY_BASE_URL;
  const keyId = readRequiredEnv("VITE_POKPAY_KEY_ID");
  const keySecret = readRequiredEnv("VITE_POKPAY_KEY_SECRET");
  const merchantId = readRequiredEnv("VITE_POKPAY_MERCHANT_ID");

  const origin = window.location.origin;
  const redirectUrl =
    import.meta.env.VITE_POKPAY_REDIRECT_URL || `${origin}/?payment=success`;
  const failRedirectUrl =
    import.meta.env.VITE_POKPAY_FAIL_REDIRECT_URL || `${origin}/?payment=failed`;
  const webhookUrl =
    import.meta.env.VITE_POKPAY_WEBHOOK_URL || `${origin}/api/pokpay/webhook`;
  const deeplink = import.meta.env.VITE_POKPAY_DEEPLINK || "pokpay://checkout";

  const loginResponse = await fetch(`${baseUrl}/auth/sdk/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      keyId,
      keySecret,
    }),
  });

  const loginResponseBody = await parseJsonSafely(loginResponse);

  if (!loginResponse.ok) {
    throw new Error(
      getErrorMessage(loginResponseBody, "PokPay login failed. Check API credentials.")
    );
  }

  const accessToken = loginResponseBody?.data?.accessToken;

  if (!accessToken) {
    throw new Error("PokPay login succeeded but no access token was returned.");
  }

  const orderPayload = {
    amount: Number(totalPrice.toFixed(2)),
    currencyCode,
    autoCapture: true,
    shippingCost: 0,
    webhookUrl,
    redirectUrl,
    failRedirectUrl,
    deeplink,
    description: `${eventTitle} tickets`,
    merchantCustomReference: `ticket-${Date.now()}`,
    products: [
      {
        name: eventTitle,
        quantity,
        price: Number(unitPrice.toFixed(2)),
      },
    ],
  };

  const createOrderResponse = await fetch(
    `${baseUrl}/merchants/${merchantId}/sdk-orders`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderPayload),
    }
  );

  const createOrderResponseBody = await parseJsonSafely(createOrderResponse);

  if (!createOrderResponse.ok) {
    throw new Error(
      getErrorMessage(createOrderResponseBody, "PokPay order creation failed.")
    );
  }

  const confirmUrl = createOrderResponseBody?.data?.sdkOrder?._self?.confirmUrl;

  if (!confirmUrl) {
    throw new Error("PokPay order was created but confirm URL is missing.");
  }

  return {
    confirmUrl,
    sdkOrder: createOrderResponseBody?.data?.sdkOrder,
  };
};