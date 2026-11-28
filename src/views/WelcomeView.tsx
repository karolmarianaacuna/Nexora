/** Vista inicial mínima. Las demás vistas se crean en archivos separados. */
export function WelcomeView() {
  return (
    <main className="flex min-h-full items-center justify-center bg-white px-6 text-center">
      <h1 className="text-5xl font-extrabold tracking-tight text-petroleo">
        Hola, <span className="text-coral">mundo.</span>
      </h1>
    </main>
  )
}
