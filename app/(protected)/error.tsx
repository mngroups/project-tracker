"use client";

import { Button, TableEmptyState } from "@mono/ui";

/** Route-level error boundary inside the shell. */
export default function ProtectedError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <TableEmptyState message="Terjadi kesalahan saat memuat halaman" />
      <p className="text-muted-foreground">
        Silakan coba lagi. Jika masalah berlanjut, hubungi admin.
      </p>
      <Button variant="outline" className="min-h-10" onClick={reset}>
        Coba lagi
      </Button>
    </div>
  );
}
