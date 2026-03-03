import { useState } from "react";

const TermsAndFooter = () => {
  const [expandedTerm, setExpandedTerm] = useState(null);

  const terms = [
    {
      title: "Ticket Purchase & Delivery",
      content: "All tickets are delivered electronically via email within 24 hours of purchase. Please ensure your email address is correct. Tickets are non-transferable and must be presented at the venue entrance. We recommend arriving at least 30 minutes before the event starts."
    },
    {
      title: "Refund & Cancellation Policy",
      content: "Tickets are non-refundable unless the event is cancelled or rescheduled. In case of cancellation, full refunds will be processed within 7-10 business days. For rescheduled events, your ticket remains valid for the new date, or you may request a refund within 14 days of the announcement."
    },
    {
      title: "Entry Requirements",
      content: "Valid photo ID matching the name on the ticket is required for entry. Age restrictions vary by event and venue. Prohibited items include professional cameras, recording devices, outside food and beverages, and weapons of any kind. The venue reserves the right to refuse entry."
    },
    {
      title: "Privacy & Data Protection",
      content: "We are committed to protecting your personal information. Your data is used solely for ticket processing and event communication. We never share your information with third parties without consent. You can request data deletion at any time by contacting our support team."
    }
  ];

  const footerLinks = {
    company: [
      "About Us",
      "Careers",
      "Press",
      "Blog",
      "Partner With Us"
    ],
    support: [
      "Help Center",
      "Contact Us",
      "FAQ",
      "Shipping Info",
      "Returns"
    ],
    legal: [
      "Terms of Service",
      "Privacy Policy",
      "Cookie Policy",
      "Accessibility"
    ]
  };

  const toggleTerm = (index) => {
    setExpandedTerm(expandedTerm === index ? null : index);
  };

  return (
    <>
      {/* TERMS & CONDITIONS SECTION */}
      <section className="container mx-auto mt-40 px-5 2xl:px-0">
        <h2 className="text-gray-900 font-semibold text-3xl lg:text-6xl mb-10">
          Terms & Conditions
        </h2>

        <div className="space-y-4">
          {terms.map((term, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl overflow-hidden border border-gray-200 hover:border-gray-200 transition-all duration-300"
            >
              {/* HEADER */}
              <button
                onClick={() => toggleTerm(index)}
                className="w-full flex items-center justify-between p-6 text-left"
              >
                <h3 className="text-gray-900 font-semibold text-lg lg:text-xl">
                  {term.title}
                </h3>
                <span className="text-gray-900 text-2xl font-light transition-transform duration-300"
                  style={{
                    transform: expandedTerm === index ? 'rotate(45deg)' : 'rotate(0deg)'
                  }}
                >
                  +
                </span>
              </button>

              {/* CONTENT */}
              <div
                className="overflow-hidden transition-all duration-300 ease-in-out"
                style={{
                  maxHeight: expandedTerm === index ? '500px' : '0px'
                }}
              >
                <div className="px-6 pb-6">
                  <p className="text-gray-600 text-base leading-relaxed">
                    {term.content}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* AGREEMENT BOX */}
        <div className="mt-10 bg-gradient-to-r from-blue-600/10 to-purple-600/10 border border-blue-600/30 rounded-2xl p-6">
          <p className="text-gray-700 text-sm leading-relaxed">
            By purchasing tickets through FunGate, you acknowledge that you have read, understood, and agree to be bound by these terms and conditions. For complete terms, please visit our{" "}
            <span className="text-blue-500 cursor-pointer hover:underline">
              legal page
            </span>.
          </p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="container mx-auto mt-40 px-5 2xl:px-0 pb-10">
        {/* TOP SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
          {/* LOGO & DESCRIPTION */}
          <div className="lg:col-span-1">
            <h2 className="text-gray-900 font-bold text-3xl mb-4">FunGate</h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              Your gateway to unforgettable experiences. Discover and book tickets to the hottest events worldwide.
            </p>
            {/* SOCIAL ICONS */}
            <div className="flex gap-4 mt-6">
              {['Facebook', 'Instagram', 'Twitter', 'YouTube'].map((social) => (
                <div
                  key={social}
                  className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center cursor-pointer hover:bg-blue-600 transition-all duration-300"
                >
                  <span className="text-gray-900 text-xs">{social[0]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* COMPANY LINKS */}
          <div>
            <h3 className="text-gray-900 font-semibold text-lg mb-4">Company</h3>
            <ul className="space-y-2.5">
              {footerLinks.company.map((link, i) => (
                <li key={i}>
                  <a
                    href="#"
                    className="text-gray-600 text-sm hover:text-gray-900 transition-colors duration-300"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* SUPPORT LINKS */}
          <div>
            <h3 className="text-gray-900 font-semibold text-lg mb-4">Support</h3>
            <ul className="space-y-2.5">
              {footerLinks.support.map((link, i) => (
                <li key={i}>
                  <a
                    href="#"
                    className="text-gray-600 text-sm hover:text-gray-900 transition-colors duration-300"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* LEGAL LINKS */}
          <div>
            <h3 className="text-gray-900 font-semibold text-lg mb-4">Legal</h3>
            <ul className="space-y-2.5">
              {footerLinks.legal.map((link, i) => (
                <li key={i}>
                  <a
                    href="#"
                    className="text-gray-600 text-sm hover:text-gray-900 transition-colors duration-300"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* DIVIDER */}
        <div className="border-t border-gray-200 my-8"></div>

        {/* BOTTOM SECTION */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <p className="text-gray-600 text-sm text-center lg:text-left">
            © 2026 FunGate. All rights reserved. Made with{" "}
            <span className="text-red-500">♥</span> for event lovers.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 text-sm">
            <a href="#" className="text-gray-600 hover:text-blue-500 transition-colors duration-300">
              Privacy Policy
            </a>
            <span className="text-gray-600">•</span>
            <a href="#" className="text-gray-600 hover:text-blue-500 transition-colors duration-300">
              Terms of Service
            </a>
            <span className="text-gray-600">•</span>
            <a href="#" className="text-gray-600 hover:text-blue-500 transition-colors duration-300">
              Cookie Settings
            </a>
          </div>
        </div>
      </footer>
    </>
  );
};

export default TermsAndFooter;
