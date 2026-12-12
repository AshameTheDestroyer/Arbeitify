"use client";

import { ThemeProvider, ToastProvider } from "@arbeitify/ui";
import type { ReactNode } from "react";
import { I18nProvider } from "@features/i18n/I18nProvider";

export function AppProviders({ locale, children }: { locale: string; children: ReactNode }) {
    return (
        <ThemeProvider>
            <I18nProvider locale={locale}>
                <ToastProvider>{children}</ToastProvider>
            </I18nProvider>
        </ThemeProvider>
    );
}
