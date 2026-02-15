import { useCallback, useEffect, useState } from "react";
import { fetchPublicEvents } from "../lib/events";

export const useEvents = () => {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const reloadEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const loadedEvents = await fetchPublicEvents();
      setEvents(loadedEvents);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to load events.");
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadEvents();
  }, [reloadEvents]);

  return {
    events,
    isLoading,
    errorMessage,
    reloadEvents,
  };
};
