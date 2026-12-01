"use server";

import { ApiError } from "@mono/auth";
import { apiClient } from "@/lib/session";

import { type Home, homeResponseSchema } from "../schema";

export async function getHomeAction(): Promise<Home> {
  const res = await apiClient("/v1/home", { method: "GET" }, homeResponseSchema);
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}
