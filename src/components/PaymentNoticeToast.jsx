const toneClasses = {
  success: "border-blue-500/30 bg-blue-500/10 text-blue-700",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-700",
  error: "border-red-500/30 bg-red-500/10 text-red-700",
};

const PaymentNoticeToast = ({ notice, onClose }) => {
  if (!notice?.message) {
    return null;
  }

  const tone = notice.tone || "success";

  return (
    <div className="pointer-events-none fixed right-4 top-24 z-[140] w-[min(92vw,420px)]">
      <div
        className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-sm ${toneClasses[tone] || toneClasses.success}`}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium">{notice.message}</p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-base leading-none transition-opacity hover:opacity-70"
            aria-label="Close payment notice"
          >
            x
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentNoticeToast;

