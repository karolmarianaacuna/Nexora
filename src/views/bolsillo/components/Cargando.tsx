export function Cargando() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-5" aria-busy="true" aria-label="Cargando">
      <div className="h-8 w-40 animate-pulse rounded-xl bg-nexus-50" />
      <div className="h-8 w-64 animate-pulse rounded-xl bg-nexus-50" />
      <div className="mx-auto aspect-square w-64 animate-pulse rounded-full bg-nexus-50" />
      <div className="h-28 animate-pulse rounded-3xl bg-nexus-50" />
    </div>
  );
}
