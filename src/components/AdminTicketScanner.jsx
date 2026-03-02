import { useMemo, useState } from "react";
import { scanTicket } from "../lib/ticketScanner";

const toResultMeta = (result) => {
  if (!result) {
    return {
      tone: "neutral",
      title: "",
      message: "",
    };
  }

  if (result.ok && result.status === "validated") {
    return {
      tone: "success",
      title: "Ticket Validated",
      message: "Entry granted. Ticket is now marked as used.",
    };
  }

  if (result.ok && result.status === "already_used") {
    return {
      tone: "warning",
      title: "Already Used",
      message: "This ticket was already scanned before.",
    };
  }

  const code = String(result.code || "");
  if (code === "EVENT_MISMATCH") {
    return {
      tone: "warning",
      title: "Wrong Event",
      message: "This ticket belongs to a different event.",
    };
  }

  if (code === "INVALID_QR") {
    return {
      tone: "error",
      title: "Invalid QR",
      message: "Ticket QR is invalid or tampered.",
    };
  }

  if (code === "NOT_PAID") {
    return {
      tone: "error",
      title: "Not Paid",
      message: "Order is not paid, so this ticket cannot be used.",
    };
  }

  if (code === "NOT_FOUND") {
    return {
      tone: "error",
      title: "Not Found",
      message: "Ticket does not exist.",
    };
  }

  return {
    tone: "error",
    title: "Scan Failed",
    message: result.message || "Unable to scan ticket.",
  };
};

const cardToneClassNames = {
  neutral: "border-neutral-700 bg-black/30 text-gray-300",
  success: "border-green-500/40 bg-green-500/10 text-green-200",
  warning: "border-yellow-500/40 bg-yellow-500/10 text-yellow-200",
  error: "border-red-500/40 bg-red-500/10 text-red-200",
};

const AdminTicketScanner = ({ session, events }) => {
  const activeEvents = useMemo(
    () => (events || []).filter((eventEntry) => eventEntry.is_active),
    [events],
  );

  const [selectedEventId, setSelectedEventId] = useState("");
  const [manualToken, setManualToken] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  const processToken = async (rawToken) => {
    const qrToken = String(rawToken || "").trim();
    if (!qrToken || !selectedEventId || !session?.access_token || isProcessing) {
      return;
    }

    setIsProcessing(true);

    try {
      const result = await scanTicket({
        qrToken,
        eventId: selectedEventId,
        accessToken: session.access_token,
      });
      setScanResult(result);
    } catch (error) {
      setScanResult({
        ok: false,
        code: "SERVER_ERROR",
        message: error instanceof Error ? error.message : "Unable to scan ticket.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualSubmit = async (event) => {
    event.preventDefault();
    await processToken(manualToken);
    setManualToken("");
  };

  const resultMeta = toResultMeta(scanResult);
  const selectedEvent = activeEvents.find((eventEntry) => eventEntry.id === selectedEventId);

  return (
    <section className="mt-6 rounded-2xl border border-neutral-700 bg-black/30 p-5">
      <h3 className="text-lg font-semibold text-white">Ticket Scanner</h3>
      <p className="mt-2 text-sm text-gray-400">
        Camera scanner is temporarily disabled. Use manual QR token validation below.
      </p>

      <div className="mt-4">
        <select
          value={selectedEventId}
          onChange={(event) => setSelectedEventId(event.target.value)}
          className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-sm text-white outline-none ring-1 ring-neutral-700 focus:ring-2 focus:ring-blue-600"
        >
          <option value="">Select active event...</option>
          {activeEvents.map((eventEntry) => (
            <option key={eventEntry.id} value={eventEntry.id}>
              {eventEntry.title}
            </option>
          ))}
        </select>
      </div>

      {/*
        CAMERA SCANNER (DISABLED ON PURPOSE)
        - Re-enable by restoring Html5Qrcode import and the previous start/stop scanner logic.
        - Keep manual validation as fallback.
        - This section was disabled because manual flow is currently preferred.
      */}

      <form onSubmit={handleManualSubmit} className="mt-4 flex flex-col gap-3 md:flex-row">
        <input
          type="text"
          value={manualToken}
          onChange={(event) => setManualToken(event.target.value)}
          placeholder="Paste QR token manually"
          className="w-full rounded-xl bg-neutral-800 px-4 py-3 text-sm text-white outline-none ring-1 ring-neutral-700 focus:ring-2 focus:ring-blue-600"
        />
        <button
          type="submit"
          disabled={!selectedEventId || !manualToken.trim() || isProcessing}
          className="rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:bg-blue-900/60 disabled:text-gray-300"
        >
          Validate Token
        </button>
      </form>

      {selectedEvent && (
        <p className="mt-3 text-xs text-gray-500">
          Locked event: <span className="font-semibold text-gray-300">{selectedEvent.title}</span>
        </p>
      )}

      {scanResult && (
        <div className={`mt-4 rounded-xl border px-4 py-3 ${cardToneClassNames[resultMeta.tone]}`}>
          <p className="text-sm font-semibold">{resultMeta.title}</p>
          <p className="mt-1 text-xs opacity-90">{resultMeta.message}</p>
          {scanResult.ticketCode && (
            <p className="mt-2 text-xs">Ticket: {scanResult.ticketCode}</p>
          )}
          {scanResult.usedAt && (
            <p className="mt-1 text-xs">Used at: {new Date(scanResult.usedAt).toLocaleString()}</p>
          )}
        </div>
      )}
    </section>
  );
};

export default AdminTicketScanner;
