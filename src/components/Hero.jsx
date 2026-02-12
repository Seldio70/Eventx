import { useState } from "react";

const events = [
  {
    title: "Bruno Mars – The Romantic Tour",
    image: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=800&fit=crop",
    location: "Milano • San Siro",
  },
  {
    title: "Andrea Bocelli – RomanzA",
    image: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=1200&h=800&fit=crop",
    location: "Venezia • Piazza San Marco",
  },
  {
    title: "Renato Zero – L'OrAZERO",
    image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1200&h=800&fit=crop",
    location: "Tour 2026",
  },
  {
    title: "Romeo Santos / Prince Royce",
    image: "https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=1200&h=800&fit=crop",
    location: "Milano • Rho",
  },
];

const Hero = () => {
  const [index, setIndex] = useState(0);

  const next = () =>
    setIndex((i) => (i + 1) % events.length);

  const prev = () =>
    setIndex((i) => (i - 1 + events.length) % events.length);

  return (
    <section className="relative w-full h-screen bg-black text-white overflow-hidden">
      {/* LOGO */}
    

      {/* SLIDER CONTAINER */}
      <div className="relative w-full h-full">
        {events.map((event, i) => (
          <div
            key={i}
            className="absolute top-0 left-0 w-full h-full transition-all duration-700 ease-in-out"
            style={{
              transform: `translateX(${(i - index) * 100}%)`,
              opacity: i === index ? 1 : 0.3
            }}
          >
            <img
              src={event.image}
              alt={event.title}
              className="w-full h-full object-cover"
            />

            {/* Overlay */}
            <div className="absolute inset-0 bg-black/40" />

            {/* Text */}
            <div className="absolute bottom-20 left-10 lg:left-20 max-w-xl z-10">
              <h1 className="text-3xl lg:text-5xl font-semibold mb-3">
                {event.title}
              </h1>
              <p className="text-gray-300 text-lg">
                {event.location}
              </p>

              <button 
                onClick={() => alert(event.title)}
                className="mt-6 bg-blue-600 px-6 py-3 rounded-full font-semibold hover:bg-white hover:text-black transition"
              >
                Discover Event
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* CONTROLS */}
      <button
        onClick={prev}
        className="absolute left-6 top-1/2 -translate-y-1/2 bg-black/60 p-3 rounded-full hover:bg-black z-20 text-2xl"
      >
        ←
      </button>

      <button
        onClick={next}
        className="absolute right-6 top-1/2 -translate-y-1/2 bg-black/60 p-3 rounded-full hover:bg-black z-20 text-2xl"
      >
        →
      </button>

      {/* DOTS */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3 z-20">
        {events.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            className={`w-3 h-3 rounded-full transition ${
              i === index ? "bg-white" : "bg-white/40"
            }`}
          />
        ))}
      </div>
    </section>
  );
};

export default Hero;