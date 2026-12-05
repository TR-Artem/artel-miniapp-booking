"use client";

import { useEffect, useState } from "react";

type WebApp = NonNullable<NonNullable<Window["Telegram"]>["WebApp"]>;

function getTelegramWebApp(): WebApp | undefined {
  if (typeof window === "undefined") return undefined;
  const webApp = window.Telegram?.WebApp;
  return webApp?.initData ? webApp : undefined;
}

export function haptic(style: "light" | "medium" = "light") {
  getTelegramWebApp()?.HapticFeedback?.impactOccurred(style);
}

export function useNativeMainButton({
  text,
  visible,
  enabled = true,
  onClick,
}: {
  text: string;
  visible: boolean;
  enabled?: boolean;
  onClick: () => void;
}): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    let timer: number | undefined;

    function init() {
      if (cancelled) return;
      if (!getTelegramWebApp()?.MainButton) {
        if (attempts < 30) {
          attempts += 1;
          timer = window.setTimeout(init, 100);
        }
        return;
      }
      setReady(true);
    }

    init();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const button = getTelegramWebApp()?.MainButton;
    if (!ready || !button) return;
    button.onClick(onClick);
    return () => button.offClick(onClick);
  }, [ready, onClick]);

  useEffect(() => {
    const button = getTelegramWebApp()?.MainButton;
    if (!ready || !button) return;
    button.setText(text);
    if (enabled) button.enable();
    else button.disable();
    if (visible) button.show();
    else button.hide();
  }, [ready, text, visible, enabled]);

  useEffect(() => {
    const button = getTelegramWebApp()?.MainButton;
    return () => {
      button?.hide();
    };
  }, []);

  return ready;
}
