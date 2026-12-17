"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Show, SignInButton, UserButton, useUser } from "@clerk/nextjs";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import VoiceDiagnosticInput from "./components/VoiceDiagnosticInput";
import { MobileServicePanel } from "./components/MobileServicePanel";
import {
  LayoutDashboard,
  Truck,
  ClipboardList,
  Package,
  Wrench,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  UserCheck,
  X,
  Users,
  DollarSign,
  Activity,
  FileText,
  Settings,
  BarChart3,
  Menu,
  Bell,
  CarFront,
  ArrowUpRight,
  Boxes,
  ShieldCheck,
  LogIn,
  Camera,
  Receipt,
  Printer,
  Send,
  MessageSquare,
  Filter,
  Zap,
  CalendarCheck,
  PlayCircle,
  Star,
} from "lucide-react";

const LOCATIONS = [
  "Bahía 01",
  "Bahía 02",
  "Bahía 03",
  "Bahía 04",
  "Patio P-01",
  "Patio P-02",
  "Patio P-03",
  "Patio P-04",
  "En Ruta",
] as const;

type LocationType = (typeof LOCATIONS)[number];

const STATUSES = [
  "Solicitud Nueva",
  "En Diagnóstico",
  "En Servicio",
  "Esperando Piezas",
  "Listo",
] as const;

type StatusType = (typeof STATUSES)[number];

type TabType =
  | "dashboard"
  | "bays"
  | "orders"
  | "inventory"
  | "clientPortal"
  | "fleet"
  | "adminClients"
  | "adminMechanics"
  | "adminReports"
  | "adminSettings";

const FLEET_USERNAMES: Record<string, string> = {
  purplerunn: "Purple Runn",
  alpimex: "Alpimex",
  ptlogistics: "PT Logistcs",
  hiddenarrow: "Hidden Arrow",
  dksttrucks: "Dskt Trucks",
  summet: "Summet Delivery",
  northwest: "NORTH WEST",
};

const normalizeId = (value?: string | null) =>
  (value ?? "").trim().toLowerCase();

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const getTruckImage = (truck?: {
  resolvedPhoto?: string | null;
  makeModel?: string;
} | null) => {
  if (truck?.resolvedPhoto) return truck.resolvedPhoto;
  return "/images/MechanicsSolutions-banner.png";
};

const LANDING_SERVICES = [
  {
    title: "Cambios de Aceite",
    subtitle:
      "Lubricación, cambio de filtro, revisión de niveles y fluidos de motor.",
    badge: "MANTENIMIENTO",
    icon: (
      <svg
        className="w-12 h-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M12 2.8C8.5 7.4 6 10.7 6 14a6 6 0 0 0 12 0c0-3.3-2.5-6.6-6-11.2Z"
          stroke="#0866df"
        />
        <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" stroke="#0866df" />
        <path d="m13.5 6 4.5 4.5" stroke="#061a3b" strokeWidth="2" />
        <path d="m16 4.5 1.5 1.5" stroke="#061a3b" strokeWidth="2" />
      </svg>
    ),
  },
  {
    title: "Frenos",
    subtitle:
      "Reemplazo de balatas, discos, líquido de freno y revisión de calipers.",
    badge: "SEGURIDAD",
    icon: (
      <svg
        className="w-12 h-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="8.5" stroke="#061a3b" />
        <circle cx="12" cy="12" r="4" stroke="#0866df" />
        <path
          d="M12 3.5v2.5M12 18v2.5M3.5 12h2.5M18 12h2.5"
          stroke="#061a3b"
        />
        <path
          d="M17.5 7.5c1.8 1.8 2.5 4.2 2 6.5"
          stroke="#0866df"
          strokeWidth="2.2"
        />
        <circle cx="12" cy="12" r="1.2" fill="#0866df" />
      </svg>
    ),
  },
  {
    title: "Diagnóstico Avanzado",
    subtitle:
      "Escáner computarizado, lectura de códigos de falla y análisis de motor.",
    badge: "TECNOLOGÍA",
    icon: (
      <svg
        className="w-12 h-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="4" width="18" height="13" rx="2" stroke="#061a3b" />
        <path d="M7 17v2M17 17v2M10 19h4" stroke="#061a3b" />
        <path
          d="M6 8.5h3.5l1.5-2.5 1.5 5.5 1.2-3.5h4.3"
          stroke="#0866df"
          strokeWidth="2"
        />
        <circle cx="12" cy="12" r="0.8" fill="#0866df" />
      </svg>
    ),
  },
  {
    title: "Electricidad Automotriz",
    subtitle:
      "Alternadores, marcha, sistema de arranque, batería y fallas de cableado.",
    badge: "SISTEMA ELÉCTRICO",
    icon: (
      <svg
        className="w-12 h-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="6" width="18" height="13" rx="2" stroke="#061a3b" />
        <path d="M6 6V4M18 6V4" stroke="#061a3b" strokeWidth="2" />
        <path d="M6 10h2.5M15.5 10H18" stroke="#0866df" strokeWidth="2" />
        <path
          d="m13 8.5-3 4.5h3.5l-2.5 4.5"
          stroke="#0866df"
          strokeWidth="1.8"
        />
      </svg>
    ),
  },
  {
    title: "Aire Acondicionado",
    subtitle:
      "Climatización, revisión de compresor, carga de refrigerante y fugas.",
    badge: "CLIMATIZACIÓN",
    icon: (
      <svg
        className="w-12 h-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2v20M2 12h20" stroke="#061a3b" />
        <path d="m4.9 4.9 14.2 14.2M19.1 4.9 4.9 19.1" stroke="#0866df" />
        <circle cx="12" cy="12" r="2.5" fill="#ffffff" stroke="#0866df" />
      </svg>
    ),
  },
  {
    title: "Mantenimiento de Flotas",
    subtitle:
      "Unidades comerciales, control preventivo, bahías y servicio en patio.",
    badge: "FLOTAS",
    icon: (
      <svg
        className="w-12 h-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 7h12v9H2z" stroke="#061a3b" />
        <path d="M14 10h4l3 3v3h-7v-6z" stroke="#0866df" />
        <circle cx="6.5" cy="17.5" r="2" stroke="#061a3b" />
        <circle cx="17.5" cy="17.5" r="2" stroke="#061a3b" />
      </svg>
    ),
  },
  {
    title: "Mecánica Diésel",
    subtitle:
      "Servicio técnico especializado para motores diésel y trabajo pesado.",
    badge: "DIÉSEL",
    icon: (
      <svg
        className="w-12 h-12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="4" y="7" width="16" height="11" rx="2" stroke="#061a3b" />
        <path d="M8 7V4h8v3" stroke="#061a3b" />
        <circle cx="12" cy="12.5" r="2.5" stroke="#0866df" />
        <path
          d="M12 8.5v1.5M12 15v1.5M8.5 12.5H10M14 12.5h1.5"
          stroke="#0866df"
        />
      </svg>
    ),
  },
];

export default function MechanicsSolutionsPage() {
  return (
    <>
      <Show when="signed-out">
        <div className="min-h-screen bg-[#f4f7fc] text-slate-900 flex flex-col">
          {/* NAVBAR */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
              <a href="#inicio" className="flex items-center gap-2.5 shrink-0">
                <img
                  src="/images/logo.png"
                  alt="MechanicsSolutions Logo"
                  className="h-11 sm:h-13 w-auto object-contain"
                />
              </a>

              <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
                <a href="#servicios" className="hover:text-[#061a3b] transition">
                  Servicios
                </a>
                <a
                  href="#como-funciona"
                  className="hover:text-[#061a3b] transition"
                >
                  Cómo Funciona
                </a>
                <a href="#flotas" className="hover:text-[#061a3b] transition">
                  Flotas
                </a>
                <a
                  href="#testimonios"
                  className="hover:text-[#061a3b] transition"
                >
                  Clientes
                </a>
              </nav>

              <div className="flex items-center gap-2 sm:gap-3">
                <SignInButton mode="modal">
                  <button className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 hover:text-[#061a3b] px-3 py-2 rounded-xl transition">
                    <LogIn className="w-4 h-4" />
                    Iniciar sesión
                  </button>
                </SignInButton>

                <SignInButton mode="modal">
                  <button className="inline-flex items-center gap-2 bg-[#0866df] hover:bg-blue-700 text-white rounded-xl px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold shadow-sm transition">
                    <CalendarCheck className="w-4 h-4" />
                    Entrar a tu Portal
                  </button>
                </SignInButton>
              </div>
            </div>
          </header>

          {/* HERO SECTION */}
          <section
            id="inicio"
            className="relative overflow-hidden bg-[#061a3b] text-white"
            style={{
              backgroundImage:
                "linear-gradient(95deg, rgba(4,16,38,.96) 0%, rgba(6,26,59,.84) 55%, rgba(6,26,59,.35) 100%), url('/images/MechanicsSolutions-banner.png')",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
              <div className="max-w-2xl space-y-5">
                <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-blue-200 text-[11px] sm:text-xs font-extrabold uppercase tracking-[2.5px] px-3.5 py-1.5 rounded-full">
                  <Wrench className="w-3.5 h-3.5 text-blue-300" />
                  Servicios Mecánicos a Domicilio y Taller
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.06] tracking-tight">
                  Tu mecánico,{" "}
                  <span className="text-blue-400">donde lo necesitas</span>
                </h1>

                <p className="text-slate-200 text-base sm:text-lg leading-relaxed max-w-xl">
                  Servicio rápido, profesional y confiable en tu hogar, trabajo o
                  en la carretera. Entra a tu portal o crea tu cuenta para
                  solicitar servicio y dar seguimiento a tus vehículos.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <SignInButton mode="modal">
                    <button className="inline-flex items-center gap-2 bg-[#0866df] hover:bg-blue-500 text-white rounded-xl px-6 py-3.5 text-sm font-extrabold shadow-lg transition">
                      <CalendarCheck className="w-4 h-4" />
                      Entrar a tu Portal →
                    </button>
                  </SignInButton>

                  <a
                    href="#como-funciona"
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/20 text-white rounded-xl px-5 py-3.5 text-sm font-bold transition"
                  >
                    <PlayCircle className="w-4 h-4" />
                    Cómo Funciona
                  </a>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:gap-6 pt-5 border-t border-white/15 max-w-lg">
                  <div className="flex items-center gap-2.5">
                    <Zap className="w-5 h-5 text-blue-400 shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Respuesta Rápida
                      </p>
                      <p className="text-[11px] text-slate-300 hidden sm:block">
                        Atención ágil
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Técnicos Certificados
                      </p>
                      <p className="text-[11px] text-slate-300 hidden sm:block">
                        Diagnóstico real
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-blue-300 shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Servicio Confiable
                      </p>
                      <p className="text-[11px] text-slate-300 hidden sm:block">
                        Ficha y evidencia
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* NUESTROS SERVICIOS */}
          <section
            id="servicios"
            className="bg-white py-14 sm:py-16 border-b border-slate-200"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#0866df]">
                  Nuestros Servicios
                </p>
                <h2 className="text-2xl sm:text-4xl font-black text-[#061a3b] mt-1.5">
                  Soluciones Mecánicas Completas
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {LANDING_SERVICES.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-blue-300 hover:shadow-lg transition p-6 flex flex-col justify-between min-h-[280px]"
                  >
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-blue-50/90 border border-blue-100 flex items-center justify-center shadow-sm">
                        {item.icon}
                      </div>
                      <div>
                        <span className="inline-block bg-blue-100/70 text-blue-700 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full mb-2">
                          {item.badge}
                        </span>
                        <h3 className="font-extrabold text-lg text-slate-900 leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0866df]">
                      <span>Solicitar en portal</span>
                      <span>→</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ¿CÓMO FUNCIONA? */}
          <section
            id="como-funciona"
            className="bg-[#eaf1fb] py-14 sm:py-16 border-b border-slate-200"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-4 space-y-4">
                <h2 className="text-2xl sm:text-3xl font-black text-[#061a3b] leading-tight">
                  ¿Cómo Funciona?
                  <span className="block text-[#0866df] text-xl sm:text-2xl mt-1">
                    Es fácil y rápido
                  </span>
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Inicia sesión o regístrate en tu portal para enviar la
                  solicitud de tu vehículo, consultar el avance y revisar la
                  ficha técnica del trabajo realizado.
                </p>
                <SignInButton mode="modal">
                  <button className="inline-flex items-center gap-2 bg-[#0866df] hover:bg-blue-700 text-white rounded-xl px-5 py-3 text-sm font-bold shadow transition">
                    Entrar a tu Portal →
                  </button>
                </SignInButton>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm">
                  <div className="w-11 h-11 rounded-full bg-[#061a3b] text-white font-black text-sm flex items-center justify-center mx-auto mb-3">
                    1
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Entra y Solicita
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Accede a tu portal, registra tu vehículo y describe la falla o
                    mantenimiento.
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm">
                  <div className="w-11 h-11 rounded-full bg-[#0866df] text-white font-black text-sm flex items-center justify-center mx-auto mb-3">
                    2
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Asignamos un Mecánico
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Un técnico capacitado toma la orden y acude a la ubicación
                    indicada o atiende en taller.
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm">
                  <div className="w-11 h-11 rounded-full bg-emerald-600 text-white font-black text-sm flex items-center justify-center mx-auto mb-3">
                    3
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Reparación y Ficha Técnica
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Recibe el servicio con respaldo técnico, historial por unidad
                    y evidencia del trabajo.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* SERVICIOS PARA EMPRESAS Y FLOTAS */}
          <section id="flotas" className="bg-[#061a3b] text-white">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-6 min-h-[260px] sm:min-h-[340px] relative overflow-hidden">
                <img
                  src="/images/MechanicsSolutions-banner.png"
                  alt="Flotas comerciales y servicio mecánico"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-5">
                <div className="inline-flex items-center gap-2 text-blue-300 text-xs font-extrabold uppercase tracking-widest">
                  <Truck className="w-4 h-4" />
                  Servicios para Empresas
                </div>

                <h2 className="text-2xl sm:text-4xl font-black leading-tight">
                  Mantén tu flota siempre en movimiento
                </h2>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Ofrecemos mantenimiento preventivo y correctivo para flotas
                  comerciales, unidades de reparto y vehículos de trabajo con
                  expediente técnico por camión.
                </p>

                <ul className="space-y-2.5 text-sm text-slate-100">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Atención organizada en bahía, patio o ubicación asignada
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Ficha técnica e historial de reparaciones por unidad
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Evidencia fotográfica y control de aprobaciones
                  </li>
                </ul>

                <div className="pt-2">
                  <SignInButton mode="modal">
                    <button className="inline-flex items-center gap-2 bg-white text-[#061a3b] hover:bg-blue-50 font-extrabold text-sm px-5 py-3 rounded-xl transition">
                      Entrar a tu Portal
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </SignInButton>
                </div>
              </div>
            </div>
          </section>

          {/* TESTIMONIOS */}
          <section id="testimonios" className="bg-white py-14 sm:py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-10">
                <p className="text-xs font-extrabold uppercase tracking-[2.5px] text-[#0866df]">
                  Confianza en el Camino
                </p>
                <h2 className="text-2xl sm:text-3xl font-black text-[#061a3b] mt-1">
                  Lo que dicen nuestros clientes
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    quote:
                      "Excelente servicio. Revisaron el vehículo a tiempo y dejaron todo funcionando sin complicaciones.",
                    author: "Carlos M.",
                    role: "Cliente Particular",
                  },
                  {
                    quote:
                      "Muy profesionales y puntuales. Poder ver el historial y el diagnóstico de cada unidad nos da mucha tranquilidad.",
                    author: "Ana G.",
                    role: "Administración de Flota",
                  },
                  {
                    quote:
                      "Gran respaldo técnico tanto para autos como para unidades de trabajo. Comunicación clara en cada paso.",
                    author: "Roberto T.",
                    role: "Operaciones y Transporte",
                  },
                ].map((t) => (
                  <div
                    key={t.author}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 space-y-3"
                  >
                    <div className="flex items-center gap-1 text-amber-400">
                      <Star className="w-4 h-4 fill-current" />
                      <Star className="w-4 h-4 fill-current" />
                      <Star className="w-4 h-4 fill-current" />
                      <Star className="w-4 h-4 fill-current" />
                      <Star className="w-4 h-4 fill-current" />
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      “{t.quote}”
                    </p>
                    <div className="pt-1">
                      <p className="text-sm font-black text-slate-900">
                        {t.author}
                      </p>
                      <p className="text-xs text-slate-500">{t.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* FOOTER CTA */}
          <footer className="bg-[#061a3b] text-white mt-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <img
                  src="/images/logo.png"
                  alt="MechanicsSolutions"
                  className="h-10 w-auto object-contain"
                />
                <span className="text-xs sm:text-sm text-slate-300 font-semibold">
                  Smarter Workshop • Stronger Fleet
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <p className="text-xs sm:text-sm text-slate-200">
                  ¿Listo para recibir asistencia mecánica? Entra o crea tu
                  cuenta.
                </p>
                <SignInButton mode="modal">
                  <button className="inline-flex items-center gap-2 bg-[#0866df] hover:bg-blue-500 text-white rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold transition">
                    Entrar a tu Portal →
                  </button>
                </SignInButton>
              </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
              <p>© 2026 MechanicsSolutions. Todos los derechos reservados.</p>
              <p>Purple Mechanics LLC</p>
            </div>
          </footer>
        </div>
      </Show>

      <Show when="signed-in">
        <MechanicsSolutionsDashboard />
      </Show>
    </>
  );
}

function MechanicsSolutionsDashboard() {
  const { user: clerkUser } = useUser();
  const data = useQuery(api.shop.getDashboardData);
  const syncUser = useMutation(api.shop.syncCurrentUser);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    if (clerkUser && !synced) {
      syncUser()
        .then(() => setSynced(true))
        .catch((err) => console.error(err));
    }
  }, [clerkUser, synced, syncUser]);

  const resetWorkshop = useMutation(api.shop.resetWorkshopData);
  const seedTeam = useMutation(api.shop.seedTeamProfiles);
  const seedClients = useMutation(api.shop.seedClientCompanies);
  const createTeamMember = useMutation(api.shop.createTeamMember);
  const moveTruck = useMutation(api.shop.moveTruckLocation);
  const updateTruckPhoto = useMutation(api.shop.updateTruckPhoto);
  const createOrder = useMutation(api.shop.createWorkOrder);
  const createServiceRequest = useMutation(api.shop.createServiceRequest);
  const updateOrder = useMutation(api.shop.updateWorkOrder);
  const archiveOrderFromDashboard = useMutation(
    api.shop.archiveWorkOrderFromDashboard
  );
  const updateClientDecision = useMutation(api.shop.updateClientOrderDecision);
  const addInventoryPart = useMutation(api.shop.addInventoryPart);
  const updateInventoryPart = useMutation(api.shop.updateInventoryPart);
  const consumePart = useMutation(api.shop.consumePart);
  const generateUploadUrl = useMutation(api.shop.generateUploadUrl);
  const saveTechnicalSheet = useMutation(api.shop.saveTechnicalSheet);
  const convertRequest = useMutation(api.shop.convertRequestToOrder);
  const updateUserRole = useMutation(api.shop.updateUserRole);
  const createCompanyInvoice = useMutation(api.shop.createCompanyInvoice);
  const markInvoicePaid = useMutation(api.shop.markInvoicePaid);

  const [portalMode, setPortalMode] = useState<"flotas" | "domicilio">("flotas");
  const [retailTab, setRetailTab] = useState<
    "servicios" | "solicitar" | "vehiculos" | "calificaciones"
  >("servicios");
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [mechanicFilter, setMechanicFilter] = useState("ALL");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedClientTruckId, setSelectedClientTruckId] = useState<
    string | null
  >(null);

  const [clientCommentsDraft, setClientCommentsDraft] = useState<
    Record<string, string>
  >({});
  const [savingDecisionOrderId, setSavingDecisionOrderId] = useState<
    string | null
  >(null);

  const [showNewOrder, setShowNewOrder] = useState(false);
  const [selectedTruck, setSelectedTruck] = useState("");
  const [faultDesc, setFaultDesc] = useState("");
  const [faultCode, setFaultCode] = useState("");
  const [creatingOrder, setCreatingOrder] = useState(false);

  const [clientTruckNum, setClientTruckNum] = useState("");
  const [clientTruckLoc, setClientTruckLoc] = useState("");
  const [clientFaultDesc, setClientFaultDesc] = useState("");
  const [sendingClientReq, setSendingClientReq] = useState(false);

  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberCompany, setNewMemberCompany] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");

  const [credName, setCredName] = useState("");
  const [credUsername, setCredUsername] = useState("");
  const [credPassword, setCredPassword] = useState("");
  const [credEmail, setCredEmail] = useState("");
  const [credCompany, setCredCompany] = useState("");
  const [credRole, setCredRole] = useState<
    "admin" | "mechanic" | "client" | "retail_client"
  >("mechanic");
  const [creatingCredential, setCreatingCredential] = useState(false);
  const [adminStatusMsg, setAdminStatusMsg] = useState<string | null>(null);

  const [invoiceClientId, setInvoiceClientId] = useState("");
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [creatingInvoice, setCreatingInvoice] = useState(false);

  const [showNewPart, setShowNewPart] = useState(false);
  const [partSku, setPartSku] = useState("");
  const [partName, setPartName] = useState("");
  const [partCategory, setPartCategory] = useState("Filtros");
  const [partVehicle, setPartVehicle] = useState("");
  const [partStock, setPartStock] = useState("1");
  const [partMinAlert, setPartMinAlert] = useState("2");
  const [partPrice, setPartPrice] = useState("0");
  const [partPhotoFile, setPartPhotoFile] = useState<File | null>(null);
  const [savingPart, setSavingPart] = useState(false);

  const [editingOrder, setEditingOrder] = useState<
    NonNullable<typeof data>["workOrders"][number] | null
  >(null);

  const [techMakeModel, setTechMakeModel] = useState("");
  const [techVin, setTechVin] = useState("");
  const [techPlate, setTechPlate] = useState("");
  const [techYear, setTechYear] = useState("");
  const [techEngine, setTechEngine] = useState("");
  const [techMileage, setTechMileage] = useState("");
  const [techMechanic, setTechMechanic] = useState("");
  const [techFaultCode, setTechFaultCode] = useState("");
  const [techSymptoms, setTechSymptoms] = useState("");
  const [techRootCause, setTechRootCause] = useState("");
  const [techParts, setTechParts] = useState("");
  const [techScannerNotes, setTechScannerNotes] = useState("");
  const [techCost, setTechCost] = useState("150");
  const [techStatus, setTechStatus] = useState<StatusType>("En Diagnóstico");

  const [truckPhotoFile, setTruckPhotoFile] = useState<File | null>(null);
  const [damagedPartFile, setDamagedPartFile] = useState<File | null>(null);
  const [newPartFile, setNewPartFile] = useState<File | null>(null);

  const [truckPhotoPreview, setTruckPhotoPreview] = useState<string | null>(
    null
  );
  const [damagedPartPreview, setDamagedPartPreview] = useState<string | null>(
    null
  );
  const [newPartPreview, setNewPartPreview] = useState<string | null>(null);

  const truckFileInputRef = useRef<HTMLInputElement | null>(null);
  const damagedPartFileInputRef = useRef<HTMLInputElement | null>(null);
  const newPartFileInputRef = useRef<HTMLInputElement | null>(null);

  const [savingTech, setSavingTech] = useState(false);

  const [consumeOrderId, setConsumeOrderId] = useState("");
  const [consumeQuantity, setConsumeQuantity] = useState("1");
  const [consumingPart, setConsumingPart] = useState<string | null>(null);
  const [savingLocation, setSavingLocation] = useState<string | null>(null);
  const [uploadingTruckId, setUploadingTruckId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [selectedMechForReq, setSelectedMechForReq] = useState<
    Record<string, string>
  >({});

  const isRetailClient = data?.currentUser?.role === "retail_client";

  useEffect(() => {
    if (isRetailClient) {
      setPortalMode("domicilio");
    }
  }, [isRetailClient]);

  const handleCreateCredentialAccess = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if (!credName.trim() || !credUsername.trim() || !credPassword.trim()) {
      return;
    }
    setCreatingCredential(true);
    setAdminStatusMsg(null);
    try {
      const cleanUser = normalizeId(credUsername);
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: credName,
          username: cleanUser,
          password: credPassword,
          email: credEmail.trim() || `${cleanUser}@portal.local`,
          role: credRole,
          companyName:
            credCompany.trim() || FLEET_USERNAMES[cleanUser] || credName,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "No se pudo crear el acceso.");
      }
      setAdminStatusMsg(
        `Acceso creado: usuario @${result.username} con rol ${
          result.role === "retail_client"
            ? "PÚBLICO"
            : String(result.role).toUpperCase()
        }.`
      );
      setCredName("");
      setCredUsername("");
      setCredPassword("");
      setCredEmail("");
      setCredCompany("");
    } catch (err) {
      setAdminStatusMsg(
        err instanceof Error ? err.message : "Error creando credenciales."
      );
    } finally {
      setCreatingCredential(false);
    }
  };

  const openTechModal = (
    order: NonNullable<typeof data>["workOrders"][number]
  ) => {
    setEditingOrder(order);
    setTechMakeModel(order.truck?.makeModel ?? "");
    setTechVin(order.truck?.vin ?? "");
    setTechPlate(order.truck?.plate ?? "");
    setTechYear(order.truck?.year ?? "");
    setTechEngine(order.truck?.engine ?? "");
    setTechMileage(order.truck?.mileage ?? "");
    setTechMechanic(
      order.technicalReport?.mechanicName ||
        order.mechanics[0]?.name ||
        data?.currentUser?.name ||
        "Marvin"
    );
    setTechFaultCode(order.faultCode ?? "");
    setTechSymptoms(order.technicalReport?.symptoms || order.faultDescription);
    setTechRootCause(order.technicalReport?.rootCause ?? "");
    setTechParts(order.technicalReport?.recommendedParts ?? "");
    setTechScannerNotes(order.technicalReport?.scannerNotes ?? "");
    setTechCost(String(order.totalCost));
    setTechStatus(order.status as StatusType);
    setTruckPhotoFile(null);
    setDamagedPartFile(null);
    setNewPartFile(null);
    setTruckPhotoPreview(order.truck?.resolvedPhoto ?? null);
    setDamagedPartPreview(order.damagedPartUrl ?? null);
    setNewPartPreview(order.newPartUrl ?? null);
  };

  const uploadFileToConvex = async (file: File): Promise<Id<"_storage">> => {
    const postUrl = await generateUploadUrl();
    const response = await fetch(postUrl, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!response.ok) throw new Error("No se pudo subir el archivo.");
    const result = await response.json();
    return result.storageId as Id<"_storage">;
  };

  const handleQuickTruckPhoto = async (truckId: Id<"trucks">, file: File) => {
    setUploadingTruckId(truckId);
    try {
      const storageId = await uploadFileToConvex(file);
      await updateTruckPhoto({ truckId, photoStorageId: storageId });
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo subir la foto del camión."
      );
    } finally {
      setUploadingTruckId(null);
    }
  };

  const handleAddPart = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!partSku.trim() || !partName.trim() || !partVehicle.trim()) return;
    setSavingPart(true);
    try {
      let photoStorageId: Id<"_storage"> | undefined;
      if (partPhotoFile) {
        photoStorageId = await uploadFileToConvex(partPhotoFile);
      }
      await addInventoryPart({
        sku: partSku,
        partName,
        category: partCategory,
        compatibleVehicle: partVehicle,
        stockQty: Number(partStock) || 0,
        minAlert: Number(partMinAlert) || 1,
        unitPrice:
          data?.currentUser?.role === "admin" ? Number(partPrice) || 0 : 0,
        photoStorageId,
      });
      setPartSku("");
      setPartName("");
      setPartCategory("Filtros");
      setPartVehicle("");
      setPartStock("1");
      setPartMinAlert("2");
      setPartPrice("0");
      setPartPhotoFile(null);
      setShowNewPart(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al guardar la pieza.");
    } finally {
      setSavingPart(false);
    }
  };

  const handleSaveTechnicalSheet = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!editingOrder?.truck) return;

    const initialSheet =
      !editingOrder.truck.repairHistory ||
      editingOrder.truck.repairHistory.length === 0;

    const requiredFields: Array<[string, string]> = [
      ["Marca y modelo", techMakeModel],
      ["VIN", techVin],
      ["Placa", techPlate],
      ["Año", techYear],
      ["Motor", techEngine],
      ["Millaje", techMileage],
      ["Mecánico", techMechanic],
      ["Síntomas reportados", techSymptoms],
      ["Diagnóstico o causa raíz", techRootCause],
    ];

    if (initialSheet) {
      const missing = requiredFields
        .filter(([, value]) => !value.trim())
        .map(([label]) => label);
      if (!truckPhotoFile && !editingOrder.truck.resolvedPhoto) {
        missing.push("Foto del camión");
      }
      if (missing.length > 0) {
        alert(
          `Para registrar la ficha técnica inicial debes completar: ${missing.join(
            ", "
          )}.`
        );
        return;
      }
    } else if (!techSymptoms.trim() || !techRootCause.trim()) {
      alert("Completa los síntomas y el diagnóstico de esta reparación.");
      return;
    }

    setSavingTech(true);

    try {
      let truckPhotoStorageId: Id<"_storage"> | undefined;
      let damagedPartStorageId: Id<"_storage"> | undefined;
      let newPartStorageId: Id<"_storage"> | undefined;

      if (truckPhotoFile) {
        truckPhotoStorageId = await uploadFileToConvex(truckPhotoFile);
      }
      if (damagedPartFile) {
        damagedPartStorageId = await uploadFileToConvex(damagedPartFile);
      }
      if (newPartFile) {
        newPartStorageId = await uploadFileToConvex(newPartFile);
      }

      const finalCost =
        data?.currentUser?.role === "admin"
          ? Number(techCost) || 0
          : editingOrder.totalCost;

      await saveTechnicalSheet({
        orderId: editingOrder._id,
        truckId: editingOrder.truck._id,
        makeModel: techMakeModel,
        vin: techVin,
        plate: techPlate,
        year: techYear,
        engine: techEngine,
        mileage: techMileage,
        truckPhotoStorageId,
        mechanicName: techMechanic,
        symptoms: techSymptoms,
        faultCode: techFaultCode,
        rootCause: techRootCause,
        recommendedParts: techParts,
        scannerNotes: techScannerNotes || undefined,
        damagedPartStorageId,
        newPartStorageId,
        totalCost: finalCost,
        status: techStatus,
      });

      setEditingOrder(null);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Error al guardar la ficha técnica."
      );
    } finally {
      setSavingTech(false);
    }
  };

  const handleClientDecision = async (
    orderId: Id<"workOrders">,
    approvalStatus: "Pendiente" | "Aprobada" | "Con Observación",
    customComment?: string
  ) => {
    setSavingDecisionOrderId(orderId);
    try {
      const commentToSave =
        customComment !== undefined
          ? customComment
          : clientCommentsDraft[orderId] ?? "";
      await updateClientDecision({
        orderId,
        approvalStatus,
        comment: commentToSave,
      });
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo guardar tu respuesta."
      );
    } finally {
      setSavingDecisionOrderId(null);
    }
  };

  const handleClientRequestSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if (!clientTruckNum.trim() || !clientTruckLoc.trim()) return;
    setSendingClientReq(true);
    try {
      await createServiceRequest({
        truckNumber: clientTruckNum,
        location: clientTruckLoc,
        faultDescription:
          clientFaultDesc.trim() || "Revisión o diagnóstico solicitado",
      });
      setClientTruckNum("");
      setClientTruckLoc("");
      setClientFaultDesc("");
      alert("¡Unidad reportada al taller! Un mecánico revisará tu camión.");
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo enviar la solicitud."
      );
    } finally {
      setSendingClientReq(false);
    }
  };

  const handleCreateOrder = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!selectedTruck || !faultDesc.trim()) return;
    setCreatingOrder(true);

    try {
      await createOrder({
        truckId: selectedTruck as Id<"trucks">,
        faultDescription: faultDesc,
        faultCode: faultCode || undefined,
      });
      setSelectedTruck("");
      setFaultCode("");
      setFaultDesc("");
      setShowNewOrder(false);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "No se pudo crear la orden."
      );
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleMoveTruck = async (
    truckId: Id<"trucks">,
    location: LocationType
  ) => {
    setSavingLocation(truckId);
    try {
      await moveTruck({ truckId, location });
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo cambiar la ubicación."
      );
    } finally {
      setSavingLocation(null);
    }
  };

  const handleConsumePart = async (inventoryId: Id<"inventory">) => {
    if (!consumeOrderId) {
      alert("Selecciona primero una orden de trabajo.");
      return;
    }
    const quantity = Number(consumeQuantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      alert("Introduce una cantidad válida.");
      return;
    }

    setConsumingPart(inventoryId);
    try {
      await consumePart({
        workOrderId: consumeOrderId as Id<"workOrders">,
        inventoryId,
        quantity,
      });
      setConsumeOrderId("");
      setConsumeQuantity("1");
      alert("Repuesto registrado correctamente.");
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el repuesto."
      );
    } finally {
      setConsumingPart(null);
    }
  };

  const companyOptions = useMemo(() => {
    const names = new Set<string>(Object.values(FLEET_USERNAMES));
    if (data) {
      for (const c of data.clients) {
        if (c.companyName?.trim()) names.add(c.companyName.trim());
        else if (c.name?.trim()) names.add(c.name.trim());
      }
    }
    return Array.from(names);
  }, [data]);

  const mechanicOptions = useMemo(() => {
    const names = new Set<string>(["Marvin", "Jorjand"]);
    if (data) {
      for (const m of data.mechanics) {
        if (m.name?.trim()) names.add(m.name.trim());
      }
    }
    return Array.from(names);
  }, [data]);

  const dashboardOrders = useMemo(() => {
    if (!data) return [];
    return data.workOrders.filter((order) => !order.archivedFromDashboard);
  }, [data]);

  const filteredOrders = useMemo(() => {
    const term = search.toLowerCase();

    return dashboardOrders.filter((order) => {
      const matchesSearch =
        !term ||
        order.orderCode.toLowerCase().includes(term) ||
        (order.truck?.unitNumber ?? "").toLowerCase().includes(term) ||
        (order.truck?.makeModel ?? "").toLowerCase().includes(term) ||
        order.faultDescription.toLowerCase().includes(term) ||
        (order.client?.companyName || order.client?.name || "")
          .toLowerCase()
          .includes(term);

      const orderCompany = (
        order.client?.companyName ||
        order.client?.name ||
        ""
      ).toLowerCase();
      const matchesCompany =
        companyFilter === "ALL" ||
        orderCompany === companyFilter.toLowerCase() ||
        orderCompany.includes(companyFilter.toLowerCase());

      const assignedMechNames = [
        ...order.mechanics.map((m) => (m?.name ?? "").toLowerCase()),
        (order.technicalReport?.mechanicName ?? "").toLowerCase(),
      ].filter(Boolean);
      const matchesMechanic =
        mechanicFilter === "ALL" ||
        assignedMechNames.some((n) => n.includes(mechanicFilter.toLowerCase()));

      return matchesSearch && matchesCompany && matchesMechanic;
    });
  }, [dashboardOrders, search, companyFilter, mechanicFilter]);

  const myRepairedTrucks = useMemo(() => {
    if (!data || !data.currentUser) return [];
    const myOrderTruckIds = new Set(
      data.workOrders
        .filter((o) => o.clientId === data.currentUser!._id)
        .map((o) => o.truckId)
    );
    return data.trucks.filter(
      (t) =>
        t.ownerId === data.currentUser!._id || myOrderTruckIds.has(t._id)
    );
  }, [data]);

  const myClientOrders = useMemo(() => {
    if (!data || !data.currentUser) return [];
    return data.workOrders.filter((o) => o.clientId === data.currentUser!._id);
  }, [data]);

  if (data === undefined || !data.currentUser) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-[#f1f5fb] gap-4">
        <img
          src="/images/logo.png"
          alt="MechanicsSolutions"
          className="w-56 h-auto object-contain animate-pulse"
        />
        <p className="text-sm text-slate-500 font-semibold">
          Conectando con tu taller...
        </p>
      </main>
    );
  }

  const clerkUsername = normalizeId(clerkUser?.username);
  const clerkEmailPrefix = normalizeId(
    clerkUser?.primaryEmailAddress?.emailAddress?.split("@")[0]
  );
  const isKnownFleetUsername = Boolean(
    (clerkUsername && FLEET_USERNAMES[clerkUsername]) ||
      (clerkEmailPrefix && FLEET_USERNAMES[clerkEmailPrefix])
  );

  const isClient =
    !isRetailClient &&
    (data.currentUser.role === "client" || isKnownFleetUsername);
  const isAdmin =
    !isRetailClient && !isClient && data.currentUser.role === "admin";
  const isMechanic =
    !isRetailClient &&
    !isClient &&
    (data.currentUser.role === "mechanic" ||
      data.currentUser.role === "mobile_mechanic");

  const allowedMechanicTabs: TabType[] = ["orders", "bays", "inventory"];
  const effectiveTab: TabType = isClient
    ? activeTab === "fleet"
      ? "fleet"
      : "clientPortal"
    : isMechanic
    ? allowedMechanicTabs.includes(activeTab)
      ? activeTab
      : "orders"
    : activeTab;

  const activeFleetName =
    data.currentUser.companyName ||
    (clerkUsername ? FLEET_USERNAMES[clerkUsername] : undefined) ||
    (clerkEmailPrefix ? FLEET_USERNAMES[clerkEmailPrefix] : undefined) ||
    data.currentUser.name;

  const isInitialTechnicalSheet =
    !editingOrder?.truck?.repairHistory ||
    editingOrder.truck.repairHistory.length === 0;

  const mechanicTodayOrders = filteredOrders.filter((o) => {
    if (o.status === "Listo") return false;
    if (mechanicFilter !== "ALL") return true;
    const assignedToMe = filteredOrders.filter(
      (item) =>
        item.status !== "Listo" &&
        item.mechanics.some((m) => m?._id === data.currentUser!._id)
    );
    return assignedToMe.length > 0
      ? o.mechanics.some((m) => m?._id === data.currentUser!._id)
      : true;
  });

  const displayedOrders = isMechanic ? mechanicTodayOrders : filteredOrders;

  const activeOrders = dashboardOrders.filter(
    (order) => order.status !== "Listo"
  );
  const completedOrders = dashboardOrders.filter(
    (order) => order.status === "Listo"
  );
  const totalValue = data.workOrders.reduce(
    (sum, order) => sum + order.totalCost,
    0
  );
  const lowStock = data.inventory.filter(
    (part) => part.stockQty <= part.minAlert
  );
  const activeTrucks = data.trucks.filter(
    (truck) => truck.location !== "En Ruta"
  );
  const pendingRequests = data.serviceRequests.filter(
    (req) => req.status === "Solicitud Nueva"
  );

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      "Solicitud Nueva": "bg-blue-100 text-blue-700",
      "En Diagnóstico": "bg-violet-100 text-violet-700",
      "En Servicio": "bg-sky-100 text-sky-700",
      "Esperando Piezas": "bg-amber-100 text-amber-700",
      "Convertida a Orden": "bg-emerald-100 text-emerald-700",
      Listo: "bg-emerald-100 text-emerald-700",
    };
    return styles[status] ?? "bg-slate-100 text-slate-600";
  };

  const approvalBadge = (approval: string) => {
    if (approval === "Aprobada") return "bg-emerald-100 text-emerald-700";
    if (approval === "Con Observación") return "bg-amber-100 text-amber-700";
    return "bg-slate-100 text-slate-600";
  };

  const retailNavItems = [
    { id: "servicios" as const, label: "Ver servicios", icon: Wrench },
    { id: "solicitar" as const, label: "Solicitar servicio", icon: CalendarCheck },
    { id: "vehiculos" as const, label: "Mis vehículos", icon: CarFront },
    { id: "calificaciones" as const, label: "Calificaciones", icon: Star },
  ];

  const navItems = isClient
    ? [
        {
          id: "clientPortal" as const,
          label: "Nueva Orden",
          icon: UserCheck,
        },
        {
          id: "fleet" as const,
          label: "Mi Vehículo",
          icon: CarFront,
        },
      ]
    : isMechanic
    ? [
        {
          id: "orders" as const,
          label: "Tareas de hoy",
          icon: ClipboardList,
        },
        {
          id: "bays" as const,
          label: "Bahías y patio",
          icon: Truck,
        },
        {
          id: "inventory" as const,
          label: "Inventario",
          icon: Package,
        },
      ]
    : [
        {
          id: "dashboard" as const,
          label: "Dashboard",
          icon: LayoutDashboard,
        },
        {
          id: "orders" as const,
          label: "Órdenes de trabajo",
          icon: ClipboardList,
        },
        {
          id: "bays" as const,
          label: "Bahías y patio",
          icon: Truck,
        },
        {
          id: "inventory" as const,
          label: "Inventario",
          icon: Package,
        },
        {
          id: "clientPortal" as const,
          label: "Portal del cliente",
          icon: UserCheck,
        },
      ];

  const retailTitles: Record<typeof retailTab, string> = {
    servicios: "Ver servicios",
    solicitar: "Solicitar servicio",
    vehiculos: "Mis vehículos",
    calificaciones: "Calificaciones",
  };

  const pageTitles: Record<TabType, string> = {
    dashboard: "Panel principal",
    orders: isMechanic ? "Tareas de hoy" : "Órdenes de trabajo",
    bays: "Bahías y patio",
    inventory: "Inventario de repuestos",
    clientPortal: isClient
      ? `Bienvenido, ${activeFleetName}`
      : "Portal del cliente",
    fleet: "Mi Vehículo",
    adminClients: "Compañías y Clientes",
    adminMechanics: "Equipo, usuarios y roles",
    adminReports: "Facturación y Reportes",
    adminSettings: "Configuración del sistema",
  };

  return (
    <div className="min-h-screen bg-[#f1f5fb] text-slate-900 flex">
      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[250px] bg-[#061a3b] text-white flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static ${
          mobileMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-4 py-6 border-b border-white/10 flex flex-col items-center text-center">
          <img
            src="/images/logo.png"
            alt="MechanicsSolutions Logo"
            className="w-48 h-auto object-contain drop-shadow-lg"
          />
        </div>

        <nav className="flex-1 px-3 py-5 space-y-2 overflow-y-auto">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-3 mb-3">
            {isRetailClient
              ? "Portal Público"
              : isMechanic
              ? "Panel de Mecánico"
              : "Menú principal"}
          </p>

          {isRetailClient
            ? retailNavItems.map((item) => {
                const Icon = item.icon;
                const active = retailTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setRetailTab(item.id);
                      setMobileMenu(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                      active
                        ? "bg-purple-700 text-white shadow-lg"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </button>
                );
              })
            : navItems.map((item) => {
                const Icon = item.icon;
                const active = effectiveTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setPortalMode("flotas");
                      setActiveTab(item.id);
                      setMobileMenu(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                      active && portalMode === "flotas"
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </button>
                );
              })}

          {isAdmin && (
            <div className="pt-5 mt-5 border-t border-white/10 space-y-1">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-3 mb-2">
                Administración
              </p>

              <button
                onClick={() => {
                  setPortalMode("flotas");
                  setActiveTab("adminClients");
                  setMobileMenu(false);
                }}
                className={`w-full px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition ${
                  effectiveTab === "adminClients"
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Users className="w-5 h-5" />
                Clientes
                <span className="ml-auto text-[10px] bg-slate-700 text-white px-2 py-0.5 rounded">
                  {data.clients.length}
                </span>
              </button>

              <button
                onClick={() => {
                  setPortalMode("flotas");
                  setActiveTab("adminMechanics");
                  setMobileMenu(false);
                }}
                className={`w-full px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition ${
                  effectiveTab === "adminMechanics"
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <ShieldCheck className="w-5 h-5" />
                Mecánicos y Roles
                <span className="ml-auto text-[10px] bg-slate-700 text-white px-2 py-0.5 rounded">
                  {data.mechanics.length}
                </span>
              </button>

              <button
                onClick={() => {
                  setPortalMode("flotas");
                  setActiveTab("adminReports");
                  setMobileMenu(false);
                }}
                className={`w-full px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition ${
                  effectiveTab === "adminReports"
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <BarChart3 className="w-5 h-5" />
                Facturación y Reportes
              </button>

              <button
                onClick={() => {
                  setPortalMode("flotas");
                  setActiveTab("adminSettings");
                  setMobileMenu(false);
                }}
                className={`w-full px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition ${
                  effectiveTab === "adminSettings"
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Settings className="w-5 h-5" />
                Configuración
              </button>
            </div>
          )}
        </nav>

        <div className="p-4">
          <div className="rounded-xl border border-blue-400/30 bg-blue-950/60 p-4">
            <CarFront className="w-9 h-9 text-blue-400 mb-3" />
            <p className="font-bold text-sm">Tu taller en las mejores manos</p>
            <p className="text-[10px] text-slate-400 mt-2">
              Smarter Workshop • Stronger Fleet
            </p>
          </div>

          <p className="text-center text-[10px] text-slate-500 mt-4">
            MechanicsSolutions © 2026
          </p>
        </div>
      </aside>

      {mobileMenu && (
        <button
          aria-label="Cerrar menú"
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      {/* MAIN */}
      <main className="flex-1 min-w-0">
        {/* TOPBAR */}
        <header className="h-[74px] bg-white border-b border-slate-200 px-5 md:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="lg:hidden text-slate-700"
            >
              <Menu className="w-6 h-6" />
            </button>

            {!isClient && !isRetailClient && (
              <div className="relative hidden sm:block">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar unidad o código..."
                  className="w-64 md:w-[390px] bg-slate-100 border border-slate-100 rounded-full pl-12 pr-5 py-3 text-sm text-slate-800"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            {isAdmin && (
              <button
                onClick={() => {
                  setPortalMode("flotas");
                  setActiveTab("clientPortal");
                }}
                className="relative p-2 text-slate-600"
                title="Alertas y solicitudes de clientes"
              >
                <Bell className="w-6 h-6" />
                {lowStock.length + pendingRequests.length > 0 && (
                  <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center">
                    {lowStock.length + pendingRequests.length}
                  </span>
                )}
              </button>
            )}

            <div className="flex items-center gap-3">
              <UserButton />
              <div className="hidden sm:block">
                <p className="text-sm font-bold text-slate-900">
                  {clerkUser?.username || data.currentUser.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isRetailClient
                    ? "Público"
                    : isClient
                    ? activeFleetName
                    : isAdmin
                    ? "Administrador"
                    : "Mecánico"}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 md:p-7 max-w-[1800px] mx-auto">
          {!isRetailClient && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => setPortalMode("flotas")}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                    portalMode === "flotas"
                      ? "bg-[#061a3b] text-white shadow"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Truck className="w-4 h-4" />
                  Flotas
                </button>
                <button
                  type="button"
                  onClick={() => setPortalMode("domicilio")}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                    portalMode === "domicilio"
                      ? "bg-purple-700 text-white shadow"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  Domicilio
                </button>
              </div>

              <span className="text-xs font-semibold text-slate-500">
                {portalMode === "flotas"
                  ? "Operación comercial y flotas de taller"
                  : "Servicio a domicilio, garage particular y despacho tipo Uber"}
              </span>
            </div>
          )}

          {isRetailClient ? (
            <div className="space-y-5">
              <div className="mb-4">
                <p className="text-xs text-purple-700 font-bold uppercase tracking-wider">
                  MechanicsSolutions · Público
                </p>
                <h2 className="text-2xl font-black text-slate-900 mt-1">
                  {retailTitles[retailTab]}
                </h2>
              </div>
              <MobileServicePanel
                activeSection={retailTab}
                onSelectSection={setRetailTab}
              />
            </div>
          ) : portalMode === "domicilio" ? (
            <MobileServicePanel />
          ) : (
            <>
              <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
                <div>
                  <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">
                    MechanicsSolutions · Workshop
                  </p>
                  <h2 className="text-2xl font-black text-slate-900 mt-1">
                    {pageTitles[effectiveTab]}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {isMechanic
                      ? "Unidades asignadas y pendientes para trabajar hoy."
                      : "Información sincronizada con tu taller."}
                  </p>
                </div>

                {isAdmin && (
                  <button
                    onClick={() => setShowNewOrder(true)}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-3 text-sm font-bold shadow-lg shadow-blue-200 transition"
                  >
                    <Plus className="w-4 h-4" />
                    Nueva Orden
                  </button>
                )}
              </div>

              {/* DASHBOARD (SOLO ADMIN) */}
              {effectiveTab === "dashboard" && isAdmin && (
                <div className="space-y-6 animate-fade-in">
                  <section
                    className="relative min-h-[235px] md:min-h-[270px] rounded-2xl overflow-hidden bg-cover bg-center flex items-center shadow-lg"
                    style={{
                      backgroundImage:
                        "linear-gradient(90deg, rgba(3,15,37,.97) 0%, rgba(3,15,37,.82) 43%, rgba(3,15,37,.05) 100%), url('/images/MechanicsSolutions-banner.png')",
                    }}
                  >
                    <div className="relative z-10 p-7 md:p-10 max-w-2xl">
                      <p className="text-blue-300 text-xs md:text-sm font-bold uppercase tracking-[3px] mb-3">
                        Smarter Workshop • Stronger Fleet
                      </p>
                      <h1 className="text-3xl md:text-5xl font-black text-white leading-tight">
                        Mechanics
                        <span className="text-blue-400">Solutions</span>
                      </h1>
                      <p className="text-slate-200 text-sm md:text-lg mt-3 mb-6">
                        Gestiona tu taller de manera eficiente y profesional.
                      </p>
                      <button
                        onClick={() => setShowNewOrder(true)}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg transition"
                      >
                        <Wrench className="w-5 h-5" />
                        Nueva Orden
                      </button>
                    </div>
                  </section>

                  <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[
                      {
                        title: "Órdenes en panel",
                        value: dashboardOrders.length,
                        detail: `${activeOrders.length} activas`,
                        icon: Wrench,
                        color: "bg-blue-600",
                      },
                      {
                        title: "Clientes registrados",
                        value: data.clients.length,
                        detail: "Compañías activas",
                        icon: Users,
                        color: "bg-emerald-500",
                      },
                      {
                        title: "Vehículos atendidos",
                        value: data.trucks.length,
                        detail: `${activeTrucks.length} en taller`,
                        icon: CarFront,
                        color: "bg-violet-600",
                      },
                      {
                        title: "Valor de órdenes",
                        value: money(totalValue),
                        detail: "Total registrado",
                        icon: DollarSign,
                        color: "bg-green-600",
                      },
                    ].map((stat) => {
                      const Icon = stat.icon;
                      return (
                        <div
                          key={stat.title}
                          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4"
                        >
                          <div
                            className={`${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg`}
                          >
                            <Icon className="w-7 h-7 text-white" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500 font-semibold">
                              {stat.title}
                            </p>
                            <p className="text-2xl font-black text-slate-900 truncate">
                              {stat.value}
                            </p>
                            <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                              {stat.detail}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </section>

                  <section className="grid grid-cols-1 xl:grid-cols-[1.7fr_1fr] gap-5">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <CarFront className="w-6 h-6 text-blue-600" />
                          <h3 className="font-black text-lg">Órdenes recientes</h3>
                        </div>
                        <button
                          onClick={() => setActiveTab("orders")}
                          className="text-blue-600 text-sm font-bold flex items-center gap-1"
                        >
                          Ver todas <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase">
                            <tr>
                              <th className="px-4 py-3">Orden</th>
                              <th className="px-4 py-3">Vehículo</th>
                              <th className="px-4 py-3">Cliente</th>
                              <th className="px-4 py-3">Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {dashboardOrders.slice(0, 6).map((order) => (
                              <tr
                                key={order._id}
                                className="border-t border-slate-100 hover:bg-blue-50/40"
                              >
                                <td className="px-4 py-3 font-bold text-blue-700">
                                  {order.orderCode}
                                </td>
                                <td className="px-4 py-3 text-slate-700">
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={getTruckImage(order.truck)}
                                      alt={order.truck?.makeModel || "Camión"}
                                      className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                                    />
                                    <div>
                                      <p className="font-bold text-slate-900">
                                        {order.truck?.unitNumber || "—"}
                                      </p>
                                      <p className="text-xs text-slate-500">
                                        {order.truck?.makeModel || "Vehículo"}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-slate-700">
                                  {order.client?.companyName ||
                                    order.client?.name ||
                                    "Cliente"}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${statusBadge(
                                      order.status
                                    )}`}
                                  >
                                    {order.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-2">
                          <Activity className="w-6 h-6 text-blue-600" />
                          <h3 className="font-black text-lg">Estado del taller</h3>
                        </div>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      </div>

                      <div className="space-y-5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center">
                            <CheckCircle2 className="text-emerald-600 w-6 h-6" />
                          </div>
                          <div>
                            <p className="font-bold text-sm">Operaciones activas</p>
                            <p className="text-xs text-slate-500">
                              {activeOrders.length} órdenes en proceso
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center">
                            <Truck className="text-blue-600 w-6 h-6" />
                          </div>
                          <div>
                            <p className="font-bold text-sm">Vehículos en taller</p>
                            <p className="text-xs text-slate-500">
                              {activeTrucks.length} unidades ubicadas
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center">
                            <AlertTriangle className="text-amber-600 w-6 h-6" />
                          </div>
                          <div>
                            <p className="font-bold text-sm">
                              Solicitudes de clientes
                            </p>
                            <p className="text-xs text-slate-500">
                              {pendingRequests.length} camiones reportados nuevos
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-slate-100 pt-4">
                          <div className="flex justify-between text-sm mb-2">
                            <span className="font-semibold text-slate-600">
                              Órdenes completadas en panel
                            </span>
                            <span className="font-black text-emerald-600">
                              {dashboardOrders.length
                                ? Math.round(
                                    (completedOrders.length /
                                      dashboardOrders.length) *
                                      100
                                  )
                                : 0}
                              %
                            </span>
                          </div>

                          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full transition-all"
                              style={{
                                width: `${
                                  dashboardOrders.length
                                    ? (completedOrders.length /
                                        dashboardOrders.length) *
                                      100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* ORDERS · TAREAS DE HOY + FILTROS RÁPIDOS */}
              {effectiveTab === "orders" && (
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
                  <div className="p-5 border-b border-slate-100 space-y-4">
                    <div className="flex flex-wrap justify-between items-center gap-3">
                      <div>
                        <h3 className="font-black text-lg">
                          {isMechanic ? "Mis tareas de hoy" : "Registro de órdenes"}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {displayedOrders.length} resultados · Filtra por compañía
                          contratista o mecánico.
                        </p>
                      </div>

                      {isAdmin && (
                        <button
                          onClick={() => setShowNewOrder(true)}
                          className="bg-blue-600 text-white rounded-xl px-4 py-2.5 text-sm font-bold flex gap-2 items-center"
                        >
                          <Plus className="w-4 h-4" />
                          Crear orden
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                        <Filter className="w-4 h-4 text-blue-600" />
                        Filtros rápidos
                      </div>

                      <select
                        value={companyFilter}
                        onChange={(e) => setCompanyFilter(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800"
                      >
                        <option value="ALL">Todas las compañías (7 flotas)</option>
                        {companyOptions.map((company) => (
                          <option key={company} value={company}>
                            {company}
                          </option>
                        ))}
                      </select>

                      <select
                        value={mechanicFilter}
                        onChange={(e) => setMechanicFilter(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800"
                      >
                        <option value="ALL">Todos los mecánicos</option>
                        {mechanicOptions.map((mech) => (
                          <option key={mech} value={mech}>
                            Mecánico {mech}
                          </option>
                        ))}
                      </select>

                      {(companyFilter !== "ALL" ||
                        mechanicFilter !== "ALL" ||
                        search.trim() !== "") && (
                        <button
                          type="button"
                          onClick={() => {
                            setCompanyFilter("ALL");
                            setMechanicFilter("ALL");
                            setSearch("");
                          }}
                          className="text-xs font-bold text-blue-600 hover:underline ml-auto"
                        >
                          Limpiar filtros
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase">
                        <tr>
                          <th className="p-4">Código</th>
                          <th className="p-4">Vehículo</th>
                          <th className="p-4">Cliente</th>
                          <th className="p-4">Mecánico</th>
                          <th className="p-4">Descripción / Nota Cliente</th>
                          <th className="p-4">Estado</th>
                          {isAdmin && <th className="p-4">Costo</th>}
                          <th className="p-4">Acciones</th>
                        </tr>
                      </thead>

                      <tbody>
                        {displayedOrders.map((order) => (
                          <tr
                            key={order._id}
                            className="border-t border-slate-100 hover:bg-blue-50/40"
                          >
                            <td className="p-4 font-black text-blue-700">
                              {order.orderCode}
                            </td>

                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <img
                                  src={getTruckImage(order.truck)}
                                  alt={order.truck?.makeModel || "Camión"}
                                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                                />
                                <div>
                                  <p className="font-bold">
                                    {order.truck?.unitNumber || "—"}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {order.truck?.makeModel || "—"}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="p-4">
                              {order.client?.companyName ||
                                order.client?.name ||
                                "—"}
                            </td>

                            <td className="p-4">
                              {isAdmin ? (
                                <select
                                  value={order.mechanics[0]?._id ?? ""}
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      updateOrder({
                                        orderId: order._id,
                                        mechanicId: e.target.value as Id<"users">,
                                      });
                                    }
                                  }}
                                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold"
                                >
                                  <option value="">Sin asignar</option>
                                  {data.mechanics.map((m) => (
                                    <option key={m._id} value={m._id}>
                                      {m.name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-xs font-bold text-slate-700">
                                  {order.mechanics[0]?.name ||
                                    order.technicalReport?.mechanicName ||
                                    "Asignado"}
                                </span>
                              )}
                            </td>

                            <td className="p-4 max-w-[260px] space-y-1">
                              <p className="truncate">{order.faultDescription}</p>
                              {order.faultCode && (
                                <p className="text-xs text-amber-600">
                                  {order.faultCode}
                                </p>
                              )}
                              {order.clientApprovalStatus && (
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${approvalBadge(
                                    order.clientApprovalStatus
                                  )}`}
                                >
                                  Cliente: {order.clientApprovalStatus}
                                </span>
                              )}
                              {order.clientComment && (
                                <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-2 py-1">
                                  {order.clientComment}
                                </p>
                              )}
                            </td>

                            <td className="p-4">
                              <select
                                value={order.status}
                                onChange={(event) =>
                                  updateOrder({
                                    orderId: order._id,
                                    status: event.target.value as StatusType,
                                  })
                                }
                                className={`rounded-lg px-2 py-2 text-xs font-bold border-0 ${statusBadge(
                                  order.status
                                )}`}
                              >
                                {STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </td>

                            {isAdmin && (
                              <td className="p-4 font-bold">
                                {money(order.totalCost)}
                              </td>
                            )}

                            <td className="p-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  disabled={!order.truck}
                                  onClick={() => openTechModal(order)}
                                  className="bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-40"
                                >
                                  <FileText className="w-3.5 h-3.5 inline mr-1" />
                                  Ficha y Fotos
                                </button>

                                {order.status === "Listo" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      archiveOrderFromDashboard({
                                        orderId: order._id,
                                      })
                                    }
                                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg px-2.5 py-2 text-xs font-bold whitespace-nowrap"
                                  >
                                    Quitar del panel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* BAYS AND YARD */}
              {effectiveTab === "bays" && (
                <section className="space-y-5 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {LOCATIONS.map((location) => {
                      const trucks = data.trucks.filter(
                        (truck) => truck.location === location
                      );
                      const isBay = location.startsWith("Bahía");

                      return (
                        <div
                          key={location}
                          className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                        >
                          <div
                            className={`p-4 flex justify-between items-center ${
                              isBay ? "bg-blue-50" : "bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <MapPin className="w-5 h-5 text-blue-600" />
                              <h3 className="font-black">{location}</h3>
                            </div>

                            <span className="bg-white px-3 py-1 rounded-full text-xs font-bold text-blue-700">
                              {trucks.length} unidades
                            </span>
                          </div>

                          <div className="p-4 space-y-4 min-h-[150px]">
                            {trucks.map((truck) => (
                              <div
                                key={truck._id}
                                className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40"
                              >
                                <div className="relative h-36 w-full bg-[#061a3b] overflow-hidden">
                                  <img
                                    src={getTruckImage(truck)}
                                    alt={truck.makeModel}
                                    className="w-full h-full object-cover"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />

                                  <span className="absolute top-2.5 left-2.5 bg-blue-600 text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow">
                                    Unidad {truck.unitNumber}
                                  </span>

                                  <label
                                    title="Subir o cambiar foto de la unidad"
                                    className="absolute top-2.5 right-2.5 cursor-pointer bg-white/95 hover:bg-white text-slate-900 text-[11px] font-bold px-2.5 py-1.5 rounded-lg shadow flex items-center gap-1.5 transition"
                                  >
                                    <Camera className="w-3.5 h-3.5 text-blue-600" />
                                    {uploadingTruckId === truck._id
                                      ? "Subiendo..."
                                      : truck.resolvedPhoto
                                      ? "Cambiar foto"
                                      : "Subir foto"}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      disabled={uploadingTruckId === truck._id}
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          handleQuickTruckPhoto(
                                            truck._id,
                                            file
                                          );
                                        }
                                      }}
                                    />
                                  </label>

                                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                                    <p className="font-bold text-sm truncate">
                                      {truck.makeModel}
                                    </p>
                                    <p className="text-[11px] text-slate-300">
                                      {truck.year ? `${truck.year} · ` : ""}
                                      {truck.engine || truck.plate}
                                    </p>
                                  </div>
                                </div>

                                <div className="p-3">
                                  <select
                                    value={truck.location}
                                    disabled={savingLocation === truck._id}
                                    onChange={(event) =>
                                      handleMoveTruck(
                                        truck._id,
                                        event.target.value as LocationType
                                      )
                                    }
                                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-semibold"
                                  >
                                    {LOCATIONS.map((item) => (
                                      <option key={item} value={item}>
                                        {item}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* INVENTORY */}
              {effectiveTab === "inventory" && (
                <section className="space-y-5 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white rounded-2xl p-5 border border-slate-200">
                      <Package className="text-blue-600 w-7 h-7 mb-3" />
                      <p className="text-2xl font-black">
                        {data.inventory.length}
                      </p>
                      <p className="text-xs text-slate-500">
                        Productos registrados
                      </p>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-200">
                      <Boxes className="text-emerald-600 w-7 h-7 mb-3" />
                      <p className="text-2xl font-black">
                        {data.inventory.reduce(
                          (sum, item) => sum + item.stockQty,
                          0
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        Unidades en existencia
                      </p>
                    </div>

                    <div className="bg-white rounded-2xl p-5 border border-slate-200">
                      <AlertTriangle className="text-amber-500 w-7 h-7 mb-3" />
                      <p className="text-2xl font-black">{lowStock.length}</p>
                      <p className="text-xs text-slate-500">Alertas de stock</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
                      <div>
                        <h3 className="font-black text-lg">
                          Inventario de repuestos
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                          Piezas, foto de referencia, vehículo compatible y
                          existencias.
                        </p>
                      </div>

                      <button
                        onClick={() => setShowNewPart(true)}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2.5 text-sm font-bold shadow transition"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar pieza
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 text-xs">
                          <tr>
                            <th className="p-4">Foto</th>
                            <th className="p-4">SKU</th>
                            <th className="p-4">Repuesto</th>
                            <th className="p-4">Vehículo Compatible</th>
                            <th className="p-4">Categoría</th>
                            <th className="p-4">Stock</th>
                            {isAdmin && <th className="p-4">Precio</th>}
                            <th className="p-4">Estado</th>
                          </tr>
                        </thead>

                        <tbody>
                          {data.inventory.map((part) => {
                            const warning = part.stockQty <= part.minAlert;
                            return (
                              <tr
                                key={part._id}
                                className="border-t border-slate-100 hover:bg-blue-50/30"
                              >
                                <td className="p-4">
                                  <label className="cursor-pointer w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center hover:opacity-80 transition">
                                    {part.resolvedPhoto ? (
                                      <img
                                        src={part.resolvedPhoto}
                                        alt={part.partName}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="flex flex-col items-center text-blue-600">
                                        <Camera className="w-5 h-5" />
                                        <span className="text-[9px] font-bold">
                                          + Foto
                                        </span>
                                      </div>
                                    )}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        const storageId =
                                          await uploadFileToConvex(file);
                                        await updateInventoryPart({
                                          inventoryId: part._id,
                                          photoStorageId: storageId,
                                        });
                                      }}
                                    />
                                  </label>
                                </td>
                                <td className="p-4 font-mono text-xs font-bold text-blue-700">
                                  {part.sku}
                                </td>
                                <td className="p-4 font-bold">
                                  {part.partName}
                                </td>
                                <td className="p-4">
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold">
                                    {part.compatibleVehicle || "Universal / Varios"}
                                  </span>
                                </td>
                                <td className="p-4 text-slate-500">
                                  {part.category}
                                </td>
                                <td className="p-4 font-black">
                                  {part.stockQty}
                                </td>
                                {isAdmin && (
                                  <td className="p-4 font-bold">
                                    {money(part.unitPrice)}
                                  </td>
                                )}
                                <td className="p-4">
                                  <span
                                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                                      warning
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-emerald-100 text-emerald-700"
                                    }`}
                                  >
                                    {warning ? "Stock bajo" : "Disponible"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <h3 className="font-black text-lg mb-4">
                      Registrar repuesto utilizado
                    </h3>

                    <select
                      value={consumeOrderId}
                      onChange={(event) => setConsumeOrderId(event.target.value)}
                      className="w-full md:max-w-md bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm mb-4"
                    >
                      <option value="">Seleccionar orden de trabajo</option>
                      {displayedOrders
                        .filter((order) => order.status !== "Listo")
                        .map((order) => (
                          <option key={order._id} value={order._id}>
                            {order.orderCode} — {order.truck?.unitNumber}
                          </option>
                        ))}
                    </select>

                    <div className="flex gap-3 items-center mb-5">
                      <label className="text-xs font-bold text-slate-600">
                        Cantidad
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={consumeQuantity}
                        onChange={(event) =>
                          setConsumeQuantity(event.target.value)
                        }
                        className="w-24 border border-slate-200 rounded-lg p-2 text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      {data.inventory.map((part) => (
                        <div
                          key={part._id}
                          className="flex flex-wrap items-center justify-between gap-3 border border-slate-100 rounded-xl p-3"
                        >
                          <div className="flex items-center gap-3">
                            {part.resolvedPhoto && (
                              <img
                                src={part.resolvedPhoto}
                                alt={part.partName}
                                className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                              />
                            )}
                            <div>
                              <p className="font-bold text-sm">
                                {part.partName}
                              </p>
                              <p className="text-xs text-slate-500">
                                {part.compatibleVehicle
                                  ? `${part.compatibleVehicle} · `
                                  : ""}
                                Stock: {part.stockQty}
                                {isAdmin ? ` · ${money(part.unitPrice)}` : ""}
                              </p>
                            </div>
                          </div>

                          <button
                            disabled={
                              !consumeOrderId ||
                              part.stockQty < Number(consumeQuantity) ||
                              consumingPart === part._id
                            }
                            onClick={() => handleConsumePart(part._id)}
                            className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-4 py-2 text-xs font-bold"
                          >
                            {consumingPart === part._id
                              ? "Procesando..."
                              : "Utilizar repuesto"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* MI VEHÍCULO DEL CLIENTE */}
              {effectiveTab === "fleet" && isClient && (
                <section className="space-y-6 animate-fade-in">
                  <div className="rounded-2xl bg-gradient-to-r from-[#061a3b] to-blue-700 p-6 md:p-8 text-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-blue-200">
                          MechanicsSolutions · Fleet
                        </p>
                        <h2 className="text-2xl md:text-3xl font-black mt-2">
                          Mi Vehículo
                        </h2>
                        <p className="text-sm text-blue-100 mt-2">
                          Todos los camiones registrados para {activeFleetName}.
                          Cada unidad conserva su propia ficha técnica e historial.
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/10 border border-white/20 px-5 py-4 min-w-28 text-center">
                        <p className="text-3xl font-black">
                          {myRepairedTrucks.length}
                        </p>
                        <p className="text-xs text-blue-100">
                          Unidades registradas
                        </p>
                      </div>
                    </div>
                  </div>

                  {myRepairedTrucks.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                      <Truck className="w-12 h-12 text-blue-500 mx-auto mb-3" />
                      <h3 className="font-black text-lg text-slate-900">
                        Tu flota aparecerá aquí
                      </h3>
                      <p className="text-sm text-slate-500 mt-2 max-w-lg mx-auto">
                        Cuando el taller complete la ficha técnica inicial de un
                        camión, la unidad quedará registrada aquí automáticamente.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                      {myRepairedTrucks.map((truck) => {
                        const latestOrder = data.workOrders.find(
                          (o) => o.truckId === truck._id
                        );
                        const isSelected = selectedClientTruckId === truck._id;
                        const historyItems =
                          truck.repairHistory && truck.repairHistory.length > 0
                            ? truck.repairHistory
                            : latestOrder?.technicalReport
                            ? [
                                {
                                  orderId: String(latestOrder._id),
                                  orderCode: latestOrder.orderCode,
                                  date:
                                    latestOrder.technicalReport.updatedAt ||
                                    "Reciente",
                                  mechanicName:
                                    latestOrder.technicalReport.mechanicName ||
                                    "Taller",
                                  mileage: truck.mileage || "—",
                                  faultCode: latestOrder.faultCode || "",
                                  symptoms:
                                    latestOrder.technicalReport.symptoms ||
                                    latestOrder.faultDescription,
                                  rootCause:
                                    latestOrder.technicalReport.rootCause ||
                                    latestOrder.faultDescription,
                                  recommendedParts:
                                    latestOrder.technicalReport
                                      .recommendedParts || "—",
                                  status: latestOrder.status,
                                  totalCost: latestOrder.totalCost,
                                  newPartUrl: latestOrder.newPartUrl,
                                  damagedPartUrl: latestOrder.damagedPartUrl,
                                  truckPhotoUrl: truck.resolvedPhoto,
                                },
                              ]
                            : [];

                        return (
                          <article
                            key={truck._id}
                            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedClientTruckId(
                                  isSelected ? null : truck._id
                                )
                              }
                              className="w-full text-left group"
                            >
                              <div className="relative h-48 bg-slate-100 overflow-hidden">
                                <img
                                  src={getTruckImage(truck)}
                                  alt={`Camión ${truck.unitNumber}`}
                                  className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
                                />
                                <span className="absolute top-3 left-3 bg-[#061a3b]/90 text-white text-xs font-bold px-3 py-1.5 rounded-lg">
                                  UNIDAD {truck.unitNumber}
                                </span>
                                <span className="absolute top-3 right-3 bg-white/95 text-blue-700 text-xs font-bold px-3 py-1.5 rounded-lg">
                                  {isSelected ? "Cerrar ficha" : "Ver ficha"}
                                </span>
                              </div>
                              <div className="p-5 flex items-center justify-between gap-3">
                                <div>
                                  <h3 className="font-black text-lg text-slate-900">
                                    {truck.makeModel || "Camión comercial"}{" "}
                                    {truck.year ? `· ${truck.year}` : ""}
                                  </h3>
                                  <p className="text-xs text-slate-500 mt-1">
                                    VIN: {truck.vin || "Pendiente"} · Placa:{" "}
                                    {truck.plate || "Pendiente"}
                                  </p>
                                </div>
                                <div className="shrink-0 rounded-xl bg-blue-50 text-blue-700 p-3">
                                  <Truck className="w-5 h-5" />
                                </div>
                              </div>
                            </button>

                            {isSelected && (
                              <div className="border-t border-slate-100 p-5 space-y-5 bg-slate-50/60">
                                <div>
                                  <h4 className="font-black text-sm text-slate-900 mb-3">
                                    Ficha técnica de la unidad
                                  </h4>
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {[
                                      ["Unidad", truck.unitNumber],
                                      ["Marca / Modelo", truck.makeModel],
                                      ["Año", truck.year],
                                      ["VIN", truck.vin],
                                      ["Placa", truck.plate],
                                      ["Motor", truck.engine],
                                      ["Millaje", truck.mileage],
                                      ["Ubicación", truck.location],
                                    ].map(([label, value]) => (
                                      <div
                                        key={String(label)}
                                        className="rounded-xl bg-white border border-slate-200 p-3"
                                      >
                                        <p className="text-[10px] uppercase tracking-wide text-slate-400 font-bold">
                                          {label}
                                        </p>
                                        <p className="text-sm font-bold text-slate-800 mt-1 break-words">
                                          {value || "—"}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <h4 className="font-black text-sm text-slate-900 mb-3">
                                    Historial de reparaciones (
                                    {historyItems.length})
                                  </h4>
                                  {historyItems.length === 0 ? (
                                    <p className="text-sm text-slate-500 bg-white border border-slate-200 rounded-xl p-4">
                                      La ficha inicial está registrada. Las
                                      reparaciones aparecerán aquí conforme se
                                      completen nuevos servicios.
                                    </p>
                                  ) : (
                                    historyItems.map((rep, idx) => (
                                      <div
                                        key={`${rep.orderCode || "servicio"}-${idx}`}
                                        className="bg-white border border-slate-200 rounded-xl p-4 mb-3 space-y-3"
                                      >
                                        <div className="flex flex-wrap justify-between gap-2">
                                          <p className="font-black text-sm text-blue-700">
                                            {rep.orderCode ||
                                              `Servicio ${idx + 1}`}
                                          </p>
                                          <span className="text-xs text-slate-500">
                                            {rep.date || "Fecha no disponible"}
                                          </span>
                                        </div>
                                        <p className="text-xs text-slate-700">
                                          <strong>Trabajo realizado:</strong>{" "}
                                          {rep.rootCause || rep.symptoms || "—"}
                                        </p>
                                        <p className="text-xs text-slate-700">
                                          <strong>Piezas:</strong>{" "}
                                          {rep.recommendedParts || "—"}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          Mecánico: {rep.mechanicName || "Taller"} ·
                                          Millaje:{" "}
                                          {rep.mileage || truck.mileage || "—"}
                                        </p>
                                        {(rep.truckPhotoUrl ||
                                          rep.damagedPartUrl ||
                                          rep.newPartUrl) && (
                                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                            {rep.truckPhotoUrl && (
                                              <img
                                                src={rep.truckPhotoUrl}
                                                alt="Camión"
                                                className="w-full h-28 object-cover rounded-lg border"
                                              />
                                            )}
                                            {rep.damagedPartUrl && (
                                              <img
                                                src={rep.damagedPartUrl}
                                                alt="Pieza reemplazada"
                                                className="w-full h-28 object-cover rounded-lg border border-red-200"
                                              />
                                            )}
                                            {rep.newPartUrl && (
                                              <img
                                                src={rep.newPartUrl}
                                                alt="Pieza nueva"
                                                className="w-full h-28 object-cover rounded-lg border border-emerald-200"
                                              />
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* CLIENT PORTAL */}
              {effectiveTab === "clientPortal" && (isClient || isAdmin) && (
                <section className="space-y-6 animate-fade-in">
                  {isClient ? (
                    <>
                      <div className="bg-white rounded-2xl border-2 border-blue-200 p-6 shadow-sm">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                            <Truck className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="font-black text-lg text-slate-900">
                              Nueva Orden de Servicio — {activeFleetName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              Ingresa el número de camión y dónde se encuentra para
                              enviarlo al taller.
                            </p>
                          </div>
                        </div>

                        <form
                          onSubmit={handleClientRequestSubmit}
                          className="grid grid-cols-1 md:grid-cols-2 gap-4"
                        >
                          <div>
                            <label className="block text-xs font-bold mb-1.5 text-slate-700">
                              Número de Camión *
                            </label>
                            <input
                              required
                              value={clientTruckNum}
                              onChange={(e) => setClientTruckNum(e.target.value)}
                              placeholder="Ej. #304"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold mb-1.5 text-slate-700">
                              Lugar donde se encuentra *
                            </label>
                            <input
                              required
                              value={clientTruckLoc}
                              onChange={(e) => setClientTruckLoc(e.target.value)}
                              placeholder="Ej. Terminal Niles / Patio / En Ruta"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold"
                            />
                          </div>

                          <div className="md:col-span-2">
                            <VoiceDiagnosticInput
                              label="Falla o Servicio (Opcional — escribe o dicta por voz)"
                              placeholder="Ej. Check Engine / Frenos / PM o dicta la falla en español o inglés..."
                              value={clientFaultDesc}
                              onChange={setClientFaultDesc}
                              rows={3}
                            />
                          </div>

                          <div className="md:col-span-2 flex justify-end">
                            <button
                              type="submit"
                              disabled={sendingClientReq}
                              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-6 py-3 rounded-xl text-sm font-bold shadow transition"
                            >
                              <Send className="w-4 h-4" />
                              {sendingClientReq
                                ? "Enviando al taller..."
                                : "Nueva Orden"}
                            </button>
                          </div>
                        </form>
                      </div>

                      {/* APROBACIÓN DE REPARACIONES Y COMENTARIOS DEL CLIENTE */}
                      {myClientOrders.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                          <div>
                            <h3 className="font-black text-lg text-slate-900">
                              Aprobación de Reparaciones y Comentarios
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              Revisa el diagnóstico de tus unidades y aprueba la
                              reparación o deja una observación para el taller.
                            </p>
                          </div>

                          <div className="space-y-4">
                            {myClientOrders.map((order) => {
                              const currentComment =
                                clientCommentsDraft[order._id] !== undefined
                                  ? clientCommentsDraft[order._id]
                                  : order.clientComment ?? "";
                              const approval =
                                order.clientApprovalStatus ?? "Pendiente";

                              return (
                                <div
                                  key={order._id}
                                  className="rounded-2xl border border-slate-200 p-4 bg-slate-50/50 space-y-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <span className="font-black text-sm text-blue-700">
                                        {order.orderCode} · Unidad{" "}
                                        {order.truck?.unitNumber || "—"}
                                      </span>
                                      <p className="text-xs text-slate-600 mt-0.5">
                                        {order.technicalReport?.rootCause ||
                                          order.faultDescription}
                                      </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${statusBadge(
                                          order.status
                                        )}`}
                                      >
                                        {order.status}
                                      </span>
                                      <span
                                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${approvalBadge(
                                          approval
                                        )}`}
                                      >
                                        {approval}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex flex-col sm:flex-row gap-2">
                                    <div className="relative flex-1">
                                      <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                      <input
                                        value={currentComment}
                                        onChange={(e) =>
                                          setClientCommentsDraft((prev) => ({
                                            ...prev,
                                            [order._id]: e.target.value,
                                          }))
                                        }
                                        placeholder="Escribe un comentario o instrucción para el mecánico..."
                                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs"
                                      />
                                    </div>

                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        disabled={
                                          savingDecisionOrderId === order._id
                                        }
                                        onClick={() =>
                                          handleClientDecision(
                                            order._id,
                                            "Aprobada",
                                            currentComment
                                          )
                                        }
                                        className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap"
                                      >
                                        {savingDecisionOrderId === order._id
                                          ? "Guardando..."
                                          : "Aprobar reparación"}
                                      </button>

                                      <button
                                        type="button"
                                        disabled={
                                          savingDecisionOrderId === order._id
                                        }
                                        onClick={() =>
                                          handleClientDecision(
                                            order._id,
                                            "Con Observación",
                                            currentComment
                                          )
                                        }
                                        className="bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"
                                      >
                                        Enviar comentario
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* MIS VEHÍCULOS REPARADOS */}
                      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                        <div>
                          <h3 className="font-black text-lg text-slate-900">
                            Mis Vehículos Reparados
                          </h3>
                          <p className="text-xs text-slate-500 mt-1">
                            Abre la ficha técnica de cada camión para consultar su
                            historial de reparaciones y las fotos de las piezas
                            nuevas colocadas.
                          </p>
                        </div>

                        {myRepairedTrucks.length === 0 ? (
                          <p className="text-sm text-slate-400">
                            Aún no hay camiones registrados en el historial de tu
                            flota.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {myRepairedTrucks.map((truck) => {
                              const latestOrder = data.workOrders.find(
                                (o) => o.truckId === truck._id
                              );
                              const isSelected =
                                selectedClientTruckId === truck._id;
                              const historyItems =
                                truck.repairHistory &&
                                truck.repairHistory.length > 0
                                  ? truck.repairHistory
                                  : latestOrder?.technicalReport
                                  ? [
                                      {
                                        orderId: String(latestOrder._id),
                                        orderCode: latestOrder.orderCode,
                                        date:
                                          latestOrder.technicalReport
                                            .updatedAt || "Reciente",
                                        mechanicName:
                                          latestOrder.technicalReport
                                            .mechanicName || "Taller",
                                        mileage: truck.mileage || "—",
                                        faultCode: latestOrder.faultCode || "",
                                        symptoms:
                                          latestOrder.technicalReport.symptoms ||
                                          latestOrder.faultDescription,
                                        rootCause:
                                          latestOrder.technicalReport
                                            .rootCause ||
                                          latestOrder.faultDescription,
                                        recommendedParts:
                                          latestOrder.technicalReport
                                            .recommendedParts || "—",
                                        status: latestOrder.status,
                                        totalCost: latestOrder.totalCost,
                                        newPartUrl: latestOrder.newPartUrl,
                                        damagedPartUrl:
                                          latestOrder.damagedPartUrl,
                                        truckPhotoUrl: truck.resolvedPhoto,
                                      },
                                    ]
                                  : [];

                              return (
                                <div
                                  key={truck._id}
                                  className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/40"
                                >
                                  <div className="p-4 flex items-center justify-between gap-3 bg-white border-b border-slate-100">
                                    <div className="flex items-center gap-3">
                                      <img
                                        src={getTruckImage(truck)}
                                        alt={truck.makeModel}
                                        className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                                      />
                                      <div>
                                        <p className="font-black text-slate-900 text-base">
                                          Unidad {truck.unitNumber}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          {truck.makeModel}{" "}
                                          {truck.year ? `· ${truck.year}` : ""}
                                        </p>
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedClientTruckId(
                                          isSelected ? null : truck._id
                                        )
                                      }
                                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition"
                                    >
                                      {isSelected
                                        ? "Cerrar ficha"
                                        : "Ver ficha técnica"}
                                    </button>
                                  </div>

                                  {isSelected && (
                                    <div className="p-4 space-y-4">
                                      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                                        <p className="text-xs font-black uppercase tracking-wider text-blue-700">
                                          Ficha Técnica de la Unidad
                                        </p>
                                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                                          <p>
                                            <strong>Motor:</strong>{" "}
                                            {truck.engine || "—"}
                                          </p>
                                          <p>
                                            <strong>Millaje:</strong>{" "}
                                            {truck.mileage || "—"}
                                          </p>
                                          <p>
                                            <strong>VIN:</strong>{" "}
                                            {truck.vin || "—"}
                                          </p>
                                          <p>
                                            <strong>Placas:</strong>{" "}
                                            {truck.plate || "—"}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="space-y-3">
                                        <h4 className="font-black text-sm text-slate-900">
                                          Historial de reparaciones (
                                          {historyItems.length})
                                        </h4>

                                        {historyItems.map((rep, idx) => (
                                          <div
                                            key={`${rep.orderCode}-${idx}`}
                                            className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
                                          >
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="font-black text-xs text-blue-700">
                                                {rep.orderCode} · {rep.date}
                                              </span>
                                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                                                {rep.status}
                                              </span>
                                            </div>

                                            <p className="text-xs text-slate-800">
                                              <strong>Reparación realizada:</strong>{" "}
                                              {rep.rootCause ||
                                                rep.symptoms ||
                                                "—"}
                                            </p>
                                            <p className="text-xs text-slate-700">
                                              <strong>Piezas colocadas:</strong>{" "}
                                              {rep.recommendedParts}
                                            </p>
                                            <p className="text-[11px] text-slate-500">
                                              Mecánico: {rep.mechanicName} ·
                                              Millaje: {rep.mileage}
                                            </p>

                                            {(rep.newPartUrl ||
                                              rep.damagedPartUrl) && (
                                              <div className="grid grid-cols-2 gap-3 pt-1">
                                                {rep.newPartUrl && (
                                                  <div>
                                                    <p className="text-[11px] font-bold text-emerald-700 mb-1">
                                                      Pieza nueva colocada
                                                    </p>
                                                    <img
                                                      src={rep.newPartUrl}
                                                      alt="Pieza nueva colocada"
                                                      className="w-full h-28 object-cover rounded-lg border border-emerald-200"
                                                    />
                                                  </div>
                                                )}
                                                {rep.damagedPartUrl && (
                                                  <div>
                                                    <p className="text-[11px] font-bold text-red-600 mb-1">
                                                      Pieza reemplazada
                                                    </p>
                                                    <img
                                                      src={rep.damagedPartUrl}
                                                      alt="Pieza reemplazada"
                                                      className="w-full h-28 object-cover rounded-lg border border-red-200"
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
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="rounded-2xl bg-gradient-to-r from-[#061a3b] to-blue-700 p-7 text-white">
                        <UserCheck className="w-10 h-10 text-blue-300 mb-4" />
                        <h3 className="text-2xl font-black">
                          Portal de clientes (Vista de Administrador)
                        </h3>
                        <p className="text-blue-100 text-sm mt-2 max-w-xl">
                          Recibe las unidades reportadas por tus clientes, asígnales
                          un mecánico y publica sus fichas técnicas con precios y
                          fotos.
                        </p>
                      </div>

                      {data.serviceRequests.some(
                        (req) => req.status === "Solicitud Nueva"
                      ) && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-5">
                          <h4 className="font-black text-base mb-3">
                            Unidades reportadas por clientes (Pendientes de asignar)
                          </h4>
                          <div className="space-y-3">
                            {data.serviceRequests
                              .filter((req) => req.status === "Solicitud Nueva")
                              .map((req) => (
                                <div
                                  key={req._id}
                                  className="border border-slate-100 rounded-xl p-4 flex flex-wrap justify-between items-center gap-3"
                                >
                                  <div>
                                    <p className="font-black text-blue-700 text-sm">
                                      {req.requestCode} · Camión {req.truckNumber}
                                      {req.client
                                        ? ` (${
                                            req.client.companyName ||
                                            req.client.name
                                          })`
                                        : ""}
                                    </p>
                                    <p className="text-xs text-slate-600 mt-0.5">
                                      <strong>Lugar:</strong> {req.location} ·{" "}
                                      <strong>Detalles:</strong>{" "}
                                      {req.faultDescription}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadge(
                                        req.status
                                      )}`}
                                    >
                                      {req.status}
                                    </span>

                                    <select
                                      value={selectedMechForReq[req._id] ?? ""}
                                      onChange={(e) =>
                                        setSelectedMechForReq((prev) => ({
                                          ...prev,
                                          [req._id]: e.target.value,
                                        }))
                                      }
                                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                                    >
                                      <option value="">Asignar mecánico...</option>
                                      {data.mechanics.map((m) => (
                                        <option key={m._id} value={m._id}>
                                          {m.name}
                                        </option>
                                      ))}
                                    </select>

                                    <button
                                      onClick={() =>
                                        convertRequest({
                                          requestId: req._id,
                                          assignedMechanicId:
                                            selectedMechForReq[req._id]
                                              ? (selectedMechForReq[
                                                  req._id
                                                ] as Id<"users">)
                                              : undefined,
                                        })
                                      }
                                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-3.5 py-1.5 text-xs font-bold"
                                    >
                                      Crear Orden y Ficha
                                    </button>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {data.clients.map((client) => {
                        const clientOrders = data.workOrders.filter(
                          (order) => order.clientId === client._id
                        );

                        return (
                          <div
                            key={client._id}
                            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center">
                                <Users className="w-6 h-6" />
                              </div>
                              <div>
                                <h4 className="font-black">
                                  {client.companyName || client.name}
                                </h4>
                                <p className="text-xs text-slate-500">
                                  {client.email}
                                </p>
                              </div>
                            </div>

                            <div className="space-y-4">
                              {clientOrders.map((order) => (
                                <div
                                  key={order._id}
                                  className="border border-slate-200 rounded-xl p-4 space-y-3"
                                >
                                  <div className="flex flex-wrap justify-between items-center gap-2">
                                    <p className="font-black text-blue-700">
                                      {order.orderCode}
                                    </p>
                                    <div className="flex items-center gap-2">
                                      {order.clientApprovalStatus && (
                                        <span
                                          className={`rounded-full px-3 py-1 text-xs font-bold ${approvalBadge(
                                            order.clientApprovalStatus
                                          )}`}
                                        >
                                          {order.clientApprovalStatus}
                                        </span>
                                      )}
                                      <span
                                        className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadge(
                                          order.status
                                        )}`}
                                      >
                                        {order.status}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3">
                                    <img
                                      src={getTruckImage(order.truck)}
                                      alt={order.truck?.makeModel || "Camión"}
                                      className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                                    />
                                    <div>
                                      <p className="font-bold text-sm">
                                        {order.truck?.unitNumber} —{" "}
                                        {order.truck?.makeModel}
                                      </p>
                                      <p className="text-xs text-slate-600 mt-0.5">
                                        {order.faultDescription}
                                      </p>
                                      {order.clientComment && (
                                        <p className="text-xs text-blue-700 font-semibold mt-1">
                                          Comentario del cliente:{" "}
                                          {order.clientComment}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap gap-4 text-xs pt-1">
                                    <span className="font-black text-slate-900">
                                      Total servicio: {money(order.totalCost)}
                                    </span>
                                    {order.technicalReport?.mechanicName && (
                                      <span className="text-blue-700 font-bold">
                                        Mecánico:{" "}
                                        {order.technicalReport.mechanicName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </section>
              )}

              {/* ADMIN CLIENTES */}
              {effectiveTab === "adminClients" && isAdmin && (
                <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
                  <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                      <h3 className="font-black text-lg">
                        Compañías Clientes y Accesos al Portal
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Precarga las 7 compañías contratistas de una vez o da de
                        alta clientes individuales.
                      </p>
                    </div>

                    <button
                      onClick={async () => {
                        const res = await seedClients();
                        alert(res);
                      }}
                      className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow transition"
                    >
                      <Users className="w-4 h-4" />
                      Precargar las 7 compañías
                    </button>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newMemberName.trim() || !newMemberEmail.trim()) return;
                      await createTeamMember({
                        name: newMemberName,
                        companyName: newMemberCompany || newMemberName,
                        email: newMemberEmail,
                        role: "client",
                      });
                      setNewMemberName("");
                      setNewMemberCompany("");
                      setNewMemberEmail("");
                      alert("Cliente registrado.");
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200"
                  >
                    <input
                      required
                      value={newMemberCompany}
                      onChange={(e) => setNewMemberCompany(e.target.value)}
                      placeholder="Nombre de la Compañía (Ej. North West)"
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                    />
                    <input
                      required
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="Nombre del Contacto / Encargado"
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                    />
                    <input
                      required
                      type="text"
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="Usuario o correo de acceso (Ej. northwest)"
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2.5 text-xs font-bold"
                    >
                      + Registrar Cliente
                    </button>
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                        <tr>
                          <th className="p-4">Compañía</th>
                          <th className="p-4">Contacto</th>
                          <th className="p-4">Usuario / Acceso</th>
                          <th className="p-4">Unidades</th>
                          <th className="p-4">Órdenes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.clients.map((client) => {
                          const truckCount = data.trucks.filter(
                            (t) => t.ownerId === client._id
                          ).length;
                          const orderCount = data.workOrders.filter(
                            (o) => o.clientId === client._id
                          ).length;
                          return (
                            <tr
                              key={client._id}
                              className="border-t border-slate-100"
                            >
                              <td className="p-4 font-black text-slate-900">
                                {client.companyName || client.name}
                              </td>
                              <td className="p-4">{client.name}</td>
                              <td className="p-4 text-blue-700 font-semibold">
                                {client.email}
                              </td>
                              <td className="p-4 font-bold">{truckCount}</td>
                              <td className="p-4 font-bold">{orderCount}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* ADMIN MECÁNICOS Y ROLES */}
              {effectiveTab === "adminMechanics" && isAdmin && (
                <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
                  <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                      <h3 className="font-black text-lg">
                        Equipo Técnico, Credenciales y Asignación de Roles
                      </h3>
                      <p className="text-xs text-slate-500">
                        Crea usuarios con contraseña directa, precarga el equipo o
                        asigna el rol de Administrador, Mecánico, Cliente o Público.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={async () => {
                          await seedTeam();
                          setAdminStatusMsg(
                            "Perfiles base cargados: Rolando L, Daham Blom, Marvin y Jorjand."
                          );
                        }}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow transition"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Crear equipo base
                      </button>

                      <button
                        onClick={async () => {
                          const res = await seedClients();
                          setAdminStatusMsg(res);
                        }}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow transition"
                      >
                        <Users className="w-4 h-4" />
                        Precargar 7 flotas
                      </button>
                    </div>
                  </div>

                  {adminStatusMsg && (
                    <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-4 py-3 text-xs font-bold">
                      {adminStatusMsg}
                    </div>
                  )}

                  <form
                    onSubmit={handleCreateCredentialAccess}
                    className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3"
                  >
                    <p className="text-xs font-black uppercase tracking-wider text-slate-700">
                      Crear acceso con Usuario y Contraseña
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        required
                        value={credName}
                        onChange={(e) => setCredName(e.target.value)}
                        placeholder="Nombre o Compañía (Ej. NORTH WEST)"
                        className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                      />
                      <input
                        required
                        value={credUsername}
                        onChange={(e) => setCredUsername(e.target.value)}
                        placeholder="Usuario (Ej. northwest o jorjandlugo)"
                        className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                      />
                      <input
                        required
                        type="password"
                        value={credPassword}
                        onChange={(e) => setCredPassword(e.target.value)}
                        placeholder="Contraseña inicial"
                        className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                      />
                      <input
                        type="email"
                        value={credEmail}
                        onChange={(e) => setCredEmail(e.target.value)}
                        placeholder="Correo (opcional)"
                        className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                      />
                      <input
                        value={credCompany}
                        onChange={(e) => setCredCompany(e.target.value)}
                        placeholder="Compañía (opcional)"
                        className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                      />
                      <div className="flex gap-2">
                        <select
                          value={credRole}
                          onChange={(e) =>
                            setCredRole(
                              e.target.value as
                                | "admin"
                                | "mechanic"
                                | "client"
                                | "retail_client"
                            )
                          }
                          className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs font-bold"
                        >
                          <option value="mechanic">Mecánico</option>
                          <option value="client">Cliente</option>
                          <option value="retail_client">Público</option>
                          <option value="admin">Administrador</option>
                        </select>
                        <button
                          type="submit"
                          disabled={creatingCredential}
                          className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                        >
                          {creatingCredential ? "Creando..." : "+ Crear Acceso"}
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                        <tr>
                          <th className="p-4">Usuario</th>
                          <th className="p-4">Correo / Usuario</th>
                          <th className="p-4">Compañía</th>
                          <th className="p-4">Rol Actual</th>
                          <th className="p-4">Asignar Rol</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.allUsers.map((u) => (
                          <tr
                            key={u._id}
                            className="border-t border-slate-100"
                          >
                            <td className="p-4 font-bold">{u.name}</td>
                            <td className="p-4 text-slate-600">{u.email}</td>
                            <td className="p-4 text-slate-700">
                              {u.companyName || "—"}
                            </td>
                            <td className="p-4">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                  u.role === "admin"
                                    ? "bg-purple-100 text-purple-700"
                                    : u.role === "mechanic" ||
                                      u.role === "mobile_mechanic"
                                    ? "bg-blue-100 text-blue-700"
                                    : u.role === "retail_client"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {u.role === "admin"
                                  ? "Administrador"
                                  : u.role === "mechanic" ||
                                    u.role === "mobile_mechanic"
                                  ? "Mecánico"
                                  : u.role === "retail_client"
                                  ? "Público"
                                  : "Cliente"}
                              </span>
                            </td>
                            <td className="p-4">
                              <select
                                value={u.role}
                                onChange={async (e) => {
                                  const nextRole = e.target.value as
                                    | "admin"
                                    | "mechanic"
                                    | "client"
                                    | "retail_client";
                                  await updateUserRole({
                                    userId: u._id,
                                    role: nextRole,
                                    companyName:
                                      nextRole === "client" ||
                                      nextRole === "retail_client"
                                        ? u.companyName || u.name
                                        : "Purple Mechanics LLC",
                                  });
                                  setAdminStatusMsg(
                                    `Rol de ${u.name} actualizado a ${
                                      nextRole === "retail_client"
                                        ? "PÚBLICO"
                                        : nextRole.toUpperCase()
                                    }.`
                                  );
                                }}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                              >
                                <option value="admin">Administrador</option>
                                <option value="mechanic">Mecánico</option>
                                <option value="client">Cliente</option>
                                <option value="retail_client">Público</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* ADMIN FACTURACIÓN Y REPORTES */}
              {effectiveTab === "adminReports" && isAdmin && (
                <section className="space-y-6 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white rounded-2xl p-5 border border-slate-200">
                      <p className="text-xs text-slate-500 font-bold">
                        Pendiente por Cobrar
                      </p>
                      <p className="text-3xl font-black text-amber-600 mt-1">
                        {money(
                          data.invoices
                            .filter((i) => i.status === "Pendiente de Cobro")
                            .reduce((sum, i) => sum + i.totalAmount, 0)
                        )}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-slate-200">
                      <p className="text-xs text-slate-500 font-bold">
                        Total Facturas Cobradas
                      </p>
                      <p className="text-3xl font-black text-emerald-600 mt-1">
                        {money(
                          data.invoices
                            .filter((i) => i.status === "Pagada")
                            .reduce((sum, i) => sum + i.totalAmount, 0)
                        )}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-slate-200">
                      <p className="text-xs text-slate-500 font-bold">
                        Órdenes sin Facturar
                      </p>
                      <p className="text-3xl font-black text-blue-600 mt-1">
                        {data.workOrders.filter((o) => !o.invoicedId).length}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <div>
                      <h3 className="font-black text-lg">
                        Generar Factura por Compañía
                      </h3>
                      <p className="text-xs text-slate-500">
                        Agrupa todas las órdenes pendientes de facturar de una
                        compañía cliente en una sola factura lista para cobrar.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <select
                        value={invoiceClientId}
                        onChange={(e) => setInvoiceClientId(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold"
                      >
                        <option value="">Seleccionar compañía cliente...</option>
                        {data.clients.map((c) => {
                          const unbilledCount = data.workOrders.filter(
                            (o) => o.clientId === c._id && !o.invoicedId
                          ).length;
                          return (
                            <option key={c._id} value={c._id}>
                              {c.companyName || c.name} ({unbilledCount} órdenes
                              sin facturar)
                            </option>
                          );
                        })}
                      </select>

                      <input
                        value={invoiceNotes}
                        onChange={(e) => setInvoiceNotes(e.target.value)}
                        placeholder="Notas de cobro / Referencia (opcional)"
                        className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                      />

                      <button
                        disabled={!invoiceClientId || creatingInvoice}
                        onClick={async () => {
                          if (!invoiceClientId) return;
                          setCreatingInvoice(true);
                          try {
                            await createCompanyInvoice({
                              clientId: invoiceClientId as Id<"users">,
                              notes: invoiceNotes,
                            });
                            setInvoiceClientId("");
                            setInvoiceNotes("");
                            alert("Factura generada y guardada para cobro.");
                          } catch (err) {
                            alert(
                              err instanceof Error
                                ? err.message
                                : "Error al generar factura."
                            );
                          } finally {
                            setCreatingInvoice(false);
                          }
                        }}
                        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl px-5 py-3 text-sm font-bold"
                      >
                        <Receipt className="w-4 h-4" />
                        {creatingInvoice
                          ? "Generando..."
                          : "Generar y Guardar Factura"}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {data.invoices.map((inv) => (
                      <div
                        key={inv._id}
                        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
                      >
                        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-100 pb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-lg text-blue-700">
                                {inv.invoiceNumber}
                              </span>
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-bold ${
                                  inv.status === "Pagada"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {inv.status}
                              </span>
                            </div>
                            <p className="font-bold text-slate-900 mt-1">
                              Compañía: {inv.companyName} · Fecha:{" "}
                              {inv.createdAt}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-xs text-slate-500">
                                Total a Cobrar
                              </p>
                              <p className="text-2xl font-black text-slate-900">
                                {money(inv.totalAmount)}
                              </p>
                            </div>

                            <button
                              onClick={() => window.print()}
                              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                              title="Imprimir / Guardar PDF"
                            >
                              <Printer className="w-5 h-5" />
                            </button>

                            {inv.status === "Pendiente de Cobro" && (
                              <button
                                onClick={() =>
                                  markInvoicePaid({ invoiceId: inv._id })
                                }
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold"
                              >
                                Marcar Pagada
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ADMIN CONFIGURACIÓN */}
              {effectiveTab === "adminSettings" && isAdmin && (
                <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-2xl space-y-5">
                  <div>
                    <h3 className="font-black text-lg">Configuración del Taller</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Estado de los servicios conectados y reinicio de base de
                      datos.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <button
                      disabled={resetting}
                      onClick={async () => {
                        const confirmed = window.confirm(
                          "¿Seguro que deseas eliminar TODOS los camiones, órdenes, facturas e inventario?"
                        );
                        if (!confirmed) return;
                        setResetting(true);
                        try {
                          await resetWorkshop();
                          alert("Taller limpiado. Todo está en cero.");
                        } catch (err) {
                          alert(
                            err instanceof Error
                              ? err.message
                              : "Error al limpiar el taller."
                          );
                        } finally {
                          setResetting(false);
                        }
                      }}
                      className="flex items-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white px-5 py-3 rounded-xl text-sm font-bold transition"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      {resetting
                        ? "Limpiando base de datos..."
                        : "Eliminar todo y empezar desde cero"}
                    </button>
                  </div>
                </section>
              )}

              <footer className="py-7 text-center text-xs text-slate-400">
                MechanicsSolutions · Smarter Workshop • Stronger Fleet
                <br />
                Gestión profesional de talleres y flotas.
              </footer>
            </>
          )}
        </div>
      </main>

      {/* MODAL NUEVA PIEZA INVENTARIO */}
      {showNewPart && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleAddPart}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg my-4 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-xl">
                  Agregar pieza al inventario
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Registra foto, código SKU y para qué vehículo específico
                  aplica.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPart(false)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                Foto de la pieza
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPartPhotoFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Código / SKU *
                </label>
                <input
                  required
                  value={partSku}
                  onChange={(e) => setPartSku(e.target.value)}
                  placeholder="Ej. FLT-CUM-900"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Categoría *
                </label>
                <select
                  value={partCategory}
                  onChange={(e) => setPartCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                >
                  <option value="Filtros">Filtros</option>
                  <option value="Sensores">Sensores</option>
                  <option value="Frenos">Frenos</option>
                  <option value="Motor / DPF">Motor / DPF</option>
                  <option value="Eléctrico">Eléctrico</option>
                  <option value="Suspensión">Suspensión</option>
                  <option value="Lubricantes">Lubricantes</option>
                  <option value="Otros">Otros</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                Nombre del repuesto *
              </label>
              <input
                required
                value={partName}
                onChange={(e) => setPartName(e.target.value)}
                placeholder="Ej. Sensor Presión Diferencial DPF"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                ¿Para qué vehículo en específico es? *
              </label>
              <input
                required
                value={partVehicle}
                onChange={(e) => setPartVehicle(e.target.value)}
                placeholder="Ej. Freightliner MT45 Cummins 6.7L / Ford F-59 7.3L"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
              />
            </div>

            <div
              className={`grid ${
                isAdmin ? "grid-cols-3" : "grid-cols-2"
              } gap-3`}
            >
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Cantidad *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={partStock}
                  onChange={(e) => setPartStock(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Alerta mínima
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={partMinAlert}
                  onChange={(e) => setPartMinAlert(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-xs font-bold mb-1.5">
                    Precio USD *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={partPrice}
                    onChange={(e) => setPartPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowNewPart(false)}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingPart}
                className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white py-3 text-sm font-bold"
              >
                {savingPart ? "Guardando..." : "Guardar pieza"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL NUEVA ORDEN */}
      {showNewOrder && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateOrder}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg"
          >
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-black text-xl">Nueva orden de trabajo</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Registra una nueva solicitud de servicio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewOrder(false)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-2">Vehículo</label>
                <select
                  required
                  value={selectedTruck}
                  onChange={(event) => setSelectedTruck(event.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                >
                  <option value="">Seleccionar vehículo</option>
                  {data.trucks.map((truck) => (
                    <option key={truck._id} value={truck._id}>
                      {truck.unitNumber} — {truck.makeModel}
                    </option>
                  ))}
                </select>
              </div>

              <VoiceDiagnosticInput
                label="Descripción de la falla"
                placeholder="Describe o dicta el problema del vehículo..."
                value={faultDesc}
                onChange={setFaultDesc}
                rows={4}
              />

              <div>
                <label className="block text-xs font-bold mb-2">
                  Código de falla (opcional)
                </label>
                <input
                  value={faultCode}
                  onChange={(event) => setFaultCode(event.target.value)}
                  placeholder="Ej. SPN 3251 / FMI 2"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-7">
              <button
                type="button"
                onClick={() => setShowNewOrder(false)}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creatingOrder || !faultDesc.trim()}
                className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white py-3 text-sm font-bold"
              >
                {creatingOrder ? "Guardando..." : "Crear orden"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL FICHA TÉCNICA REDISEÑADO + FOTOS TÁCTILES PARA TELÉFONO */}
      {editingOrder && editingOrder.truck && (
        <div className="fixed inset-0 z-50 bg-[#061a3b]/80 backdrop-blur-sm flex items-center justify-center p-2 md:p-5 overflow-y-auto">
          <form
            onSubmit={handleSaveTechnicalSheet}
            className="bg-[#f4f7fc] rounded-[28px] shadow-[0_30px_100px_rgba(2,12,32,.4)] w-full max-w-6xl my-3 overflow-hidden border border-white/30"
          >
            <div className="bg-gradient-to-r from-[#061a3b] via-[#0a2b5d] to-[#0866df] text-white px-6 md:px-8 py-6 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-blue-500/20 border border-blue-400/40 text-blue-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                    {editingOrder.orderCode}
                  </span>
                  <span className="text-xs text-slate-300 font-semibold">
                    Ficha Técnica de Unidad
                  </span>
                </div>
                <h3 className="text-xl md:text-2xl font-black mt-1">
                  Unidad {editingOrder.truck.unitNumber} ·{" "}
                  {techMakeModel || editingOrder.truck.makeModel}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 md:p-7 space-y-5 max-h-[78vh] overflow-y-auto">
              <div className="rounded-2xl bg-blue-50 border border-blue-100 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-black text-[#0b2854]">
                    {isInitialTechnicalSheet
                      ? "Registro inicial del vehículo"
                      : "Actualización de servicio"}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isInitialTechnicalSheet
                      ? "Completa los datos obligatorios para crear el expediente permanente de esta unidad."
                      : "Los datos del vehículo se conservan; esta reparación se agregará al historial."}
                  </p>
                </div>
                <span className="rounded-full bg-white border border-blue-200 text-blue-700 px-3 py-1 text-[11px] font-extrabold">
                  {isInitialTechnicalSheet
                    ? "FICHA INICIAL"
                    : "SERVICIO POSTERIOR"}
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="font-black text-sm uppercase tracking-wider text-slate-800">
                    1. Datos del Camión
                  </h4>
                  <span className="text-xs text-slate-400">
                    Queda guardado en el historial de la unidad
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Field
                    label="Marca y Modelo"
                    value={techMakeModel}
                    onChange={setTechMakeModel}
                    placeholder="Freightliner MT45"
                  />
                  <Field
                    label="VIN"
                    value={techVin}
                    onChange={setTechVin}
                    placeholder="4UZAARFD..."
                  />
                  <Field
                    label="Placa"
                    value={techPlate}
                    onChange={setTechPlate}
                    placeholder="IL-2793-TX"
                  />
                  <Field
                    label="Año"
                    value={techYear}
                    onChange={setTechYear}
                    placeholder="2020"
                  />
                  <Field
                    label="Motor"
                    value={techEngine}
                    onChange={setTechEngine}
                    placeholder="Cummins ISB 6.7L"
                  />
                  <Field
                    label="Millaje"
                    value={techMileage}
                    onChange={setTechMileage}
                    placeholder="148,520 mi"
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 shadow-sm space-y-4">
                <h4 className="font-black text-sm uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-3">
                  2. Diagnóstico y Reparación Realizada
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold block mb-2">
                      Mecánico
                    </label>
                    <select
                      value={techMechanic}
                      onChange={(e) => setTechMechanic(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold"
                    >
                      <option value="Marvin">Marvin</option>
                      <option value="Jorjand">Jorjand</option>
                      <option value="Rolando L">Rolando L</option>
                      <option value="Daham Blom">Daham Blom</option>
                    </select>
                  </div>

                  <Field
                    label="Código de falla"
                    value={techFaultCode}
                    onChange={setTechFaultCode}
                    placeholder="Ej. P0401 / SPN 3251"
                  />

                  <div>
                    <label className="text-xs font-bold block mb-2">
                      Estado de la orden
                    </label>
                    <select
                      value={techStatus}
                      onChange={(event) =>
                        setTechStatus(event.target.value as StatusType)
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-semibold"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <VoiceDiagnosticInput
                  label="Reparación realizada y causa raíz"
                  value={techRootCause}
                  onChange={setTechRootCause}
                  rows={3}
                />

                <VoiceDiagnosticInput
                  label="Piezas nuevas colocadas y recomendaciones"
                  value={techParts}
                  onChange={setTechParts}
                  rows={3}
                />

                <div
                  className={`grid grid-cols-1 ${
                    isAdmin ? "sm:grid-cols-2" : ""
                  } gap-3`}
                >
                  <Field
                    label="Síntomas reportados"
                    value={techSymptoms}
                    onChange={setTechSymptoms}
                  />
                  {isAdmin && (
                    <Field
                      label="Costo total en USD (Solo Admin)"
                      value={techCost}
                      onChange={setTechCost}
                      type="number"
                    />
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 shadow-sm space-y-4">
                <h4 className="font-black text-sm uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-3">
                  3. Evidencia Fotográfica (Camión · Pieza Vieja · Pieza Nueva)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Camión */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-black text-slate-900">
                        1. Foto del Camión
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {truckPhotoFile
                          ? truckPhotoFile.name
                          : "Foto de la unidad"}
                      </p>
                    </div>

                    {truckPhotoPreview && (
                      <img
                        src={truckPhotoPreview}
                        alt="Camión"
                        className="w-full h-28 object-cover rounded-xl border border-slate-200"
                      />
                    )}

                    <input
                      ref={truckFileInputRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setTruckPhotoFile(file);
                        if (file)
                          setTruckPhotoPreview(URL.createObjectURL(file));
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => truckFileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 px-3 text-xs font-bold"
                    >
                      <Camera className="w-4 h-4" />
                      {truckPhotoFile
                        ? "Cambiar foto camión"
                        : "Subir foto camión"}
                    </button>
                  </div>

                  {/* Pieza Vieja */}
                  <div className="rounded-2xl border border-red-200 bg-red-50/40 p-3 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-black text-red-700">
                        2. Pieza Dañada (Vieja)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {damagedPartFile
                          ? damagedPartFile.name
                          : "Pieza retirada"}
                      </p>
                    </div>

                    {damagedPartPreview && (
                      <img
                        src={damagedPartPreview}
                        alt="Pieza vieja"
                        className="w-full h-28 object-cover rounded-xl border border-red-200"
                      />
                    )}

                    <input
                      ref={damagedPartFileInputRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setDamagedPartFile(file);
                        if (file)
                          setDamagedPartPreview(URL.createObjectURL(file));
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => damagedPartFileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl py-2.5 px-3 text-xs font-bold"
                    >
                      <Camera className="w-4 h-4" />
                      {damagedPartFile
                        ? "Cambiar pieza vieja"
                        : "Subir pieza vieja"}
                    </button>
                  </div>

                  {/* Pieza Nueva Colocada */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-black text-emerald-700">
                        3. Pieza Nueva (Colocada)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {newPartFile ? newPartFile.name : "Repuesto instalado"}
                      </p>
                    </div>

                    {newPartPreview && (
                      <img
                        src={newPartPreview}
                        alt="Pieza nueva"
                        className="w-full h-28 object-cover rounded-xl border border-emerald-200"
                      />
                    )}

                    <input
                      ref={newPartFileInputRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setNewPartFile(file);
                        if (file) setNewPartPreview(URL.createObjectURL(file));
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => newPartFileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-2.5 px-3 text-xs font-bold"
                    >
                      <Camera className="w-4 h-4" />
                      {newPartFile
                        ? "Cambiar pieza nueva"
                        : "Subir pieza nueva"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border-t border-slate-200 px-5 md:px-7 py-4 flex gap-3 sticky bottom-0">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingTech}
                className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:bg-slate-300 text-white py-3.5 text-sm font-extrabold shadow-lg shadow-blue-200 transition"
              >
                {savingTech ? "Guardando..." : "Guardar Ficha Técnica"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="text-xs font-bold block mb-2">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
      />
    </div>
  );
}
