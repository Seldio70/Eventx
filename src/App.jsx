import React, { useCallback, useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ProductViewer from "./components/ProductViewer";
import { gsap } from "gsap";
import { ScrollTrigger, SplitText } from "gsap/all";
import TermsAndFooter from "./components/TermsAndFooter";
import AuthModal from "./components/AuthModal";
import TicketsModal from "./components/TicketsModal";
import AdminPanel from "./components/AdminPanel";
import PaymentNoticeToast from "./components/PaymentNoticeToast";
import { useAuth } from "./hooks/useAuth";
import { useTickets } from "./hooks/useTickets";
import { usePaymentReturn } from "./hooks/usePaymentReturn";
import { useEvents } from "./hooks/useEvents";

gsap.registerPlugin(ScrollTrigger, SplitText);

const App = () => {
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);

  const handleSignedOut = useCallback(() => {
    setIsAdminPanelOpen(false);
  }, []);

  const handleAdminSignedIn = useCallback(() => {
    setIsAdminPanelOpen(true);
  }, []);

  const auth = useAuth({
    onSignedOut: handleSignedOut,
    onAdminSignedIn: handleAdminSignedIn,
  });

  const {
    session,
    isAdmin,
    isAdminLoading,
    isAuthModalOpen,
    isAuthLoading,
    authError,
    openAuthModal,
    closeAuthModal,
    handleGoogleSignIn,
    handleAdminSignIn,
    handleLogout: signOut,
  } = auth;

  const {
    events,
    isLoading: isEventsLoading,
    errorMessage: eventsErrorMessage,
    reloadEvents,
  } = useEvents();

  const tickets = useTickets({ session });
  const {
    isTicketsModalOpen,
    isTicketsLoading,
    ticketsError,
    paidOrders,
    resetTickets,
    fetchPaidOrders,
    openTicketsModal,
    closeTicketsModal,
  } = tickets;

  useEffect(() => {
    if (!session?.user) {
      resetTickets();
    }
  }, [resetTickets, session]);

  useEffect(() => {
    if (isAdminPanelOpen && !isAdminLoading && !isAdmin) {
      setIsAdminPanelOpen(false);
    }
  }, [isAdmin, isAdminLoading, isAdminPanelOpen]);

  const { paymentNotice, closePaymentNotice } = usePaymentReturn({
    session,
    fetchPaidOrders,
  });

  const handleLogout = useCallback(async () => {
    await signOut();
    resetTickets();
  }, [resetTickets, signOut]);

  return (
    <main>
      <Navbar
        user={session?.user || null}
        isAdmin={!isAdminLoading && isAdmin}
        onOpenAuthModal={openAuthModal}
        onLogout={handleLogout}
        onOpenTickets={openTicketsModal}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
      />

      <PaymentNoticeToast notice={paymentNotice} onClose={closePaymentNotice} />

      {isAdminPanelOpen && isAdmin ? (
        <AdminPanel
          session={session}
          onExit={() => setIsAdminPanelOpen(false)}
          onEventsChanged={reloadEvents}
        />
      ) : (
        <>
          <Hero
            events={events}
            isLoading={isEventsLoading}
            errorMessage={eventsErrorMessage}
          />
          <ProductViewer
            session={session}
            onRequireAuth={openAuthModal}
            events={events}
            isEventsLoading={isEventsLoading}
            eventsErrorMessage={eventsErrorMessage}
          />
          <TermsAndFooter />
        </>
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        onGoogleSignIn={handleGoogleSignIn}
        onAdminSignIn={handleAdminSignIn}
        isSubmitting={isAuthLoading}
        errorMessage={authError}
      />

      <TicketsModal
        isOpen={isTicketsModalOpen}
        onClose={closeTicketsModal}
        orders={paidOrders}
        isLoading={isTicketsLoading}
        errorMessage={ticketsError}
      />
    </main>
  );
};

export default App;
