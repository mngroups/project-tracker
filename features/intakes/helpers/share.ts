/** `0812…` / `+62 812…` → `62812…` for wa.me; null when there is nothing usable. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

/** A wa.me link with the message prefilled; without a number WhatsApp lets the sender pick a chat. */
export function whatsappLink(phone: string | null | undefined, text: string): string {
  const number = whatsappNumber(phone);
  return `https://wa.me/${number ?? ""}?text=${encodeURIComponent(text)}`;
}

export const publicFormUrl = (origin: string, token: string) => `${origin}/ajukan/${token}`;

export function clientLoginMessage(args: {
  name?: string;
  origin: string;
  email: string;
  password: string;
}): string {
  return [
    `Halo${args.name ? ` ${args.name}` : ""}, akun Anda untuk memantau project sudah siap.`,
    "",
    `Login: ${args.origin}/login`,
    `Email: ${args.email}`,
    `Password sementara: ${args.password}`,
    "",
    "Anda akan diminta mengganti password saat login pertama.",
  ].join("\n");
}
