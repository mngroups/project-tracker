"use client";

import { NEXT_PARAM, sanitizeNextPath } from "@mono/auth";
import { clearAllFormDrafts } from "@mono/hooks/form-draft";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/lib/toast";

import { loginAction } from "../actions/login-action";
import type { LoginFormValues } from "../schema";

// A logout parks the previous page in `?next=`. Re-check it: a hand-crafted URL
// could put anything there.
function readCallbackPath(): string | null {
  return sanitizeNextPath(new URLSearchParams(window.location.search).get(NEXT_PARAM));
}

/** POST /logout/confirm: revokes, clears the cookies and ends the central (sso) session. */
export const LOGOUT_CONFIRM_PATH = "/logout/confirm";

/**
 * A plain form POST (a full-page navigation), not a Server Action: an action that deletes
 * the session cookies makes Next refresh the current page, whose queries then hit the BE
 * without a session and race the logout to the "Sesi berakhir" page.
 */
function submitLogout() {
  const form = document.createElement("form");
  form.method = "post";
  form.action = LOGOUT_CONFIRM_PATH;
  document.body.append(form);
  form.submit();
}

export function useAuth() {
  const router = useRouter();
  const [isLoggingOut, setLoggingOut] = useState(false);

  const loginMutation = useMutation({
    mutationFn: (values: LoginFormValues) => loginAction(values),
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      // "/" resolves the landing route from the user's permissions.
      router.replace(readCallbackPath() ?? "/");
    },
  });

  const logout = () => {
    if (isLoggingOut) return;
    setLoggingOut(true);
    // Drafts belong to this session; the page unload drops the in-memory query cache.
    clearAllFormDrafts();
    submitLogout();
  };

  return {
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    /** The last refused login (BE message + `data.reason`), for inline follow-ups. */
    loginRefusal:
      loginMutation.data && !loginMutation.data.success
        ? { reason: loginMutation.data.reason, message: loginMutation.data.message }
        : null,
    logout,
    isLoggingOut,
  };
}
