import { SkeletonList } from "@/components/states";

/** Загрузка любого экрана, пока сервер получает данные из Supabase. */
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="h-12 w-1/2 animate-pulse rounded-control bg-muted" />
      <div className="mt-8">
        <SkeletonList rows={5} label="Загружаем данные" />
      </div>
    </main>
  );
}
