"use client";

import { useQuery } from "@tanstack/react-query";

import { getHomeAction } from "../actions/home.actions";

export const HOME_KEY = ["home"] as const;

export function useHome() {
  return useQuery({ queryKey: HOME_KEY, queryFn: () => getHomeAction(), staleTime: 30_000 });
}
