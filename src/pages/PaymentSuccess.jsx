import { useEffect } from "react";

export default function PaymentSuccess() {
  useEffect(() => {
    // If you want to download ticket here, do it before redirecting.
    // For now: go home immediately.
    window.location.replace("/");
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <p>Payment confirmed. Redirecting…</p>
    </div>
  );
}
