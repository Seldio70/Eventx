import { useState } from "react";

const navLinks = [
  { label: "Home", highlight: false },
  { label: "Events", highlight: false },
  { label: "About", highlight: false },
  { label: "Contact", highlight: false },
];

const Navbar = ({
  user,
  isAdmin,
  onOpenAuthModal,
  onLogout,
  onOpenTickets,
  onOpenAdminPanel,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleSearch = () => {
    setSearchOpen((isOpen) => !isOpen);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen((isOpen) => !isOpen);
  };

  const handleAuthAction = () => {
    if (user) {
      onLogout();
      return;
    }

    onOpenAuthModal();
  };

  const authLabel = user ? "Log Out" : "Sign In";

  return (
    <header>
      <nav>
        <img src="/event.ico" alt="logo" />

        <ul className="hidden md:flex">
          {navLinks.map((link, index) => (
            <li
              key={index}
              className="cursor-pointer text-sm font-regular text-gray-700 transition-all duration-300 ease-in-out hover:opacity-100"
            >
              {link.label}
            </li>
          ))}

          {user && (
            <li
              onClick={onOpenTickets}
              className="cursor-pointer text-sm font-regular text-gray-700 transition-all duration-300 ease-in-out hover:opacity-100"
            >
              Tickets
            </li>
          )}

          {user && isAdmin && (
            <li
              onClick={onOpenAdminPanel}
              className="cursor-pointer text-sm font-regular text-gray-700 transition-all duration-300 ease-in-out hover:opacity-100"
            >
              Admin Panel
            </li>
          )}

          <li
            onClick={handleAuthAction}
            className="cursor-pointer text-base font-bold tracking-wide text-gray-900 transition-all duration-300 ease-in-out"
          >
            {authLabel}
          </li>
        </ul>

        <div className="flex-center gap-3">
          <div
            className={`hidden overflow-hidden transition-all duration-300 md:block ${
              searchOpen ? "w-48" : "w-0"
            }`}
          >
            <input
              type="text"
              placeholder="Search events..."
              className="w-48 rounded-full bg-gray-100 px-4 py-2 text-sm text-gray-900 outline-none transition-all focus:ring-2 focus:ring-primary"
              autoFocus={searchOpen}
            />
          </div>

          <button onClick={toggleSearch} className="hidden md:block">
            <img src="/search.svg" alt="Search" />
          </button>

          <button onClick={toggleMobileMenu} className="p-2 text-2xl text-gray-900 md:hidden">
            {mobileMenuOpen ? "x" : "="}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="absolute left-0 top-[7vh] z-40 w-full border-t border-gray-200 bg-white md:hidden">
          <div className="border-b border-gray-200 px-5 py-4">
            <input
              type="text"
              placeholder="Search events..."
              className="w-full rounded-full bg-gray-100 px-4 py-2.5 text-sm text-gray-900 outline-none transition-all focus:ring-2 focus:ring-primary"
            />
          </div>

          <ul className="py-2">
            {navLinks.map((link, index) => (
              <li
                key={index}
                className="cursor-pointer border-b border-gray-200/50 px-5 py-4 text-base font-regular text-gray-700 transition-all duration-300 ease-in-out hover:bg-gray-100"
              >
                {link.label}
              </li>
            ))}

            {user && (
              <li
                onClick={onOpenTickets}
                className="cursor-pointer border-b border-gray-200/50 px-5 py-4 text-base font-regular text-gray-700 transition-all duration-300 ease-in-out hover:bg-gray-100"
              >
                Tickets
              </li>
            )}

            {user && isAdmin && (
              <li
                onClick={onOpenAdminPanel}
                className="cursor-pointer border-b border-gray-200/50 px-5 py-4 text-base font-regular text-gray-700 transition-all duration-300 ease-in-out hover:bg-gray-100"
              >
                Admin Panel
              </li>
            )}

            <li
              onClick={handleAuthAction}
              className="cursor-pointer border-b border-gray-200/50 bg-white px-5 py-4 text-base font-bold tracking-wide text-gray-900 transition-all duration-300 ease-in-out"
            >
              {authLabel}
            </li>
          </ul>
        </div>
      )}
    </header>
  );
};

export default Navbar;
