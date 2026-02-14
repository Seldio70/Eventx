import { useEffect, useState } from "react";

export default function PaymentFailed() {
  const [seconds, setSeconds] = useState(5);

  useEffect(() => {
    const tick = setInterval(() => setSeconds((s) => s - 1), 1000);
    const goHome = setTimeout(() => {
      window.location.assign("/");
    }, 5000);

    return () => {
      clearInterval(tick);
      clearTimeout(goHome);
    };
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h1>Payment failed</h1>
      <p>
        Your payment was canceled or failed. Redirecting to the home page in{" "}
        <b>{seconds}</b> seconds…
      </p>
      <button onClick={() => window.location.assign("/")}>Go home now</button>
    </div>
  );
}
