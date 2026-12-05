export const SERVICE_TABS = [
  { id: "all", label: "Все", names: [] as string[] },
  { id: "color", label: "Окрашивание", names: ["Окрашивание"] },
  { id: "hair", label: "Стрижки и укладка", names: ["Стрижка", "Укладка"] },
  { id: "nails", label: "Ногтевой сервис", names: ["Маникюр", "Педикюр"] },
  { id: "massage", label: "Массаж", names: ["Массаж"] },
] as const;

export type TabId = (typeof SERVICE_TABS)[number]["id"];

const FEATURED_NAMES = ["Окрашивание", "Массаж"];

export function tabMatches(tab: TabId, serviceName: string): boolean {
  if (tab === "all") return true;
  const definition = SERVICE_TABS.find((item) => item.id === tab);
  return definition ? (definition.names as readonly string[]).includes(serviceName) : false;
}

export function isFeaturedService(serviceName: string): boolean {
  return FEATURED_NAMES.includes(serviceName);
}
