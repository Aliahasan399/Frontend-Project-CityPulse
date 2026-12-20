"use client";

import Link from "next/link";
import { BrandMark } from "@/components/shared/brand-mark";
import { buttonClasses } from "@/components/ui/button";
import { useTranslation } from "@/i18n/useTranslation";
import { Home, Map } from "lucide-react";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[62dvh] flex-col items-center justify-center px-4 text-center">
      <BrandMark size={48} />
      <p className="mt-6 font-display text-[13vw] leading-none font-bold tracking-[-0.05em] text-accent sm:text-8xl">
        404
      </p>
      <h1 className="mt-4 max-w-xl font-display text-2xl leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-3xl">
        {t("notFound.title")}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{t("notFound.description")}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Link href="/" className={buttonClasses("primary", "md")}>
          <Home aria-hidden="true" className="size-4" />
          {t("notFound.home")}
        </Link>
        <Link href="/explore" className={buttonClasses("outline", "md")}>
          <Map aria-hidden="true" className="size-4" />
          {t("notFound.explore")}
        </Link>
      </div>
    </div>
  );
}
