import { useCallback, useEffect, useState } from "react";
import {
  archiveEvent,
  createEvent,
  fetchAdminEvents,
  restoreEvent,
  updateEvent,
  uploadEventImage,
} from "../lib/events";

export const useAdminEvents = ({ enabled = false, onEventsChanged } = {}) => {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const clearFeedback = useCallback(() => {
    setErrorMessage("");
    setSuccessMessage("");
  }, []);

  const loadEvents = useCallback(async () => {
    if (!enabled) {
      setEvents([]);
      return [];
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const loadedEvents = await fetchAdminEvents();
      setEvents(loadedEvents);
      return loadedEvents;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to load events.");
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    loadEvents();
  }, [enabled, loadEvents]);

  const createEventEntry = useCallback(
    async (payload) => {
      setIsSaving(true);
      clearFeedback();

      try {
        await createEvent(payload);
        await loadEvents();
        onEventsChanged?.();
        setSuccessMessage("Event created.");
        return true;
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Unable to create event.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [clearFeedback, loadEvents, onEventsChanged],
  );

  const updateEventEntry = useCallback(
    async (eventId, payload) => {
      setIsSaving(true);
      clearFeedback();

      try {
        await updateEvent(eventId, payload);
        await loadEvents();
        onEventsChanged?.();
        setSuccessMessage("Event updated.");
        return true;
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Unable to update event.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [clearFeedback, loadEvents, onEventsChanged],
  );

  const archiveEventEntry = useCallback(
    async (eventId) => {
      setIsSaving(true);
      clearFeedback();

      try {
        await archiveEvent(eventId);
        await loadEvents();
        onEventsChanged?.();
        setSuccessMessage("Event archived.");
        return true;
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Unable to archive event.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [clearFeedback, loadEvents, onEventsChanged],
  );

  const restoreEventEntry = useCallback(
    async (eventId) => {
      setIsSaving(true);
      clearFeedback();

      try {
        await restoreEvent(eventId);
        await loadEvents();
        onEventsChanged?.();
        setSuccessMessage("Event restored.");
        return true;
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Unable to restore event.");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [clearFeedback, loadEvents, onEventsChanged],
  );

  const uploadImage = useCallback(
    async (file) => {
      setIsUploadingImage(true);
      clearFeedback();

      try {
        const imageUrl = await uploadEventImage(file);
        setSuccessMessage("Image uploaded.");
        return imageUrl;
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Unable to upload image.");
        return null;
      } finally {
        setIsUploadingImage(false);
      }
    },
    [clearFeedback],
  );

  return {
    events,
    isLoading,
    isSaving,
    isUploadingImage,
    errorMessage,
    successMessage,
    clearFeedback,
    loadEvents,
    createEventEntry,
    updateEventEntry,
    archiveEventEntry,
    restoreEventEntry,
    uploadImage,
  };
};
