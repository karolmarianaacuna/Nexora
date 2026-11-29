import type { Moneda, SolicitudPago } from "../../types";
import { obtenerSupabase } from "../supabase";
import { construirAporte } from "./aporte";
import type { RepositorioBolsillo } from "./tipos";

/* ------------------------------------------------------------------ */
/* Repositorio Supabase (ver supabase/migrations/001 y 002) */
/* ------------------------------------------------------------------ */

function mapearSolicitud(r: Record<string, unknown>): SolicitudPago {
  const aprobaciones = (r.aprobaciones_pago as Array<{ miembro_id: string }> | null) ?? [];
  return {
    id: r.id as string,
    metaId: r.meta_id as string,
    solicitanteId: r.solicitante_id as string,
    montoUsd: Number(r.monto_usd),
    motivo: r.motivo as string,
    destino: r.destino as string,
    estado: r.estado as SolicitudPago["estado"],
    aprobaciones: aprobaciones.map((a) => a.miembro_id),
    fecha: r.created_at as string,
    fechaEnvio: (r.enviado_at as string | null) ?? undefined,
  };
}

async function leerSolicitud(id: string): Promise<SolicitudPago> {
  const sb = obtenerSupabase();
  if (!sb) throw new Error("Supabase no está configurado");
  const { data, error } = await sb.from("solicitudes_pago").select("*, aprobaciones_pago(miembro_id)").eq("id", id).single();
  if (error || !data) throw error ?? new Error("No existe la solicitud");
  return mapearSolicitud(data);
}

export const repositorioSupabase: RepositorioBolsillo = {
  async obtener() {
    const sb = obtenerSupabase();
    if (!sb) throw new Error("Supabase no está configurado");

    const { data: auth } = await sb.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) throw new Error("No hay sesión");

    const { data: yo, error: e1 } = await sb
      .from("miembros")
      .select("familia_id")
      .eq("user_id", userId)
      .limit(1)
      .single();
    if (e1 || !yo) throw e1 ?? new Error("El usuario no pertenece a ninguna familia");

    const familiaId = yo.familia_id as string;
    const [familia, miembros, metas] = await Promise.all([
      sb.from("familias").select("id, nombre").eq("id", familiaId).single(),
      sb.from("miembros").select("*").eq("familia_id", familiaId),
      sb.from("metas").select("*").eq("familia_id", familiaId).order("created_at"),
    ]);
    const metaIds = (metas.data ?? []).map((m) => m.id as string);
    const aportes = metaIds.length
      ? await sb.from("aportes").select("*").in("meta_id", metaIds)
      : { data: [] as Record<string, unknown>[] };

    const solicitudes = metaIds.length
      ? await sb.from("solicitudes_pago").select("*, aprobaciones_pago(miembro_id)").in("meta_id", metaIds).order("created_at")
      : { data: [] as Record<string, unknown>[] };

    return {
      id: familiaId,
      nombre: (familia.data?.nombre as string) ?? "Mi familia",
      miembros: (miembros.data ?? []).map((m) => ({
        id: m.id,
        nombre: m.nombre,
        parentesco: m.user_id === userId ? "Tú" : m.etiqueta,
        pais: m.pais,
        moneda: m.moneda,
        color: m.color ?? "#9FD3CB",
        fotoUrl: m.foto_url ?? undefined,
        esUsuarioActual: m.user_id === userId,
      })),
      metas: (metas.data ?? []).map((m) => ({
        id: m.id,
        nombre: m.nombre,
        descripcion: m.descripcion ?? "",
        icono: m.icono,
        objetivoUsd: Number(m.objetivo_usd),
        aporteMensualUsd: Number(m.aporte_mensual_usd),
      })),
      aportes: (aportes.data ?? []).map((a) => ({
        id: a.id as string,
        metaId: a.meta_id as string,
        miembroId: a.miembro_id as string,
        montoLocal: Number(a.monto_local),
        moneda: a.moneda as Moneda,
        montoUsd: Number(a.monto_usd),
        tasa: Number(a.tasa),
        fecha: a.created_at as string,
        mensaje: (a.mensaje as string | null) ?? undefined,
      })),
      solicitudes: (solicitudes.data ?? []).map(mapearSolicitud),
    };
  },

  async registrarAporte(input) {
    const sb = obtenerSupabase();
    if (!sb) throw new Error("Supabase no está configurado");
    const aporte = construirAporte(input);
    const { error } = await sb.from("aportes").insert({
      id: aporte.id,
      meta_id: aporte.metaId,
      miembro_id: aporte.miembroId,
      monto_local: aporte.montoLocal,
      moneda: aporte.moneda,
      monto_usd: aporte.montoUsd,
      tasa: aporte.tasa,
      mensaje: aporte.mensaje ?? null,
    });
    if (error) throw error;
    return aporte;
  },

  async crearSolicitud(input) {
    const sb = obtenerSupabase();
    if (!sb) throw new Error("Supabase no está configurado");
    const id = crypto.randomUUID();
    const { error } = await sb.from("solicitudes_pago").insert({
      id,
      meta_id: input.metaId,
      solicitante_id: input.solicitanteId,
      monto_usd: input.montoUsd,
      motivo: input.motivo,
      destino: input.destino,
    });
    if (error) throw error;
    // quien la pide la aprueba de una vez
    const { error: e2 } = await sb.from("aprobaciones_pago").insert({ solicitud_id: id, miembro_id: input.solicitanteId });
    if (e2) throw e2;
    return leerSolicitud(id);
  },

  async aprobarSolicitud(solicitudId, miembroId) {
    const sb = obtenerSupabase();
    if (!sb) throw new Error("Supabase no está configurado");
    const { error } = await sb.from("aprobaciones_pago").insert({ solicitud_id: solicitudId, miembro_id: miembroId });
    if (error) throw error;
    // un trigger marca la solicitud como "enviado" cuando aprueban todos
    return leerSolicitud(solicitudId);
  },
};
