import { Button, TableEmptyState } from "@mono/ui";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <TableEmptyState message="Halaman tidak ditemukan" />
      <p className="text-muted-foreground">
        Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.
      </p>
      <Button asChild className="min-h-10">
        <Link href="/">Kembali ke beranda</Link>
      </Button>
    </main>
  );
}
