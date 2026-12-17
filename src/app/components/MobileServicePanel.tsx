"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";

const MOBILE_SERVICES = [
  {
    name: "Diagnóstico OBD / Falla",
    desc: "Escáner computarizado, lectura de códigos y revisión general en sitio.",
  },
  {
    name: "Frenos y Suspensión",
    desc: "Balatas, discos, calipers, ruido en suspensión y revisión de seguridad.",
  },
  {
    name: "Cambio de Aceite / Preventivo",
    desc: "Aceite, filtro, niveles de fluidos y mantenimiento programado.",
  },
  {
    name: "Sistema Eléctrico / Arranque",
    desc: "Batería, alternador, marcha, fusibles y fallas de encendido.",
  },
  {
    name: "Aire Acondicionado / Enfriamiento",
    desc: "Diagnóstico de compresor, fugas, radiador y carga de refrigerante.",
  },
];

export function MobileServicePanel({
  activeSection,
  onSelectSection,
}: {
  activeSection?: "servicios" | "solicitar" | "vehiculos" | "calificaciones";
  onSelectSection?: (
    section: "servicios" | "solicitar" | "vehiculos" | "calificaciones"
  ) => void;
}) {
  const data = useQuery(api.mobile.getMobilePortalData);
  const addRetailVehicle = useMutation(api.mobile.addRetailVehicle);
  const createMobileBooking = useMutation(api.mobile.createMobileBooking);
  const acceptMobileBooking = useMutation(api.mobile.acceptMobileBooking);
  const updateMobileBooking = useMutation(api.mobile.updateMobileBooking);
  const rateMobileBooking = useMutation(api.mobile.rateMobileBooking);
  const generateUploadUrl = useMutation(api.shop.generateUploadUrl);

  const [nickname, setNickname] = useState("");
  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [engine, setEngine] = useState("");
  const [plateOrVin, setPlateOrVin] = useState("");
  const [savingVehicle, setSavingVehicle] = useState(false);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [serviceType, setServiceType] = useState("Diagnóstico OBD / Falla");
  const [address, setAddress] = useState("");
  const [problemDescription, setProblemDescription] = useState("");
  const [creatingBooking, setCreatingBooking] = useState(false);

  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [statusDraft, setStatusDraft] = useState<
    | "Disponible"
    | "Aceptada"
    | "En Camino"
    | "En Proceso"
    | "Completada"
    | "Cancelada"
  >("En Proceso");
  const [diagnosisDraft, setDiagnosisDraft] = useState("");
  const [workPerformedDraft, setWorkPerformedDraft] = useState("");
  const [partsUsedDraft, setPartsUsedDraft] = useState("");
  const [damagedStorageId, setDamagedStorageId] = useState<
    Id<"_storage"> | undefined
  >(undefined);
  const [newPartStorageId, setNewPartStorageId] = useState<
    Id<"_storage"> | undefined
  >(undefined);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);

  const [ratingDraft, setRatingDraft] = useState<Record<string, number>>({});
  const [ratingCommentDraft, setRatingCommentDraft] = useState<
    Record<string, string>
  >({});
  const [savingRatingId, setSavingRatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (data === undefined) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Cargando servicio a domicilio...
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
        Inicia sesión para gestionar tu garage, solicitar mecánica a domicilio o
        ver órdenes disponibles.
      </div>
    );
  }

  const {
    currentUser,
    myVehicles,
    availableOrders,
    myAcceptedOrders,
    myClientBookings,
    allBookings,
  } = data;

  const isMechanicOrAdmin =
    currentUser.role === "admin" ||
    currentUser.role === "mechanic" ||
    currentUser.role === "mobile_mechanic";

  const isRetailView = Boolean(activeSection);
  const effectiveVehicleId =
    selectedVehicleId || (myVehicles[0]?._id ? String(myVehicles[0]._id) : "");

  const completedBookings = myClientBookings.filter(
    (b) => b.status === "Completada"
  );

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    if (!year.trim() || !make.trim() || !model.trim()) return;
    setSavingVehicle(true);
    setFeedback(null);
    try {
      const createdId = await addRetailVehicle({
        nickname: nickname || undefined,
        year,
        make,
        model,
        engine: engine || undefined,
        plateOrVin: plateOrVin || undefined,
      });
      setSelectedVehicleId(String(createdId));
      setNickname("");
      setYear("");
      setMake("");
      setModel("");
      setEngine("");
      setPlateOrVin("");
      setFeedback("Vehículo agregado a tu garage.");
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Error al guardar vehículo."
      );
    } finally {
      setSavingVehicle(false);
    }
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveVehicleId) {
      setFeedback("Primero agrega o selecciona un vehículo en Mis vehículos.");
      return;
    }
    if (
      !clientName.trim() ||
      !clientPhone.trim() ||
      !address.trim() ||
      !problemDescription.trim()
    ) {
      return;
    }
    setCreatingBooking(true);
    setFeedback(null);
    try {
      await createMobileBooking({
        vehicleId: effectiveVehicleId as Id<"retailVehicles">,
        clientName: clientName || currentUser.name,
        clientPhone,
        serviceType,
        address,
        problemDescription,
      });
      setAddress("");
      setProblemDescription("");
      setFeedback("Solicitud enviada. Un mecánico la tomará pronto.");
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Error al enviar solicitud."
      );
    } finally {
      setCreatingBooking(false);
    }
  }

  async function handleAcceptOrder(bookingId: Id<"mobileBookings">) {
    setFeedback(null);
    try {
      const res = await acceptMobileBooking({ bookingId });
      setFeedback(`Orden #${res.bookingCode} tomada.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "No se pudo tomar la orden."
      );
    }
  }

  function openSheetEditor(booking: (typeof allBookings)[number]) {
    setActiveBookingId(String(booking._id));
    setStatusDraft(booking.status);
    setDiagnosisDraft(booking.mechanicDiagnosis ?? "");
    setWorkPerformedDraft(booking.workPerformed ?? "");
    setPartsUsedDraft(booking.partsUsed ?? "");
    setDamagedStorageId(booking.damagedPartStorageId);
    setNewPartStorageId(booking.newPartStorageId);
  }

  async function handlePhotoUpload(file: File, target: "damaged" | "new") {
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const uploadUrl = await generateUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "image/jpeg" },
        body: file,
      });
      const json = await res.json();
      if (target === "damaged") {
        setDamagedStorageId(json.storageId as Id<"_storage">);
      } else {
        setNewPartStorageId(json.storageId as Id<"_storage">);
      }
      setFeedback(
        target === "damaged"
          ? "Foto de pieza dañada subida."
          : "Foto de pieza nueva subida."
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Error al subir foto.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSaveSheet(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBookingId) return;
    setSavingSheet(true);
    setFeedback(null);
    try {
      await updateMobileBooking({
        bookingId: activeBookingId as Id<"mobileBookings">,
        status: statusDraft,
        mechanicDiagnosis: diagnosisDraft,
        workPerformed: workPerformedDraft,
        partsUsed: partsUsedDraft,
        damagedPartStorageId: damagedStorageId,
        newPartStorageId: newPartStorageId,
      });
      setActiveBookingId(null);
      setFeedback("Ficha técnica y estado actualizados.");
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Error al guardar ficha."
      );
    } finally {
      setSavingSheet(false);
    }
  }

  async function handleSaveRating(bookingId: Id<"mobileBookings">) {
    const stars = ratingDraft[String(bookingId)] ?? 5;
    const comment = ratingCommentDraft[String(bookingId)] ?? "";
    setSavingRatingId(String(bookingId));
    setFeedback(null);
    try {
      await rateMobileBooking({
        bookingId,
        rating: stars,
        ratingComment: comment,
      });
      setFeedback("¡Gracias! Tu calificación fue guardada.");
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Error al guardar calificación."
      );
    } finally {
      setSavingRatingId(null);
    }
  }

  const mechanicQueue =
    currentUser.role === "admin" ? allBookings : myAcceptedOrders;

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm font-medium text-purple-900">
          {feedback}
        </div>
      )}

      {/* TABLERO TIPO UBER (SOLO MECÁNICOS Y ADMIN) */}
      {!isRetailView && isMechanicOrAdmin && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Órdenes a Domicilio Disponibles
                </h2>
                <p className="text-xs text-slate-500">
                  Aceptación atómica: el primero que toma la orden la bloquea
                  para sí.
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                {availableOrders.length} disponibles
              </span>
            </div>

            {availableOrders.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                No hay órdenes a domicilio pendientes por tomar en este momento.
              </p>
            ) : (
              <div className="space-y-3">
                {availableOrders.map((ord) => (
                  <div
                    key={ord._id}
                    className="rounded-xl border border-slate-200 p-4 transition hover:border-purple-300"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-purple-700">
                        #{ord.bookingCode} · {ord.serviceType}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {ord.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {ord.vehicleSummary}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Dirección: {ord.address} · Cliente: {ord.clientName} (
                      {ord.clientPhone})
                    </p>
                    <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                      {ord.problemDescription}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAcceptOrder(ord._id)}
                      className="mt-3 w-full rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"
                    >
                      Tomar Orden
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {currentUser.role === "admin"
                    ? "Todas las Órdenes a Domicilio"
                    : "Mis Órdenes Tomadas"}
                </h2>
                <p className="text-xs text-slate-500">
                  Actualiza el estado de ruta y documenta con fotos de pieza
                  dañada y nueva.
                </p>
              </div>
              <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-800">
                {mechanicQueue.length} órdenes
              </span>
            </div>

            {mechanicQueue.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                Aún no has tomado ninguna orden a domicilio.
              </p>
            ) : (
              <div className="space-y-3">
                {mechanicQueue.map((ord) => (
                  <div
                    key={ord._id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        #{ord.bookingCode} · {ord.vehicleSummary}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                        {ord.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Dirección: {ord.address}
                      {ord.acceptedByMechanicName
                        ? ` · Mecánico: ${ord.acceptedByMechanicName}`
                        : ""}
                    </p>
                    <p className="mt-1 text-xs text-slate-700">
                      Falla: {ord.problemDescription}
                    </p>

                    {(ord.damagedPartUrl || ord.newPartUrl) && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {ord.damagedPartUrl && (
                          <div>
                            <p className="mb-1 text-[11px] font-semibold text-slate-500">
                              Pieza Dañada
                            </p>
                            <img
                              src={ord.damagedPartUrl}
                              alt="Pieza dañada"
                              className="h-24 w-full rounded-lg border border-slate-200 object-cover"
                            />
                          </div>
                        )}
                        {ord.newPartUrl && (
                          <div>
                            <p className="mb-1 text-[11px] font-semibold text-slate-500">
                              Pieza Nueva
                            </p>
                            <img
                              src={ord.newPartUrl}
                              alt="Pieza nueva"
                              className="h-24 w-full rounded-lg border border-slate-200 object-cover"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => openSheetEditor(ord)}
                      className="mt-3 w-full rounded-xl border border-purple-700 px-4 py-2 text-xs font-bold text-purple-800 hover:bg-purple-50"
                    >
                      Actualizar Estado / Ficha Técnica con Fotos
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* EDITOR DE FICHA TÉCNICA (MECÁNICOS Y ADMIN) */}
      {!isRetailView && activeBookingId && (
        <form
          onSubmit={handleSaveSheet}
          className="space-y-4 rounded-2xl border-2 border-purple-600 bg-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Ficha Técnica y Estado de Orden a Domicilio
            </h3>
            <button
              type="button"
              onClick={() => setActiveBookingId(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cerrar
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Estado del Servicio
              </label>
              <select
                value={statusDraft}
                onChange={(e) =>
                  setStatusDraft(e.target.value as typeof statusDraft)
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Aceptada">Aceptada</option>
                <option value="En Camino">En Camino</option>
                <option value="En Proceso">En Proceso</option>
                <option value="Completada">Completada</option>
                <option value="Cancelada">Cancelada</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Piezas Utilizadas
              </label>
              <input
                type="text"
                value={partsUsedDraft}
                onChange={(e) => setPartsUsedDraft(e.target.value)}
                placeholder="Ej. Balatas delanteras, sensor MAF"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Diagnóstico del Mecánico
            </label>
            <textarea
              rows={2}
              value={diagnosisDraft}
              onChange={(e) => setDiagnosisDraft(e.target.value)}
              placeholder="Causa raíz encontrada en la inspección..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Trabajo Realizado
            </label>
            <textarea
              rows={2}
              value={workPerformedDraft}
              onChange={(e) => setWorkPerformedDraft(e.target.value)}
              placeholder="Detalle de la reparación o mantenimiento ejecutado..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Foto de Pieza Dañada
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePhotoUpload(file, "damaged");
                }}
                className="text-xs"
              />
              {damagedStorageId && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                  Foto dañada lista para guardar
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Foto de Pieza Nueva Instalada
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePhotoUpload(file, "new");
                }}
                className="text-xs"
              />
              {newPartStorageId && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                  Foto nueva lista para guardar
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveBookingId(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingSheet || uploadingPhoto}
              className="rounded-xl bg-purple-700 px-5 py-2 text-xs font-bold text-white hover:bg-purple-800 disabled:opacity-50"
            >
              {savingSheet ? "Guardando..." : "Guardar Ficha Técnica"}
            </button>
          </div>
        </form>
      )}

      {/* 1. VER SERVICIOS (PÚBLICO) */}
      {activeSection === "servicios" && (
        <section className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MOBILE_SERVICES.map((svc) => (
              <div
                key={svc.name}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {svc.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {svc.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setServiceType(svc.name);
                    onSelectSection?.("solicitar");
                  }}
                  className="w-full rounded-xl bg-purple-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-800"
                >
                  Solicitar este servicio
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. MIS VEHÍCULOS (PÚBLICO O VISTA COMPLETA) */}
      {(!isRetailView || activeSection === "vehiculos") && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Mis Vehículos</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Registra tus vehículos para solicitar servicios a domicilio y llevar
            su historial.
          </p>

          <form onSubmit={handleAddVehicle} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Apodo (opcional)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="Año (ej. 2019)"
                required
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="Marca (ej. Nissan)"
                required
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Modelo (ej. Altima)"
                required
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                placeholder="Motor (opcional)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={plateOrVin}
                onChange={(e) => setPlateOrVin(e.target.value)}
                placeholder="Placa o VIN (opcional)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingVehicle}
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {savingVehicle ? "Guardando..." : "Añadir Vehículo"}
            </button>
          </form>

          <div className="mt-5 space-y-2">
            {myVehicles.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                Aún no tienes vehículos registrados.
              </p>
            ) : (
              myVehicles.map((v) => (
                <div
                  key={v._id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <span className="font-bold text-slate-900">
                      {v.nickname ? `"${v.nickname}" · ` : ""}
                      {v.year} {v.make} {v.model}
                    </span>
                    {(v.engine || v.plateOrVin) && (
                      <p className="text-xs text-slate-500">
                        {[v.engine, v.plateOrVin].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* 3. SOLICITAR SERVICIO (PÚBLICO O VISTA COMPLETA) */}
      {(!isRetailView || activeSection === "solicitar") && (
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Solicitar Servicio a Domicilio
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Selecciona tu vehículo, indica la dirección y describe el
              problema.
            </p>

            <form onSubmit={handleCreateBooking} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Vehículo
                </label>
                <select
                  value={effectiveVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {myVehicles.length === 0 ? (
                    <option value="">
                      Primero agrega un vehículo en Mis vehículos
                    </option>
                  ) : (
                    myVehicles.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.nickname ? `"${v.nickname}" ` : ""}
                        {v.year} {v.make} {v.model}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Tu nombre"
                  required
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="Teléfono de contacto"
                  required
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {MOBILE_SERVICES.map((svc) => (
                  <option key={svc.name} value={svc.name}>
                    {svc.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Dirección exacta (calle, ciudad, ZIP)"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />

              <textarea
                rows={3}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="Describe qué falla presenta el vehículo..."
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />

              <button
                type="submit"
                disabled={creatingBooking || myVehicles.length === 0}
                className="w-full rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-purple-800 disabled:opacity-50"
              >
                {creatingBooking
                  ? "Enviando..."
                  : "Enviar Solicitud a Domicilio"}
              </button>
            </form>
          </div>

          {myClientBookings.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-base font-bold text-slate-900">
                Mis Solicitudes y Ficha Técnica
              </h3>
              <div className="space-y-4">
                {myClientBookings.map((b) => (
                  <div
                    key={b._id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-purple-800">
                        #{b.bookingCode} · {b.vehicleSummary}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
                        {b.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Servicio: {b.serviceType} · Dirección: {b.address}
                      {b.acceptedByMechanicName
                        ? ` · Mecánico: ${b.acceptedByMechanicName}`
                        : ""}
                    </p>
                    <p className="mt-2 text-xs text-slate-700">
                      Reporte inicial: {b.problemDescription}
                    </p>

                    {(b.mechanicDiagnosis || b.workPerformed || b.partsUsed) && (
                      <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-800">
                        {b.mechanicDiagnosis && (
                          <p>
                            <span className="font-bold">Diagnóstico:</span>{" "}
                            {b.mechanicDiagnosis}
                          </p>
                        )}
                        {b.workPerformed && (
                          <p>
                            <span className="font-bold">Trabajo realizado:</span>{" "}
                            {b.workPerformed}
                          </p>
                        )}
                        {b.partsUsed && (
                          <p>
                            <span className="font-bold">Piezas utilizadas:</span>{" "}
                            {b.partsUsed}
                          </p>
                        )}
                      </div>
                    )}

                    {(b.damagedPartUrl || b.newPartUrl) && (
                      <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
                        {b.damagedPartUrl && (
                          <div>
                            <p className="mb-1 text-[11px] font-semibold text-slate-500">
                              Pieza Dañada
                            </p>
                            <img
                              src={b.damagedPartUrl}
                              alt="Pieza dañada"
                              className="h-28 w-full rounded-lg border border-slate-200 object-cover"
                            />
                          </div>
                        )}
                        {b.newPartUrl && (
                          <div>
                            <p className="mb-1 text-[11px] font-semibold text-slate-500">
                              Pieza Nueva
                            </p>
                            <img
                              src={b.newPartUrl}
                              alt="Pieza nueva"
                              className="h-28 w-full rounded-lg border border-slate-200 object-cover"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. CALIFICACIONES (PÚBLICO) */}
      {activeSection === "calificaciones" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Calificaciones de Servicios
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Califica de 1 a 5 estrellas los servicios que ya fueron completados.
          </p>

          {completedBookings.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              Aún no tienes servicios completados para calificar.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {completedBookings.map((b) => {
                const selectedStars = ratingDraft[String(b._id)] ?? b.rating ?? 5;
                const commentVal =
                  ratingCommentDraft[String(b._id)] ?? b.ratingComment ?? "";
                return (
                  <div
                    key={b._id}
                    className="rounded-xl border border-slate-200 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        #{b.bookingCode} · {b.vehicleSummary}
                      </span>
                      <span className="text-xs text-slate-500">
                        {b.serviceType}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setRatingDraft((prev) => ({
                              ...prev,
                              [String(b._id)]: star,
                            }))
                          }
                          className={`rounded-lg px-3 py-1.5 text-sm font-bold border transition ${
                            star <= selectedStars
                              ? "bg-amber-400 border-amber-500 text-slate-900"
                              : "bg-slate-50 border-slate-200 text-slate-400"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                      <span className="text-xs font-semibold text-slate-600 ml-1">
                        {selectedStars} / 5
                      </span>
                    </div>

                    <textarea
                      rows={2}
                      value={commentVal}
                      onChange={(e) =>
                        setRatingCommentDraft((prev) => ({
                          ...prev,
                          [String(b._id)]: e.target.value,
                        }))
                      }
                      placeholder="Cuéntanos cómo fue tu experiencia (opcional)..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />

                    <button
                      type="button"
                      disabled={savingRatingId === String(b._id)}
                      onClick={() => handleSaveRating(b._id)}
                      className="rounded-xl bg-purple-700 px-4 py-2 text-xs font-bold text-white hover:bg-purple-800 disabled:opacity-50"
                    >
                      {savingRatingId === String(b._id)
                        ? "Guardando..."
                        : b.rating
                        ? "Actualizar calificación"
                        : "Guardar calificación"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
