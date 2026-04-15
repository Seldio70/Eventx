import { useState } from "react";

const navLinks = [
  { label: "Home" },
  { label: "Events" },
  { label: "About" },
  { label: "Contact" },
];

const Navbar = ({
  user,
  isAdmin,
  onOpenAuthModal,
  onLogout,
  onOpenTickets,
  onOpenAdminPanel,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
          <button onClick={toggleMobileMenu} className="p-2 text-2xl text-gray-900 md:hidden">
            {mobileMenuOpen ? "x" : "="}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="absolute left-0 top-[7vh] z-40 w-full border-t border-gray-200 bg-white md:hidden">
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
