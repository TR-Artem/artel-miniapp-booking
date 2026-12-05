export const SALON_PHONE = "+7 495 000-00-00";
export const SALON_PHONE_HREF = "tel:+74950000000";

export function mapUrl(address: string): string {
  return `https://yandex.ru/maps/?text=${encodeURIComponent(address)}`;
}

export const SALON_CLOSES_AT = "20:00";
