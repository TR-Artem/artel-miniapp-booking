type EventProps = Record<string, string | number | boolean | undefined>;

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  ym?: (...args: unknown[]) => void;
  plausible?: (event: string, options?: { props?: EventProps }) => void;
};

export function track(event: string, props: EventProps = {}): void {
  if (typeof window === "undefined") return;

  const analytics = window as AnalyticsWindow;
  analytics.dataLayer?.push({ event, ...props });

  const metrikaId = process.env.NEXT_PUBLIC_METRIKA_ID;
  if (metrikaId && analytics.ym) {
    analytics.ym(Number(metrikaId), "reachGoal", event, props);
  }

  analytics.plausible?.(event, { props });

  if (process.env.NODE_ENV !== "production") {
    console.info("[analytics]", event, props);
  }
}
