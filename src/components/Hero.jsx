import { useEffect, useMemo, useState } from "react";

const Hero = ({ events, isLoading, errorMessage }) => {
  const [index, setIndex] = useState(0);
  const heroEvents = useMemo(
    () => (events || []).slice().sort((a, b) => a.carousel_order - b.carousel_order),
    [events],
  );

  useEffect(() => {
    if (!heroEvents.length) {
      setIndex(0);
      return;
    }

    if (index > heroEvents.length - 1) {
      setIndex(0);
    }
  }, [heroEvents, index]);

  if (isLoading) {
    return (
      <section className="relative h-[82vh] w-full overflow-hidden bg-white text-gray-900">
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-lg text-gray-700">Loading events...</p>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="relative h-[82vh] w-full overflow-hidden bg-white text-gray-900">
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <p className="rounded-2xl border border-red-500/40 bg-red-500/10 px-6 py-4 text-red-700">
            {errorMessage}
          </p>
        </div>
      </section>
    );
  }

  if (!heroEvents.length) {
    return (
      <section className="relative h-[82vh] w-full overflow-hidden bg-white text-gray-900">
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-lg text-gray-700">No active events available.</p>
        </div>
      </section>
    );
  }

  const next = () => setIndex((i) => (i + 1) % heroEvents.length);

  const prev = () => setIndex((i) => (i - 1 + heroEvents.length) % heroEvents.length);

  return (
    <section className="relative h-[82vh] w-full overflow-hidden bg-white text-gray-900">
      <div className="relative h-full w-full">
        {heroEvents.map((event, i) => (
          <div
            key={event.id}
            className="absolute top-0 left-0 h-full w-full transition-all duration-700 ease-in-out"
            style={{
              transform: `translateX(${(i - index) * 100}%)`,
              opacity: i === index ? 1 : 0.3,
              willChange: "transform, opacity",
            }}
          >
            <img
              src={event.image_url}
              alt={event.title}
              className="h-full w-full object-contain object-center bg-gray-100"
              loading={i === index ? "eager" : "lazy"}
              decoding="async"
              fetchPriority={i === index ? "high" : "low"}
              style={{ objectPosition: "center 28%" }}
            />

            <div className="absolute inset-0 bg-black/10" />

            <div className="absolute bottom-20 left-10 z-10 max-w-xl rounded-2xl bg-white/70 p-4 backdrop-blur-sm lg:left-20">
              <h1 className="mb-3 text-3xl font-semibold lg:text-5xl">{event.title}</h1>
              <p className="text-lg text-gray-700">{event.location}</p>

              <button
                type="button"
                onClick={() =>
                  window.scrollTo({
                    top: window.innerHeight - 80,
                    behavior: "smooth",
                  })
                }
                className="mt-6 rounded-full bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-white hover:text-black"
              >
                Discover Event
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={prev}
        className="absolute top-1/2 left-6 z-20 -translate-y-1/2 rounded-full bg-white/90 p-3 text-2xl text-gray-900 shadow hover:bg-white"
      >
        {"<-"}
      </button>

      <button
        onClick={next}
        className="absolute top-1/2 right-6 z-20 -translate-y-1/2 rounded-full bg-white/90 p-3 text-2xl text-gray-900 shadow hover:bg-white"
      >
        {"->"}
      </button>

      <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 gap-3">
        {heroEvents.map((event, i) => (
          <button
            key={event.id}
            onClick={() => setIndex(i)}
            className={`h-3 w-3 rounded-full transition ${i === index ? "bg-blue-600" : "bg-gray-300"}`}
          />
        ))}
      </div>
    </section>
  );
};

export default Hero;


