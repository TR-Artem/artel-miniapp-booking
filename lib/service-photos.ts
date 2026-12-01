const SERVICE_PHOTOS: Record<string, string> = {
  Стрижка: "/services/cut.jpg",
  Окрашивание: "/services/color.jpg",
  Укладка: "/services/styling.jpg",
  Маникюр: "/services/manicure.jpg",
  Педикюр: "/services/pedicure.jpg",
  Массаж: "/services/massage.jpg",
};

export function servicePhotoUrl(name: string): string | null {
  return SERVICE_PHOTOS[name] ?? null;
}
