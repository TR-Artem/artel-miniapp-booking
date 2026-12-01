export type BookingStatus =
  | "CONFIRMED"
  | "CANCELLED_BY_CLIENT"
  | "CANCELLED_BY_ADMIN"
  | "COMPLETED"
  | "NO_SHOW";

export type Booking = {
  id: string;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  priceKopecks: number;
  bonusUsed: number;
  bonusEarned: number;
  clientName: string;
  clientPhone: string;
  service: {
    id: string;
    name: string;
    durationMin: number;
    priceKopecks: number;
  };
  master: { id: string; name: string; specialization: string; photoUrl: string | null };
  salon: { id: string; name: string; address: string };
};

export type MeResponse = {
  client: {
    firstName: string;
    phone: string | null;
    bonusBalance: number;
  };
  bonusHistory: {
    id: string;
    amount: number;
    type: "EARN" | "SPEND" | "REFUND";
    bookingId: string | null;
    createdAt: string;
  }[];
};

export type ServicesResponse = {
  salons: { id: string; name: string; address: string; city: string }[];
  services: {
    id: string;
    salonId: string;
    category: string;
    name: string;
    description: string | null;
    priceKopecks: number;
    durationMin: number;
  }[];
};

export type MastersResponse = {
  service: {
    id: string;
    name: string;
    priceKopecks: number;
    durationMin: number;
  };
  masters: {
    id: string;
    name: string;
    specialization: string;
    photoUrl: string | null;
    salon: { id: string; name: string; address: string };
  }[];
};

export type AvailabilityResponse = {
  master: {
    id: string;
    name: string;
    specialization: string;
    salon: { id: string; name: string; address: string; timezone: string };
  };
  service: {
    id: string;
    name: string;
    durationMin: number;
    priceKopecks: number;
  };
  days: {
    date: string;
    label: string;
    slots: { startAt: string; label: string }[];
  }[];
};

export type BookingContextResponse = {
  service: {
    id: string;
    name: string;
    durationMin: number;
    priceKopecks: number;
  };
  master: { id: string; name: string; specialization: string };
  salon: { id: string; name: string; address: string };
  startAt: string;
  endAt: string;
  maxBonus: number;
  bonusBalance: number;
  client: { name: string; phone: string };
};

export type AdminBookingsResponse = {
  date: string;
  bookings: Booking[];
  summary: {
    total: number;
    cancelled: number;
    completed: number;
    byMaster: { name: string; count: number }[];
  };
};
