const url =
  process.env.HEALTH_URL ||
  "https://artel-miniapp-booking.vercel.app/api/health";

const response = await fetch(url, { cache: "no-store" });
const data = await response.json().catch(() => ({}));

if (!response.ok || data.ok !== true) {
  console.error(`Health check failed: ${response.status}`, data);
  process.exit(1);
}

console.log(`Health OK — ${url} — ${data.time}`);
