import { useState } from 'react';

const navLinks = [
  { label: "Home", highlight: false },
  { label: "Events", highlight: false },
  { label: "About", highlight: false },
  { label: "Contact", highlight: false },
  { label: "Sign In", highlight: true }
];

const Navbar = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleSearch = () => {
    setSearchOpen(!searchOpen);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  return (
    <header>
      <nav>
        <img src='/logo.ico' alt='apple logo' />

        {/* DESKTOP NAV */}
        <ul className="hidden md:flex">
          {navLinks.map((link, i) => (
            <li
              key={i}
              className={`
                cursor-pointer transition-all duration-300 ease-in-out
                ${link.highlight
                  ? "text-white font-bold text-base tracking-wide"
                  : "text-white/80 font-regular text-sm hover:opacity-100"}
              `}
            >
              {link.label}
            </li>
          ))}
        </ul>

        <div className='flex-center gap-3'>
          {/* DESKTOP SEARCH BAR */}
          <div className={`hidden md:block overflow-hidden transition-all duration-300 ${searchOpen ? 'w-48' : 'w-0'}`}>
            <input
              type="text"
              placeholder="Search events..."
              className="bg-neutral-800 text-white text-sm px-4 py-2 rounded-full outline-none focus:ring-2 focus:ring-primary transition-all w-48"
              autoFocus={searchOpen}
            />
          </div>

          {/* SEARCH BUTTON */}
          <button onClick={toggleSearch} className="hidden md:block">
            <img src="/search.svg" alt="Search" />
          </button>

          {/* MOBILE MENU BUTTON */}
          <button 
            onClick={toggleMobileMenu}
            className="md:hidden text-white text-2xl p-2"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </nav>

      {/* MOBILE DROPDOWN MENU */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-black border-t border-neutral-800 absolute top-[7vh] left-0 w-full z-40">
          {/* MOBILE SEARCH */}
          <div className="px-5 py-4 border-b border-neutral-800">
            <input
              type="text"
              placeholder="Search events..."
              className="w-full bg-neutral-800 text-white text-sm px-4 py-2.5 rounded-full outline-none focus:ring-2 focus:ring-primary transition-all"
            />
          </div>

          {/* MOBILE NAV LINKS */}
          <ul className="py-2">
            {navLinks.map((link, i) => (
              <li
                key={i}
                className={`
                  px-5 py-4 cursor-pointer transition-all duration-300 ease-in-out border-b border-neutral-800/50
                  ${link.highlight
                    ? "text-white font-bold text-base tracking-wide bg-neutral-900"
                    : "text-white/80 font-regular text-base hover:bg-neutral-900"}
                `}
              >
                {link.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
};

export default Navbar;