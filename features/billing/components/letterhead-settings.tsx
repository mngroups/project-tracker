"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Checkbox,
  FloatingInput,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  PageHeader,
  Skeleton,
} from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { ImageUp, Loader2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";

import {
  fromLayoutForm,
  type LayoutFormValues,
  layoutFormSchema,
  toLayoutForm,
} from "../helpers/forms";
import { useLetterheadMutations, useLetterheads, useUploadLetterhead } from "../hooks/use-billing";
import { DEFAULT_LAYOUT, type Letterhead } from "../schema";
import { LetterheadPreview } from "./letterhead-preview";

const SECTION = "space-y-3 rounded-2xl border bg-card p-4 md:p-6";

const FIELDS: { name: keyof Omit<LayoutFormValues, "logo_first_page_only">; label: string }[][] = [
  [
    { name: "logo_x", label: "Logo dari kiri (mm)" },
    { name: "logo_y", label: "Logo dari atas (mm)" },
    { name: "logo_max_height", label: "Tinggi maks. logo (mm)" },
    { name: "logo_max_width", label: "Lebar maks. logo (mm)" },
  ],
  [
    { name: "top", label: "Margin atas (mm)" },
    { name: "bottom", label: "Margin bawah (mm)" },
    { name: "left", label: "Margin kiri (mm)" },
    { name: "right", label: "Margin kanan (mm)" },
  ],
];

function UploadField({ current }: { current: Letterhead | null }) {
  const upload = useUploadLetterhead();
  return (
    <div className="space-y-2">
      <label
        htmlFor="letterhead-file"
        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border bg-background px-4 text-sm font-medium focus-within:ring-2 focus-within:ring-ring hover:bg-accent"
      >
        {upload.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ImageUp className="size-4" />
        )}
        {current ? "Ganti template" : "Unggah template"}
        <input
          id="letterhead-file"
          type="file"
          accept="image/png,image/jpeg"
          aria-label="Unggah template"
          className="sr-only"
          disabled={upload.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) upload.mutate({ file, layout: current?.layout ?? DEFAULT_LAYOUT });
          }}
        />
      </label>
      <p className="text-xs text-muted-foreground">
        PNG atau JPG ukuran A4 tegak, tanpa logo: logo diambil dari profil organisasi.
      </p>
      {upload.isError && (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(upload.error)}
        </p>
      )}
    </div>
  );
}

/** Pengaturan → Template dokumen: background image, logo slot and margins, with a live preview. */
export function LetterheadSettingsPage() {
  const { data, isLoading } = useLetterheads();
  const { setLayout } = useLetterheadMutations();
  const current = data?.find((l) => l.doc_type === null) ?? null;
  const form = useForm<LayoutFormValues>({
    resolver: zodResolver(layoutFormSchema),
    mode: "onChange",
    defaultValues: toLayoutForm(DEFAULT_LAYOUT),
  });
  useEffect(() => {
    if (current) form.reset(toLayoutForm(current.layout));
  }, [current, form]);
  const values = useWatch({ control: form.control }) as LayoutFormValues;
  const parsed = layoutFormSchema.safeParse(values);
  const previewLayout = parsed.success ? fromLayoutForm(parsed.data) : null;

  const submit = form.handleSubmit((v) => {
    if (current) setLayout.mutate({ id: current.id, layout: fromLayoutForm(v) });
  });

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 space-y-6">
      <PageHeader
        title="Template dokumen"
        subtitle="Kop surat untuk invoice dan dokumen project"
        linkComponent={Link}
      />
      {isLoading ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div className="min-w-0 space-y-6">
            <section className={SECTION} aria-labelledby="letterhead-image">
              <h2 id="letterhead-image" className="text-base font-semibold">
                Gambar latar
              </h2>
              {current ? (
                // biome-ignore lint/performance/noImgElement: a presigned S3 URL; next/image would proxy and cache it
                <img
                  src={current.url}
                  alt="Template saat ini"
                  className="aspect-[210/297] w-32 rounded-md border object-cover"
                />
              ) : (
                <div className="rounded-xl border border-dashed p-4 text-sm">
                  <p className="font-medium">Belum ada template</p>
                  <p className="text-muted-foreground">
                    Dokumen memakai halaman putih dengan logo dan nama organisasi.
                  </p>
                </div>
              )}
              <UploadField current={current} />
            </section>
            <Form {...form}>
              <form onSubmit={submit} className={SECTION} aria-labelledby="letterhead-layout">
                <h2 id="letterhead-layout" className="text-base font-semibold">
                  Tata letak
                </h2>
                {FIELDS.map((group) => (
                  <div key={group[0]?.name} className="grid gap-3 sm:grid-cols-2">
                    {group.map((f) => (
                      <FloatingInput
                        key={f.name}
                        control={form.control}
                        name={f.name}
                        label={f.label}
                        aria-label={f.label}
                        inputMode="decimal"
                      />
                    ))}
                  </div>
                ))}
                <FormField
                  control={form.control}
                  name="logo_first_page_only"
                  render={({ field }) => (
                    <FormItem className="flex min-h-10 items-center gap-3">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(v) => field.onChange(v === true)}
                          className="size-5"
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Logo hanya di halaman pertama</FormLabel>
                    </FormItem>
                  )}
                />
                {!current && (
                  <p className="text-xs text-muted-foreground">
                    Tata letak disimpan bersama template. Unggah template dulu.
                  </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-10"
                    onClick={() =>
                      form.reset(toLayoutForm(DEFAULT_LAYOUT), { keepDefaultValues: true })
                    }
                  >
                    <RotateCcw />
                    Kembalikan default
                  </Button>
                  <Button
                    type="submit"
                    className="min-h-10"
                    disabled={!current || setLayout.isPending || !form.formState.isValid}
                  >
                    {setLayout.isPending && <Loader2 className="animate-spin" />}
                    Simpan tata letak
                  </Button>
                </div>
              </form>
            </Form>
          </div>
          <section className="min-w-0 space-y-2" aria-label="Pratinjau">
            <h2 className="text-base font-semibold">Pratinjau</h2>
            <LetterheadPreview layout={previewLayout} />
          </section>
        </div>
      )}
    </div>
  );
}
