"use client";

import { useFormStatus } from "react-dom";

// Tombol submit untuk form server action. Selama aksi berjalan, tombol nonaktif dan teksnya berganti,
// jadi pengguna tahu aksinya diterima dan klik ganda tidak mengirim dua kali.
export default function TombolAksi({
  children,
  teksPending,
  className,
  disabled = false,
}: {
  children: React.ReactNode;
  teksPending: string;
  className: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className={className}>
      {pending ? teksPending : children}
    </button>
  );
}
