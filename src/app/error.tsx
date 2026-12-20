"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/states";
import { useTranslation } from "@/i18n/useTranslation";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error("CityPulse section error", error);
  }, [error]);

  return (
    <div className="flex min-h-[58dvh] items-center justify-center">
      <div className="w-full max-w-lg">
        <ErrorState
          title={t("error.title")}
          description={t("error.description")}
          onRetry={reset}
          retryLabel={t("error.retry")}
        />
      </div>
    </div>
  );
}
