"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import {
  connectCalendarAction,
  disconnectCalendarAction,
  getCalendarAction,
  saveCalendarSettingsAction,
} from "../actions/calendar.actions";
import type { CalendarSettings } from "../schema";

export const CALENDAR_KEY = ["calendar"] as const;

const onError = (error: unknown) => toast.error(getErrorMessage(error));

export function useCalendar() {
  return useQuery({ queryKey: CALENDAR_KEY, queryFn: () => getCalendarAction() });
}

/** Asks the API for Google's consent URL and sends the browser there. */
export function useConnectCalendar() {
  return useMutation({
    mutationFn: async () => unwrapServerAction(await connectCalendarAction()),
    onSuccess: ({ url }) => window.location.assign(url),
    onError,
  });
}

export function useDisconnectCalendar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrapServerAction(await disconnectCalendarAction()),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: CALENDAR_KEY });
      toast.success("Google Calendar diputuskan");
    },
    onError,
  });
}

export function useSaveCalendarSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CalendarSettings) =>
      unwrapServerAction(await saveCalendarSettingsAction(body)),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: CALENDAR_KEY });
      toast.success("Pengaturan kalender disimpan");
    },
    onError,
  });
}
