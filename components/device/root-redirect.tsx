"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAppStore } from "@/lib/data/store";
import { resumeStep, stepHref } from "@/lib/onboarding";

/** Sends the user to the right place: welcome, the step to resume, or Home. */
export function RootRedirect() {
  const router = useRouter();
  const target = useAppStore((s) => {
    if (!s.startedAt && !s.onboarding.businessId) return "/welcome";
    if (!s.onboarding.completed) return stepHref(resumeStep(s));
    return "/home";
  });
  useEffect(() => {
    router.replace(target);
  }, [router, target]);
  return null;
}
