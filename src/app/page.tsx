"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Show,
  SignInButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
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
  | "adminClients"
  | "adminMechanics"
  | "adminReports"
  | "adminSettings";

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

export default function MechanicsSolutionsPage() {
  return (
    <>
      <Show when="signed-out">
        <div className="min-h-screen bg-[#061a3b] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
            <img
              src="/images/logo.png"
              alt="MechanicsSolutions Logo"
              className="w-64 h-auto mx-auto mb-5 object-contain"
            />
            <p className="text-sm text-slate-500 mb-6">
              Inicia sesión con tu usuario y contraseña para acceder a tu panel.
            </p>
            <SignInButton mode="modal">
              <button className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3.5 font-bold text-sm shadow-lg transition">
                <LogIn className="w-4 h-4" />
                Iniciar sesión
              </button>
            </SignInButton>
          </div>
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
  const addInventoryPart = useMutation(api.shop.addInventoryPart);
  const updateInventoryPart = useMutation(api.shop.updateInventoryPart);
  const consumePart = useMutation(api.shop.consumePart);
  const generateUploadUrl = useMutation(api.shop.generateUploadUrl);
  const saveTechnicalSheet = useMutation(api.shop.saveTechnicalSheet);
  const convertRequest = useMutation(api.shop.convertRequestToOrder);
  const updateUserRole = useMutation(api.shop.updateUserRole);
  const createCompanyInvoice = useMutation(api.shop.createCompanyInvoice);
  const markInvoicePaid = useMutation(api.shop.markInvoicePaid);

  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [showNewOrder, setShowNewOrder] = useState(false);
  const [selectedTruck, setSelectedTruck] = useState("");
  const [faultDesc, setFaultDesc] = useState("");
  const [faultCode, setFaultCode] = useState("");
  const [creatingOrder, setCreatingOrder] = useState(false);

  // Formulario directo del cliente
  const [clientTruckNum, setClientTruckNum] = useState("");
  const [clientTruckLoc, setClientTruckLoc] = useState("");
  const [clientFaultDesc, setClientFaultDesc] = useState("");
  const [sendingClientReq, setSendingClientReq] = useState(false);

  // Crear cliente o miembro de equipo en Convex
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberCompany, setNewMemberCompany] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<
    "admin" | "mechanic" | "client"
  >("mechanic");

  // Crear acceso completo con Usuario + Contraseña + Rol vía /api/admin/create-user
  const [credName, setCredName] = useState("");
  const [credUsername, setCredUsername] = useState("");
  const [credPassword, setCredPassword] = useState("");
  const [credEmail, setCredEmail] = useState("");
  const [credCompany, setCredCompany] = useState("");
  const [credRole, setCredRole] = useState<"admin" | "mechanic" | "client">(
    "mechanic"
  );
  const [creatingCredential, setCreatingCredential] = useState(false);
  const [adminStatusMsg, setAdminStatusMsg] = useState<string | null>(null);

  // Facturación
  const [invoiceClientId, setInvoiceClientId] = useState("");
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [creatingInvoice, setCreatingInvoice] = useState(false);

  // Nueva pieza inventario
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

  // Modal Ficha Técnica + Fotos Antes/Después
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
  const [techStatus, setTechStatus] =
    useState<StatusType>("En Diagnóstico");

  const [truckPhotoFile, setTruckPhotoFile] = useState<File | null>(null);
  const [damagedPartFile, setDamagedPartFile] = useState<File | null>(null);
  const [newPartFile, setNewPartFile] = useState<File | null>(null);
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
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: credName,
          username: credUsername,
          password: credPassword,
          email: credEmail,
          role: credRole,
          companyName: credCompany,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "No se pudo crear el acceso.");
      }
      setAdminStatusMsg(
        `Acceso creado: usuario @${result.username} con rol ${String(
          result.role
        ).toUpperCase()}.`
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
    setTechMakeModel(order.truck?.makeModel || "");
    setTechVin(order.truck?.vin || "");
    setTechPlate(order.truck?.plate || "");
    setTechYear(order.truck?.year || "");
    setTechEngine(order.truck?.engine || "");
    setTechMileage(order.truck?.mileage || "");
    setTechMechanic(
      order.technicalReport?.mechanicName ||
        order.mechanics[0]?.name ||
        "Marvin"
    );
    setTechFaultCode(order.faultCode || "");
    setTechSymptoms(order.technicalReport?.symptoms || order.faultDescription);
    setTechRootCause(order.technicalReport?.rootCause || "");
    setTechParts(order.technicalReport?.recommendedParts || "");
    setTechScannerNotes(order.technicalReport?.scannerNotes || "");
    setTechCost(String(order.totalCost));
    setTechStatus(order.status as StatusType);
    setTruckPhotoFile(null);
    setDamagedPartFile(null);
    setNewPartFile(null);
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
        unitPrice: Number(partPrice) || 0,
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
        totalCost: Number(techCost) || 0,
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
          clientFaultDesc.trim() || "Revisión / Diagnóstico solicitado",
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

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const term = search.toLowerCase();
    return data.workOrders.filter((order) => {
      return (
        order.orderCode.toLowerCase().includes(term) ||
        order.truck?.unitNumber.toLowerCase().includes(term) ||
        order.truck?.makeModel.toLowerCase().includes(term) ||
        order.faultDescription.toLowerCase().includes(term) ||
        order.client?.name.toLowerCase().includes(term)
      );
    });
  }, [data, search]);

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

  const isClient = data.currentUser.role === "client";
  const isAdmin = data.currentUser.role === "admin";
  const effectiveTab: TabType = isClient ? "clientPortal" : activeTab;

  const activeOrders = data.workOrders.filter(
    (order) => order.status !== "Listo"
  );
  const completedOrders = data.workOrders.filter(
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
    return styles[status] || "bg-slate-100 text-slate-600";
  };

  const navItems = isClient
    ? [
        {
          id: "clientPortal" as const,
          label: "Mi Panel de Flota",
          icon: UserCheck,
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

  const pageTitles: Record<TabType, string> = {
    dashboard: "Panel principal",
    orders: "Órdenes de trabajo",
    bays: "Bahías y patio",
    inventory: "Inventario de repuestos",
    clientPortal: isClient
      ? `Bienvenido, ${data.currentUser.companyName || data.currentUser.name}`
      : "Portal del cliente",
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
            Menú principal
          </p>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = effectiveTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </button>
            );
          })}

          {!isClient && (
            <div className="pt-5 mt-5 border-t border-white/10 space-y-1">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-3 mb-2">
                Administración
              </p>

              <button
                onClick={() => {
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
                Facturación / Reportes
              </button>

              <button
                onClick={() => {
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

            {!isClient && (
              <div className="relative hidden sm:block">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar información..."
                  className="w-64 md:w-[390px] bg-slate-100 border border-slate-100 rounded-full pl-12 pr-5 py-3 text-sm text-slate-800"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            {!isClient && (
              <button
                onClick={() => setActiveTab("clientPortal")}
                className="relative p-2 text-slate-600"
                title="Alertas y solicitudes"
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
                  {data.currentUser.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isClient
                    ? data.currentUser.companyName || "Cliente"
                    : isAdmin
                    ? "Administrador"
                    : "Mecánico"}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 md:p-7 max-w-[1800px] mx-auto">
          {/* PAGE TITLE */}
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">
                MechanicsSolutions / Workshop
              </p>
              <h2 className="text-2xl font-black text-slate-900 mt-1">
                {pageTitles[effectiveTab]}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Información sincronizada con tu taller.
              </p>
            </div>

            {!isClient && (
              <button
                onClick={() => setShowNewOrder(true)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-3 text-sm font-bold shadow-lg shadow-blue-200 transition"
              >
                <Plus className="w-4 h-4" />
                Nueva Orden
              </button>
            )}
          </div>

          {/* DASHBOARD */}
          {effectiveTab === "dashboard" && (
            <div className="space-y-6 animate-fade-in">
              {/* HERO BANNER */}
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

              {/* STATISTICS */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    title: "Órdenes de trabajo",
                    value: data.workOrders.length,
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

              {/* ORDERS + ACTIVITY */}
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
                        {data.workOrders.slice(0, 6).map((order) => (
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

                        {data.workOrders.length === 0 && (
                          <tr>
                            <td
                              colSpan={4}
                              className="text-center p-8 text-slate-400"
                            >
                              No hay órdenes registradas.
                            </td>
                          </tr>
                        )}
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
                          Órdenes completadas
                        </span>
                        <span className="font-black text-emerald-600">
                          {data.workOrders.length
                            ? Math.round(
                                (completedOrders.length /
                                  data.workOrders.length) *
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
                              data.workOrders.length
                                ? (completedOrders.length /
                                    data.workOrders.length) *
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

              {/* QUICK ACCESS */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="font-black text-lg mb-4 flex items-center gap-2">
                    <ZapIcon />
                    Accesos rápidos
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setShowNewOrder(true)}
                      className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white p-4 flex flex-col items-center gap-2 font-bold text-sm"
                    >
                      <Wrench className="w-7 h-7" />
                      Nueva Orden
                    </button>

                    <button
                      onClick={() => setActiveTab("bays")}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white p-4 flex flex-col items-center gap-2 font-bold text-sm"
                    >
                      <Truck className="w-7 h-7" />
                      Vehículos
                    </button>

                    <button
                      onClick={() => setActiveTab("orders")}
                      className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white p-4 flex flex-col items-center gap-2 font-bold text-sm"
                    >
                      <ClipboardList className="w-7 h-7" />
                      Diagnósticos
                    </button>

                    <button
                      onClick={() => setActiveTab("adminReports")}
                      className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white p-4 flex flex-col items-center gap-2 font-bold text-sm"
                    >
                      <Receipt className="w-7 h-7" />
                      Facturación
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="font-black text-lg mb-4">
                    Resumen de órdenes
                  </h3>

                  <div className="space-y-4">
                    {STATUSES.map((status) => {
                      const count = data.workOrders.filter(
                        (order) => order.status === status
                      ).length;

                      return (
                        <div key={status}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-slate-600 font-medium">
                              {status}
                            </span>
                            <span className="font-black">{count}</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{
                                width: `${
                                  data.workOrders.length
                                    ? (count / data.workOrders.length) * 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="font-black text-lg mb-4">Inventario</h3>

                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <Package className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-black">
                        {data.inventory.length}
                      </p>
                      <p className="text-xs text-slate-500">
                        Tipos de repuestos
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    <span className="text-slate-600">
                      {lowStock.length} productos necesitan reposición.
                    </span>
                  </div>

                  <button
                    onClick={() => setActiveTab("inventory")}
                    className="mt-5 w-full bg-slate-100 hover:bg-slate-200 rounded-xl py-3 text-sm font-bold text-blue-700"
                  >
                    Administrar inventario
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* ORDERS */}
          {effectiveTab === "orders" && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
              <div className="p-5 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h3 className="font-black text-lg">Registro de órdenes</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {filteredOrders.length} resultados · Haz clic en
                    &ldquo;Ficha&rdquo; para subir foto del camión, pieza dañada
                    y pieza nueva.
                  </p>
                </div>

                <button
                  onClick={() => setShowNewOrder(true)}
                  className="bg-blue-600 text-white rounded-xl px-4 py-2.5 text-sm font-bold flex gap-2 items-center"
                >
                  <Plus className="w-4 h-4" />
                  Crear orden
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase">
                    <tr>
                      <th className="p-4">Código</th>
                      <th className="p-4">Vehículo</th>
                      <th className="p-4">Cliente</th>
                      <th className="p-4">Mecánico</th>
                      <th className="p-4">Descripción</th>
                      <th className="p-4">Estado</th>
                      <th className="p-4">Costo</th>
                      <th className="p-4">Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredOrders.map((order) => (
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
                          <select
                            value={order.mechanics[0]?._id || ""}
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
                        </td>

                        <td className="p-4 max-w-[220px]">
                          <p className="truncate">{order.faultDescription}</p>
                          {order.faultCode && (
                            <p className="text-xs text-amber-600">
                              {order.faultCode}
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

                        <td className="p-4 font-bold">
                          {money(order.totalCost)}
                        </td>

                        <td className="p-4">
                          <button
                            disabled={!order.truck}
                            onClick={() => openTechModal(order)}
                            className="bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-40"
                          >
                            <FileText className="w-3.5 h-3.5 inline mr-1" />
                            Ficha y Fotos
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredOrders.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="p-10 text-center text-slate-400"
                        >
                          No se encontraron órdenes.
                        </td>
                      </tr>
                    )}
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
                                      handleQuickTruckPhoto(truck._id, file);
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

                        {trucks.length === 0 && (
                          <div className="text-center text-slate-400 text-xs py-10">
                            Espacio disponible
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-black text-lg mb-4">Todas las unidades</h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs">
                      <tr>
                        <th className="p-3">Foto</th>
                        <th className="p-3">Unidad</th>
                        <th className="p-3">Vehículo</th>
                        <th className="p-3">VIN</th>
                        <th className="p-3">Placa</th>
                        <th className="p-3">Ubicación</th>
                        <th className="p-3">Actualizar Foto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.trucks.map((truck) => (
                        <tr
                          key={truck._id}
                          className="border-t border-slate-100"
                        >
                          <td className="p-3">
                            <img
                              src={getTruckImage(truck)}
                              alt={truck.makeModel}
                              className="w-14 h-10 object-cover rounded-lg border border-slate-200"
                            />
                          </td>
                          <td className="p-3 font-bold">{truck.unitNumber}</td>
                          <td className="p-3">{truck.makeModel}</td>
                          <td className="p-3 font-mono text-xs">{truck.vin}</td>
                          <td className="p-3">{truck.plate}</td>
                          <td className="p-3">{truck.location}</td>
                          <td className="p-3">
                            <label className="cursor-pointer inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold">
                              <Camera className="w-3.5 h-3.5" />
                              {uploadingTruckId === truck._id
                                ? "Subiendo..."
                                : "Subir foto"}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingTruckId === truck._id}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleQuickTruckPhoto(truck._id, file);
                                  }
                                }}
                              />
                            </label>
                          </td>
                        </tr>
                      ))}
                      {data.trucks.length === 0 && (
                        <tr>
                          <td
                            colSpan={7}
                            className="p-8 text-center text-slate-400"
                          >
                            No hay unidades registradas todavía.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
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
                        <th className="p-4">Precio</th>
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
                              <label
                                title="Clic para subir o cambiar foto de la pieza"
                                className="cursor-pointer w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center hover:opacity-80 transition"
                              >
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
                            <td className="p-4 font-bold">{part.partName}</td>
                            <td className="p-4">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold">
                                {part.compatibleVehicle || "Universal / Varios"}
                              </span>
                            </td>
                            <td className="p-4 text-slate-500">
                              {part.category}
                            </td>
                            <td className="p-4 font-black">{part.stockQty}</td>
                            <td className="p-4 font-bold">
                              {money(part.unitPrice)}
                            </td>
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
                      {data.inventory.length === 0 && (
                        <tr>
                          <td
                            colSpan={8}
                            className="p-8 text-center text-slate-400"
                          >
                            No hay repuestos en inventario. Haz clic en
                            &ldquo;+ Agregar pieza&rdquo;.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-black text-lg mb-4">
                  Registrar repuesto utilizado
                </h3>

                <p className="text-xs text-slate-500 mb-4">
                  Selecciona una orden y utiliza el botón de cada repuesto para
                  descontarlo del inventario.
                </p>

                <select
                  value={consumeOrderId}
                  onChange={(event) => setConsumeOrderId(event.target.value)}
                  className="w-full md:max-w-md bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm mb-4"
                >
                  <option value="">Seleccionar orden de trabajo</option>
                  {data.workOrders
                    .filter((order) => order.status !== "Listo")
                    .map((order) => (
                      <option key={order._id} value={order._id}>
                        {order.orderCode} — {order.truck?.unitNumber}
                      </option>
                    ))}
                </select>

                <div className="flex gap-3 items-center mb-5">
                  <label className="text-xs font-bold text-slate-600">
                    Cantidad:
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={consumeQuantity}
                    onChange={(event) => setConsumeQuantity(event.target.value)}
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
                          <p className="font-bold text-sm">{part.partName}</p>
                          <p className="text-xs text-slate-500">
                            {part.compatibleVehicle
                              ? `${part.compatibleVehicle} · `
                              : ""}
                            Stock: {part.stockQty} · {money(part.unitPrice)}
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

          {/* CLIENT PORTAL (Y PANEL EXCLUSIVO DEL CLIENTE) */}
          {effectiveTab === "clientPortal" && (
            <section className="space-y-6 animate-fade-in">
              {/* FORMULARIO DIRECTO PARA QUE EL CLIENTE AÑADA CAMIÓN Y LUGAR */}
              {isClient && (
                <div className="bg-white rounded-2xl border-2 border-blue-200 p-6 shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                      <Truck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-black text-lg text-slate-900">
                        Reportar Camión para Servicio
                      </h3>
                      <p className="text-xs text-slate-500">
                        Ingresa el número de unidad y dónde se encuentra para
                        asignarte un mecánico.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleClientRequestSubmit}
                    className="grid grid-cols-1 md:grid-cols-3 gap-4"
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

                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-slate-700">
                        Falla o Servicio (Opcional)
                      </label>
                      <input
                        value={clientFaultDesc}
                        onChange={(e) => setClientFaultDesc(e.target.value)}
                        placeholder="Ej. Check Engine / Frenos / PM"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                      />
                    </div>

                    <div className="md:col-span-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={sendingClientReq}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-6 py-3 rounded-xl text-sm font-bold shadow transition"
                      >
                        <Send className="w-4 h-4" />
                        {sendingClientReq
                          ? "Enviando al taller..."
                          : "Enviar Camión al Taller"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {!isClient && (
                <div className="rounded-2xl bg-gradient-to-r from-[#061a3b] to-blue-700 p-7 text-white">
                  <UserCheck className="w-10 h-10 text-blue-300 mb-4" />
                  <h3 className="text-2xl font-black">Portal de clientes</h3>
                  <p className="text-blue-100 text-sm mt-2 max-w-xl">
                    Recibe las unidades reportadas por tus clientes, asígnales un
                    mecánico y publica sus fichas técnicas con fotos antes y
                    después.
                  </p>
                </div>
              )}

              {/* Solicitudes enviadas por los clientes */}
              {(isClient
                ? data.serviceRequests.filter(
                    (r) => r.clientId === data.currentUser?._id
                  )
                : data.serviceRequests
              ).length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h4 className="font-black text-base mb-3">
                    {isClient
                      ? "Mis camiones enviados al taller"
                      : "Unidades reportadas por clientes (Pendientes de asignar)"}
                  </h4>
                  <div className="space-y-3">
                    {(isClient
                      ? data.serviceRequests.filter(
                          (r) => r.clientId === data.currentUser?._id
                        )
                      : data.serviceRequests
                    ).map((req) => (
                      <div
                        key={req._id}
                        className="border border-slate-100 rounded-xl p-4 flex flex-wrap justify-between items-center gap-3"
                      >
                        <div>
                          <p className="font-black text-blue-700 text-sm">
                            {req.requestCode} · Camión {req.truckNumber}
                            {!isClient && req.client
                              ? ` (${
                                  req.client.companyName || req.client.name
                                })`
                              : ""}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            <strong>Lugar:</strong> {req.location} ·{" "}
                            <strong>Detalle:</strong> {req.faultDescription}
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

                          {!isClient && req.status === "Solicitud Nueva" && (
                            <>
                              <select
                                value={selectedMechForReq[req._id] || ""}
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
                                    assignedMechanicId: selectedMechForReq[
                                      req._id
                                    ]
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
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Órdenes y Fichas Técnicas con Fotos Antes/Después */}
              {(isClient
                ? data.clients.filter((c) => c._id === data.currentUser?._id)
                : data.clients
              ).map((client) => {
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
                        <p className="text-xs text-slate-500">{client.email}</p>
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
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadge(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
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
                              <p className="text-xs text-slate-500">
                                {order.truck?.year
                                  ? `Año ${order.truck.year} · `
                                  : ""}
                                {order.truck?.engine || ""}{" "}
                                {order.truck?.mileage
                                  ? `· ${order.truck.mileage}`
                                  : ""}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {order.faultDescription}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-4 text-xs pt-1">
                            <span className="font-black text-slate-900">
                              Total servicio: {money(order.totalCost)}
                            </span>
                            {order.technicalReport?.mechanicName && (
                              <span className="text-blue-700 font-bold">
                                Mecánico: {order.technicalReport.mechanicName}
                              </span>
                            )}
                          </div>

                          {order.technicalReport?.publishedToClient && (
                            <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-4 text-xs text-slate-800 space-y-3">
                              <div>
                                <p className="font-bold text-blue-900 mb-1">
                                  Diagnóstico del mecánico (
                                  {order.technicalReport.mechanicName}):
                                </p>
                                <p>{order.technicalReport.rootCause}</p>
                              </div>

                              {order.technicalReport.recommendedParts && (
                                <p>
                                  <strong>Piezas colocadas / trabajo:</strong>{" "}
                                  {order.technicalReport.recommendedParts}
                                </p>
                              )}

                              {(order.damagedPartUrl ||
                                order.newPartUrl ||
                                order.evidencePhotoUrl) && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                  {order.damagedPartUrl && (
                                    <div className="bg-white p-2 rounded-lg border border-red-200">
                                      <p className="text-[11px] font-bold text-red-600 mb-1">
                                        Pieza dañada (Antes)
                                      </p>
                                      <img
                                        src={order.damagedPartUrl}
                                        alt="Pieza dañada"
                                        className="w-full h-44 object-cover rounded"
                                      />
                                    </div>
                                  )}

                                  {order.newPartUrl && (
                                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                                      <p className="text-[11px] font-bold text-emerald-600 mb-1">
                                        Pieza nueva colocada (Después)
                                      </p>
                                      <img
                                        src={order.newPartUrl}
                                        alt="Pieza nueva colocada"
                                        className="w-full h-44 object-cover rounded"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}

                      {clientOrders.length === 0 && (
                        <p className="text-sm text-slate-400">
                          Aún no hay órdenes de trabajo en curso para esta
                          cuenta.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Facturas de este cliente */}
              {isClient &&
                data.invoices.filter(
                  (inv) => inv.clientId === data.currentUser?._id
                ).length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <h4 className="font-black text-base">Mis Facturas</h4>
                    {data.invoices
                      .filter((inv) => inv.clientId === data.currentUser?._id)
                      .map((inv) => (
                        <div
                          key={inv._id}
                          className="border border-slate-200 rounded-xl p-4 flex flex-wrap justify-between items-center gap-3"
                        >
                          <div>
                            <p className="font-black text-blue-700">
                              {inv.invoiceNumber} · {inv.createdAt}
                            </p>
                            <p className="text-xs text-slate-500">
                              {inv.itemsSummary.length} unidades incluidas
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-black text-base">
                              {money(inv.totalAmount)}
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
                        </div>
                      ))}
                  </div>
                )}
            </section>
          )}

          {/* ADMIN: CLIENTES (CREAR ACCESOS DE COMPAÑÍAS CLIENTES) */}
          {effectiveTab === "adminClients" && !isClient && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h3 className="font-black text-lg">
                    Compañías Clientes y Accesos al Portal
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Registra las 7 compañías contratistas de una vez o da de alta
                    clientes individuales con su usuario y contraseña desde la
                    pestaña de Mecánicos y Roles.
                  </p>
                </div>

                {isAdmin && (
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
                )}
              </div>

              {isAdmin && (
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
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="Correo de acceso (Usuario)"
                    className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2.5 text-xs font-bold"
                  >
                    + Registrar Cliente
                  </button>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="p-4">Compañía</th>
                      <th className="p-4">Contacto</th>
                      <th className="p-4">Correo (Usuario)</th>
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
                    {data.clients.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="p-8 text-center text-slate-400"
                        >
                          No hay compañías clientes registradas todavía.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ADMIN: MECÁNICOS, CREACIÓN CON USUARIO + CONTRASEÑA Y ASIGNACIÓN DE ROLES */}
          {effectiveTab === "adminMechanics" && !isClient && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h3 className="font-black text-lg">
                    Equipo Técnico, Credenciales y Asignación de Roles
                  </h3>
                  <p className="text-xs text-slate-500">
                    Crea usuarios con contraseña directa, precarga el equipo o
                    asigna el rol de Administrador, Mecánico o Cliente.
                  </p>
                </div>

                {isAdmin && (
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
                )}
              </div>

              {adminStatusMsg && (
                <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-4 py-3 text-xs font-bold">
                  {adminStatusMsg}
                </div>
              )}

              {/* Crear usuario real con Usuario + Contraseña + Rol */}
              {isAdmin && (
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
                      placeholder="Nombre o Compañía (Ej. North West)"
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs"
                    />
                    <input
                      required
                      value={credUsername}
                      onChange={(e) => setCredUsername(e.target.value)}
                      placeholder="Usuario (Ej. northwest o jorjand)"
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
                            e.target.value as "admin" | "mechanic" | "client"
                          )
                        }
                        className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs font-bold"
                      >
                        <option value="mechanic">Mecánico</option>
                        <option value="client">Cliente</option>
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
              )}

              {/* Registrar perfil rápido en Convex */}
              {isAdmin && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
                    await createTeamMember({
                      name: newMemberName,
                      email: newMemberEmail,
                      role: newMemberRole,
                    });
                    setNewMemberName("");
                    setNewMemberEmail("");
                    setNewMemberRole("mechanic");
                    setAdminStatusMsg("Perfil agregado en el taller.");
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200"
                >
                  <input
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Nombre completo"
                    className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="email"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="Correo electrónico"
                    className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                  <select
                    value={newMemberRole}
                    onChange={(e) =>
                      setNewMemberRole(
                        e.target.value as "admin" | "mechanic" | "client"
                      )
                    }
                    className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  >
                    <option value="mechanic">Mecánico</option>
                    <option value="admin">Administrador</option>
                    <option value="client">Cliente</option>
                  </select>
                  <button
                    type="submit"
                    className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg px-4 py-2 text-xs font-bold"
                  >
                    + Agregar perfil
                  </button>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="p-4">Usuario</th>
                      <th className="p-4">Correo</th>
                      <th className="p-4">Compañía</th>
                      <th className="p-4">Rol Actual</th>
                      {isAdmin && <th className="p-4">Asignar Rol</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {data.allUsers.map((u) => (
                      <tr key={u._id} className="border-t border-slate-100">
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
                                : u.role === "mechanic"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {u.role === "admin"
                              ? "Administrador"
                              : u.role === "mechanic"
                              ? "Mecánico"
                              : "Cliente"}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="p-4">
                            <select
                              value={u.role}
                              onChange={async (e) => {
                                const nextRole = e.target.value as
                                  | "admin"
                                  | "mechanic"
                                  | "client";
                                await updateUserRole({
                                  userId: u._id,
                                  role: nextRole,
                                  companyName:
                                    nextRole === "client"
                                      ? u.companyName || u.name
                                      : "Purple Mechanics LLC",
                                });
                                setAdminStatusMsg(
                                  `Rol de ${u.name} actualizado a ${nextRole.toUpperCase()}.`
                                );
                              }}
                              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                            >
                              <option value="admin">Administrador</option>
                              <option value="mechanic">Mecánico</option>
                              <option value="client">Cliente</option>
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ADMIN: FACTURACIÓN Y REPORTES POR COMPAÑÍA */}
          {effectiveTab === "adminReports" && !isClient && (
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

              {/* Generador de Factura por Compañía */}
              {isAdmin && (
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
              )}

              {/* Listado de Facturas Guardadas por Compañía */}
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
                          Compañía: {inv.companyName} · Fecha: {inv.createdAt}
                        </p>
                        {inv.notes && (
                          <p className="text-xs text-slate-500 mt-0.5">
                            Nota: {inv.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-xs text-slate-500">Total a Cobrar</p>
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

                        {isAdmin && inv.status === "Pendiente de Cobro" && (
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

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-500 uppercase">
                          <tr>
                            <th className="p-3">Orden</th>
                            <th className="p-3">Camión</th>
                            <th className="p-3">Diagnóstico / Trabajo</th>
                            <th className="p-3">Mecánico</th>
                            <th className="p-3 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inv.itemsSummary.map((item, idx) => (
                            <tr
                              key={idx}
                              className="border-t border-slate-100"
                            >
                              <td className="p-3 font-bold text-blue-700">
                                {item.orderCode}
                              </td>
                              <td className="p-3 font-bold">
                                {item.unitNumber}
                              </td>
                              <td className="p-3">{item.description}</td>
                              <td className="p-3">{item.mechanicName}</td>
                              <td className="p-3 text-right font-bold">
                                {money(item.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {data.invoices.length === 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
                    Aún no has generado facturas. Selecciona una compañía arriba
                    para agrupar sus órdenes y guardar la factura.
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ADMIN: CONFIGURACIÓN */}
          {effectiveTab === "adminSettings" && !isClient && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-2xl space-y-5">
              <div>
                <h3 className="font-black text-lg">
                  Configuración del Taller
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Estado de los servicios conectados y reinicio de base de datos.
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-semibold">Autenticación Clerk</span>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700">
                    Conectado ({data.currentUser.email})
                  </span>
                </div>

                <div className="flex justify-between items-center p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-semibold">Base de datos Convex</span>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700">
                    Sincronizada ({data.trucks.length} unidades ·{" "}
                    {data.inventory.length} repuestos)
                  </span>
                </div>
              </div>

              {isAdmin && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <p className="text-xs text-slate-600 font-semibold">
                    Reiniciar taller desde cero
                  </p>
                  <p className="text-xs text-slate-500">
                    Elimina todos los camiones, órdenes, solicitudes, facturas e
                    inventario. Tu cuenta de administrador se mantiene intacta.
                  </p>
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
              )}
            </section>
          )}

          {/* FOOTER */}
          <footer className="py-7 text-center text-xs text-slate-400">
            MechanicsSolutions · Smarter Workshop • Stronger Fleet
            <br />
            Gestión profesional de talleres y flotas.
          </footer>
        </div>
      </main>

      {/* MODAL NUEVA PIEZA INVENTARIO */}
      {showNewPart && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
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
                onChange={(e) => setPartPhotoFile(e.target.files?.[0] || null)}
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
                list="vehicle-suggestions"
                value={partVehicle}
                onChange={(e) => setPartVehicle(e.target.value)}
                placeholder="Ej. Freightliner MT45 Cummins 6.7L / Ford F-59 7.3L"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
              />
              <datalist id="vehicle-suggestions">
                <option value="Freightliner MT45 (Cummins ISB 6.7L)" />
                <option value="Freightliner MT45 / MT55 (GM 6.0L Gas)" />
                <option value="Ford F-59 Step Van (7.3L V8 Godzilla)" />
                <option value="Ford F-450 / E-450 Step Van" />
                <option value="Freightliner M2 Box Truck (Cummins B6.7)" />
                <option value="Mercedes-Benz Sprinter 2500 / 3500" />
                {data.trucks.map((t) => (
                  <option
                    key={t._id}
                    value={`${t.makeModel} (${t.unitNumber})`}
                  />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Cantidad *
                </label>
                <input
                  required
                  type="number"
                  min="0"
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
                  min="0"
                  value={partMinAlert}
                  onChange={(e) => setPartMinAlert(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Precio USD *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={partPrice}
                  onChange={(e) => setPartPrice(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                />
              </div>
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
      {showNewOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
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
                <label className="block text-xs font-bold mb-2">
                  Vehículo
                </label>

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

              <div>
                <label className="block text-xs font-bold mb-2">
                  Descripción de la falla
                </label>

                <textarea
                  required
                  rows={4}
                  value={faultDesc}
                  onChange={(event) => setFaultDesc(event.target.value)}
                  placeholder="Describe el problema del vehículo..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm resize-none"
                />
              </div>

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

      {/* MODAL FICHA TÉCNICA + FOTOS CAMIÓN / PIEZA DAÑADA / PIEZA NUEVA */}
      {editingOrder && editingOrder.truck && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
          <form
            onSubmit={handleSaveTechnicalSheet}
            className="bg-white rounded-2xl shadow-2xl p-5 md:p-7 w-full max-w-3xl my-5 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs text-blue-600 font-bold">
                  {editingOrder.orderCode} · FICHA TÉCNICA Y EVIDENCIA
                </p>
                <h3 className="text-xl font-black mt-1">
                  {editingOrder.truck.unitNumber} —{" "}
                  {editingOrder.truck.makeModel}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="text-slate-400 hover:text-slate-900"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">
1. Foto del Camión
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    setTruckPhotoFile(event.target.files?.[0] || null)
                  }
                  className="text-xs w-full"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-red-600 block mb-1.5">
2. Foto Pieza Dañada (Antes)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    setDamagedPartFile(event.target.files?.[0] || null)
                  }
                  className="text-xs w-full"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-emerald-600 block mb-1.5">
3. Foto Pieza Nueva (Después)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    setNewPartFile(event.target.files?.[0] || null)
                  }
                  className="text-xs w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field
                label="Marca y Modelo del Camión"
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold block mb-2">
                  Mecánico que realizó el trabajo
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
              />

              <div>
                <label className="text-xs font-bold block mb-2">Estado</label>
                <select
                  value={techStatus}
                  onChange={(event) =>
                    setTechStatus(event.target.value as StatusType)
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <TextAreaField
              label="Breve diagnóstico del mecánico (Causa y reparación realizada)"
              value={techRootCause}
              onChange={setTechRootCause}
            />

            <TextAreaField
              label="Piezas colocadas y recomendaciones"
              value={techParts}
              onChange={setTechParts}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field
                label="Síntomas reportados"
                value={techSymptoms}
                onChange={setTechSymptoms}
              />
              <Field
                label="Costo total en USD"
                value={techCost}
                onChange={setTechCost}
                placeholder="150"
                type="number"
              />
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-800">
              Al guardar, la ficha técnica, fotos (antes/después) y diagnóstico
              quedarán publicados en el portal del cliente y listos para
              facturar.
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="flex-1 border border-slate-200 rounded-xl py-3 text-sm font-bold"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={savingTech}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl py-3 text-sm font-bold"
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

function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="text-xs font-bold block mb-2">{label}</label>
      <textarea
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm resize-y"
      />
    </div>
  );
}

function ZapIcon() {
  return <Activity className="w-5 h-5 text-blue-600" />;
}