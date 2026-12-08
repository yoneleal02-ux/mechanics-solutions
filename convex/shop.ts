import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const roleValidator = v.union(
  v.literal("admin"),
  v.literal("mechanic"),
  v.literal("client")
);

const FLEET_SEED_LIST = [
  {
    clerkId: "client_purple_runn",
    username: "purplerunn",
    companyName: "Purple Runn",
    name: "Purple Runn",
    email: "purplerunn@mechanicssolutions.com",
  },
  {
    clerkId: "client_alpimex",
    username: "alpimex",
    companyName: "Alpimex",
    name: "Alpimex",
    email: "alpimex@mechanicssolutions.com",
  },
  {
    clerkId: "client_pt_logistics",
    username: "ptlogistics",
    companyName: "PT Logistcs",
    name: "PT Logistcs",
    email: "ptlogistics@mechanicssolutions.com",
  },
  {
    clerkId: "client_hidden_arrow",
    username: "hiddenarrow",
    companyName: "Hidden Arrow",
    name: "Hidden Arrow",
    email: "hiddenarrow@mechanicssolutions.com",
  },
  {
    clerkId: "client_dkst_trucks",
    username: "dksttrucks",
    companyName: "Dskt Trucks",
    name: "Dskt Trucks",
    email: "dksttrucks@mechanicssolutions.com",
  },
  {
    clerkId: "client_summet_delivery",
    username: "summet",
    companyName: "Summet Delivery",
    name: "Summet Delivery",
    email: "summet@mechanicssolutions.com",
  },
  {
    clerkId: "client_northwest",
    username: "northwest",
    companyName: "NORTH WEST",
    name: "NORTH WEST",
    email: "northwest@mechanicssolutions.com",
  },
];

function normalizeKey(val?: string | null) {
  return (val ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function extractClerkUsername(identity: Record<string, unknown>) {
  const candidates = [
    identity.nickname,
    identity.preferred_username,
    identity.username,
    identity.name,
    typeof identity.email === "string" ? identity.email.split("@")[0] : "",
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.trim()) {
      return c.trim();
    }
  }
  return "usuario";
}

export const syncCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const existingByClerk = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (existingByClerk) {
      return existingByClerk;
    }

    const email = (identity.email ?? "").trim().toLowerCase();
    const rawUsername = extractClerkUsername(
      identity as Record<string, unknown>
    );
    const cleanLogin = normalizeKey(rawUsername);
    const allUsers = await ctx.db.query("users").collect();

    const matchedUser = allUsers.find((u) => {
      const cleanCompany = normalizeKey(u.companyName);
      const cleanName = normalizeKey(u.name);
      const cleanEmailPrefix = normalizeKey((u.email ?? "").split("@")[0]);
      const cleanEmailFull = (u.email ?? "").trim().toLowerCase();

      return (
        (cleanLogin && cleanCompany && cleanCompany === cleanLogin) ||
        (cleanLogin && cleanCompany && cleanCompany.includes(cleanLogin)) ||
        (cleanLogin && cleanName && cleanName === cleanLogin) ||
        (cleanLogin && cleanEmailPrefix && cleanEmailPrefix === cleanLogin) ||
        (email && cleanEmailFull === email)
      );
    });

    if (matchedUser) {
      await ctx.db.patch(matchedUser._id, {
        clerkId: identity.subject,
        ...(email ? { email } : {}),
      });
      return await ctx.db.get(matchedUser._id);
    }

    const fleetMatch = FLEET_SEED_LIST.find(
      (f) =>
        normalizeKey(f.username) === cleanLogin ||
        normalizeKey(f.companyName) === cleanLogin
    );

    const hasAnyAdmin = allUsers.some(
      (u) => u.role === "admin" && !u.clerkId.startsWith("team_")
    );
    const isOwner =
      cleanLogin.includes("rolando") ||
      cleanLogin.includes("yoneleal02") ||
      email.includes("rolando") ||
      email.includes("yoneleal02");

    const assignedRole: "admin" | "mechanic" | "client" = fleetMatch
      ? "client"
      : allUsers.length === 0 || (!hasAnyAdmin && isOwner)
      ? "admin"
      : "client";

    const resolvedCompanyName =
      assignedRole === "admin"
        ? "Purple Mechanics LLC"
        : fleetMatch?.companyName || rawUsername;

    const newUserId = await ctx.db.insert("users", {
      clerkId: identity.subject,
      name:
        assignedRole === "admin"
          ? "Rolando L"
          : fleetMatch?.name || rawUsername,
      email:
        email ||
        fleetMatch?.email ||
        `${cleanLogin || "usuario"}@mechanicssolutions.local`,
      role: assignedRole,
      companyName: resolvedCompanyName,
    });

    return await ctx.db.get(newUserId);
  },
});

export const registerProvisionedUser = mutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    role: roleValidator,
    companyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name.trim(),
        email: args.email.trim().toLowerCase(),
        role: args.role,
        companyName: args.companyName?.trim(),
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      name: args.name.trim(),
      email: args.email.trim().toLowerCase(),
      role: args.role,
      companyName:
        args.companyName?.trim() ||
        (args.role === "client" ? args.name.trim() : "Purple Mechanics LLC"),
    });
  },
});

export const updateUserRole = mutation({
  args: {
    userId: v.id("users"),
    role: roleValidator,
    email: v.optional(v.string()),
    companyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (caller?.role !== "admin") {
      throw new Error("Solo el administrador puede cambiar roles");
    }

    await ctx.db.patch(args.userId, {
      role: args.role,
      ...(args.email !== undefined
        ? { email: args.email.trim().toLowerCase() }
        : {}),
      ...(args.companyName !== undefined
        ? { companyName: args.companyName.trim() }
        : {}),
    });
  },
});

export const seedClientCompanies = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (caller?.role !== "admin") {
      throw new Error("Solo el administrador puede registrar compañías");
    }

    const allUsers = await ctx.db.query("users").collect();
    let createdCount = 0;

    for (const c of FLEET_SEED_LIST) {
      const targetKey = normalizeKey(c.username);
      const companyKey = normalizeKey(c.companyName);

      const exists = allUsers.some((u) => {
        const uCompany = normalizeKey(u.companyName);
        const uName = normalizeKey(u.name);
        const uEmailPrefix = normalizeKey((u.email ?? "").split("@")[0]);
        return (
          (uCompany && (uCompany === targetKey || uCompany === companyKey)) ||
          (uName && (uName === targetKey || uName === companyKey)) ||
          (uEmailPrefix && uEmailPrefix === targetKey)
        );
      });

      if (!exists) {
        await ctx.db.insert("users", {
          clerkId: c.clerkId,
          name: c.name,
          companyName: c.companyName,
          email: c.email,
          role: "client",
        });
        createdCount++;
      }
    }

    return `${createdCount} compañías registradas`;
  },
});

export const seedTeamProfiles = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    const allUsers = await ctx.db.query("users").collect();

    if (caller && caller.role !== "admin" && allUsers.length > 0) {
      const hasAdmin = allUsers.some((u) => u.role === "admin");
      if (hasAdmin) {
        throw new Error(
          "Solo el administrador puede inicializar perfiles del equipo"
        );
      }
    }

    if (caller) {
      await ctx.db.patch(caller._id, {
        name: "Rolando L",
        role: "admin",
        companyName: "Purple Mechanics LLC",
      });
    } else if (!allUsers.some((u) => u.name.toLowerCase().includes("rolando"))) {
      await ctx.db.insert("users", {
        clerkId: "team_rolando",
        name: "Rolando L",
        email: "rolando@purplemechanics.com",
        role: "admin",
        companyName: "Purple Mechanics LLC",
      });
    }

    if (!allUsers.some((u) => u.name.toLowerCase().includes("daham"))) {
      await ctx.db.insert("users", {
        clerkId: "team_daham",
        name: "Daham Blom",
        email: "daham@purplemechanics.com",
        role: "admin",
        companyName: "Purple Mechanics LLC",
      });
    }

    if (!allUsers.some((u) => u.name.toLowerCase().includes("marvin"))) {
      await ctx.db.insert("users", {
        clerkId: "team_marvin",
        name: "Marvin",
        email: "marvin@purplemechanics.com",
        role: "mechanic",
        companyName: "Purple Mechanics LLC",
      });
    }

    if (!allUsers.some((u) => u.name.toLowerCase().includes("jorjand"))) {
      await ctx.db.insert("users", {
        clerkId: "team_jorjand",
        name: "Jorjand",
        email: "jorjand@purplemechanics.com",
        role: "mechanic",
        companyName: "Purple Mechanics LLC",
      });
    }

    return "Perfiles del equipo creados";
  },
});

export const createTeamMember = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    role: roleValidator,
    companyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (caller?.role !== "admin") {
      throw new Error("Solo el administrador puede crear perfiles");
    }

    const cleanLogin = normalizeKey(args.email);
    return await ctx.db.insert("users", {
      clerkId: `team_${Date.now()}`,
      name: args.name.trim(),
      email: args.email.includes("@")
        ? args.email.trim().toLowerCase()
        : `${cleanLogin}@mechanicssolutions.local`,
      role: args.role,
      companyName:
        args.companyName?.trim() ||
        (args.role === "client" ? args.name.trim() : "Purple Mechanics LLC"),
    });
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const updateTruckPhoto = mutation({
  args: {
    truckId: v.id("trucks"),
    photoStorageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.truckId, {
      photoStorageId: args.photoStorageId,
    });
  },
});

export const getDashboardData = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    const users = await ctx.db.query("users").collect();

    let currentUser = null;
    if (identity) {
      currentUser =
        users.find((u) => u.clerkId === identity.subject) ?? null;

      if (!currentUser) {
        const email = (identity.email ?? "").trim().toLowerCase();
        const cleanLogin = normalizeKey(
          extractClerkUsername(identity as Record<string, unknown>)
        );

        currentUser =
          users.find((u) => {
            const cleanCompany = normalizeKey(u.companyName);
            const cleanName = normalizeKey(u.name);
            const cleanEmailPrefix = normalizeKey((u.email ?? "").split("@")[0]);
            const cleanEmailFull = (u.email ?? "").trim().toLowerCase();

            return (
              (cleanLogin && cleanCompany && cleanCompany === cleanLogin) ||
              (cleanLogin && cleanCompany && cleanCompany.includes(cleanLogin)) ||
              (cleanLogin && cleanName && cleanName === cleanLogin) ||
              (cleanLogin &&
                cleanEmailPrefix &&
                cleanEmailPrefix === cleanLogin) ||
              (email && cleanEmailFull === email)
            );
          }) ?? null;
      }
    }

    const rawTrucks = await ctx.db.query("trucks").collect();
    const workOrders = await ctx.db.query("workOrders").order("desc").collect();
    const rawRequests = await ctx.db
      .query("serviceRequests")
      .order("desc")
      .collect();
    const rawInventory = await ctx.db.query("inventory").collect();
    const invoices = await ctx.db.query("invoices").order("desc").collect();

    const trucks = await Promise.all(
      rawTrucks.map(async (t) => {
        const resolvedPhoto = t.photoStorageId
          ? await ctx.storage.getUrl(t.photoStorageId)
          : t.photoUrl ?? null;

        const rawHistory = Array.isArray(t.repairHistory) ? t.repairHistory : [];
        const repairHistory = await Promise.all(
          rawHistory.map(async (entry) => ({
            ...entry,
            newPartUrl: entry.newPartStorageId
              ? await ctx.storage.getUrl(entry.newPartStorageId)
              : null,
            damagedPartUrl: entry.damagedPartStorageId
              ? await ctx.storage.getUrl(entry.damagedPartStorageId)
              : null,
            truckPhotoUrl: entry.truckPhotoStorageId
              ? await ctx.storage.getUrl(entry.truckPhotoStorageId)
              : resolvedPhoto,
          }))
        );

        return { ...t, resolvedPhoto, repairHistory };
      })
    );

    const inventory = await Promise.all(
      rawInventory.map(async (part) => {
        const resolvedPhoto = part.photoStorageId
          ? await ctx.storage.getUrl(part.photoStorageId)
          : null;
        return { ...part, resolvedPhoto };
      })
    );

    const truckMap = new Map(trucks.map((t) => [t._id, t]));

    const enrichedOrders = await Promise.all(
      workOrders.map(async (order) => {
        const truck = truckMap.get(order.truckId) ?? null;
        const client = await ctx.db.get(order.clientId);
        const mechanics = await Promise.all(
          order.assignedMechanics.map((id) => ctx.db.get(id))
        );
        const evidencePhotoUrl = order.technicalReport?.evidenceStorageId
          ? await ctx.storage.getUrl(order.technicalReport.evidenceStorageId)
          : null;
        const damagedPartUrl = order.technicalReport?.damagedPartStorageId
          ? await ctx.storage.getUrl(order.technicalReport.damagedPartStorageId)
          : null;
        const newPartUrl = order.technicalReport?.newPartStorageId
          ? await ctx.storage.getUrl(order.technicalReport.newPartStorageId)
          : null;

        return {
          ...order,
          truck,
          client,
          mechanics: mechanics.filter(Boolean),
          evidencePhotoUrl,
          damagedPartUrl,
          newPartUrl,
        };
      })
    );

    const enrichedRequests = await Promise.all(
      rawRequests.map(async (req) => {
        const client = await ctx.db.get(req.clientId);
        const mechanic = req.assignedMechanic
          ? await ctx.db.get(req.assignedMechanic)
          : null;
        return {
          ...req,
          client,
          mechanic,
        };
      })
    );

    return {
      currentUser,
      allUsers: users,
      trucks,
      workOrders: enrichedOrders,
      serviceRequests: enrichedRequests,
      inventory,
      invoices,
      mechanics: users.filter((u) => u.role === "mechanic"),
      adminsAndMechanics: users.filter(
        (u) => u.role === "mechanic" || u.role === "admin"
      ),
      clients: users.filter((u) => u.role === "client"),
    };
  },
});

export const createServiceRequest = mutation({
  args: {
    truckNumber: v.string(),
    location: v.string(),
    faultDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity)
      throw new Error("Debes iniciar sesión para enviar una solicitud");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) throw new Error("Usuario no sincronizado");

    const existing = await ctx.db.query("serviceRequests").collect();
    const requestCode = `#REQ-${String(existing.length + 201)}`;

    return await ctx.db.insert("serviceRequests", {
      requestCode,
      clientId: user._id,
      truckNumber: args.truckNumber.trim(),
      location: args.location.trim(),
      faultDescription: args.faultDescription.trim(),
      status: "Solicitud Nueva",
      createdAt: new Date().toLocaleString("es-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
  },
});

export const convertRequestToOrder = mutation({
  args: {
    requestId: v.id("serviceRequests"),
    assignedMechanicId: v.optional(v.id("users")),
    makeModel: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (caller?.role !== "admin") {
      throw new Error("Solo el administrador puede convertir solicitudes del portal");
    }

    const req = await ctx.db.get(args.requestId);
    if (!req) throw new Error("Solicitud no encontrada");

    const cleanUnit = req.truckNumber.startsWith("#")
      ? req.truckNumber
      : `#${req.truckNumber}`;

    let truck = await ctx.db
      .query("trucks")
      .withIndex("by_unit", (q) => q.eq("unitNumber", cleanUnit))
      .first();

    if (!truck) {
      const newTruckId = await ctx.db.insert("trucks", {
        unitNumber: cleanUnit,
        makeModel: args.makeModel || "Step Van / Unidad Comercial",
        vin: "PENDIENTE-VIN",
        plate: "PENDIENTE",
        ownerId: req.clientId,
        location: "Patio P-01",
      });
      truck = await ctx.db.get(newTruckId);
    }

    const existingOrders = await ctx.db.query("workOrders").collect();
    const orderCode = `#PM-${String(existingOrders.length + 101)}`;

    const orderId = await ctx.db.insert("workOrders", {
      orderCode,
      truckId: truck!._id,
      clientId: req.clientId,
      serviceRequestId: req._id,
      assignedMechanics: args.assignedMechanicId ? [args.assignedMechanicId] : [],
      status: args.assignedMechanicId ? "En Diagnóstico" : "Solicitud Nueva",
      faultDescription: `${req.faultDescription} (Ubicación reportada: ${req.location})`,
      laborCost: 150,
      totalCost: 150,
      clientApprovalStatus: "Pendiente",
    });

    await ctx.db.patch(req._id, {
      status: "Convertida a Orden",
      assignedMechanic: args.assignedMechanicId,
      truckId: truck!._id,
      workOrderId: orderId,
    });

    return orderId;
  },
});

export const saveTechnicalSheet = mutation({
  args: {
    orderId: v.id("workOrders"),
    truckId: v.id("trucks"),
    makeModel: v.optional(v.string()),
    vin: v.optional(v.string()),
    plate: v.optional(v.string()),
    year: v.string(),
    engine: v.string(),
    mileage: v.string(),
    truckPhotoStorageId: v.optional(v.id("_storage")),
    mechanicName: v.string(),
    symptoms: v.string(),
    faultCode: v.string(),
    rootCause: v.string(),
    recommendedParts: v.string(),
    scannerNotes: v.optional(v.string()),
    evidenceStorageId: v.optional(v.id("_storage")),
    damagedPartStorageId: v.optional(v.id("_storage")),
    newPartStorageId: v.optional(v.id("_storage")),
    totalCost: v.number(),
    status: v.union(
      v.literal("Solicitud Nueva"),
      v.literal("En Diagnóstico"),
      v.literal("En Servicio"),
      v.literal("Esperando Piezas"),
      v.literal("Listo")
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const caller = identity
      ? await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
          .unique()
      : null;

    const existingTruck = await ctx.db.get(args.truckId);
    const existingOrder = await ctx.db.get(args.orderId);
    const prevReport = existingOrder?.technicalReport;

    const authorizedCost =
      caller?.role === "admin"
        ? args.totalCost
        : existingOrder?.totalCost ?? 150;

    const resolvedTruckPhotoId =
      args.truckPhotoStorageId ?? existingTruck?.photoStorageId;
    const resolvedDamagedStorageId =
      args.damagedPartStorageId ?? prevReport?.damagedPartStorageId;
    const resolvedNewStorageId =
      args.newPartStorageId ?? prevReport?.newPartStorageId;

    const truckUpdates: Record<string, unknown> = {
      year: args.year,
      engine: args.engine,
      mileage: args.mileage,
    };
    if (args.makeModel?.trim()) truckUpdates.makeModel = args.makeModel.trim();
    if (args.vin?.trim()) truckUpdates.vin = args.vin.trim();
    if (args.plate?.trim()) truckUpdates.plate = args.plate.trim();
    if (resolvedTruckPhotoId) {
      truckUpdates.photoStorageId = resolvedTruckPhotoId;
    }

    const prevHistory = Array.isArray(existingTruck?.repairHistory)
      ? existingTruck.repairHistory
      : [];

    const historyEntry = {
      orderId: String(args.orderId),
      orderCode: existingOrder?.orderCode ?? "ORDEN",
      date: new Date().toLocaleDateString("es-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      mechanicName: args.mechanicName,
      mileage: args.mileage,
      faultCode: args.faultCode,
      symptoms: args.symptoms,
      rootCause: args.rootCause,
      recommendedParts: args.recommendedParts,
      status: args.status,
      totalCost: authorizedCost,
      damagedPartStorageId: resolvedDamagedStorageId,
      newPartStorageId: resolvedNewStorageId,
      truckPhotoStorageId: resolvedTruckPhotoId,
    };

    const filteredHistory = prevHistory.filter(
      (item) => item.orderId !== String(args.orderId)
    );
    truckUpdates.repairHistory = [historyEntry, ...filteredHistory];

    await ctx.db.patch(args.truckId, truckUpdates);

    await ctx.db.patch(args.orderId, {
      faultCode: args.faultCode,
      status: args.status,
      totalCost: authorizedCost,
      technicalReport: {
        mechanicName: args.mechanicName,
        mileageAtCheck: args.mileage,
        symptoms: args.symptoms,
        rootCause: args.rootCause,
        recommendedParts: args.recommendedParts,
        scannerNotes: args.scannerNotes,
        evidenceStorageId:
          args.evidenceStorageId ?? prevReport?.evidenceStorageId,
        damagedPartStorageId: resolvedDamagedStorageId,
        newPartStorageId: resolvedNewStorageId,
        publishedToClient: true,
        updatedAt: new Date().toLocaleString("es-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    });
  },
});

export const moveTruckLocation = mutation({
  args: {
    truckId: v.id("trucks"),
    location: v.union(
      v.literal("En Ruta"),
      v.literal("Patio P-01"),
      v.literal("Patio P-02"),
      v.literal("Patio P-03"),
      v.literal("Patio P-04"),
      v.literal("Bahía 01"),
      v.literal("Bahía 02"),
      v.literal("Bahía 03"),
      v.literal("Bahía 04")
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.truckId, { location: args.location });
  },
});

export const createWorkOrder = mutation({
  args: {
    truckId: v.id("trucks"),
    faultDescription: v.string(),
    faultCode: v.optional(v.string()),
    assignedMechanicId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const truck = await ctx.db.get(args.truckId);
    if (!truck) throw new Error("Camión no encontrado");

    const existing = await ctx.db.query("workOrders").collect();
    const orderCode = `#PM-${String(existing.length + 101)}`;

    return await ctx.db.insert("workOrders", {
      orderCode,
      truckId: args.truckId,
      clientId: truck.ownerId,
      assignedMechanics: args.assignedMechanicId ? [args.assignedMechanicId] : [],
      status: args.assignedMechanicId ? "En Diagnóstico" : "Solicitud Nueva",
      faultDescription: args.faultDescription,
      faultCode: args.faultCode,
      laborCost: 150,
      totalCost: 150,
      clientApprovalStatus: "Pendiente",
    });
  },
});

export const updateWorkOrder = mutation({
  args: {
    orderId: v.id("workOrders"),
    status: v.optional(
      v.union(
        v.literal("Solicitud Nueva"),
        v.literal("En Diagnóstico"),
        v.literal("En Servicio"),
        v.literal("Esperando Piezas"),
        v.literal("Listo")
      )
    ),
    mechanicId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const updates: Record<string, unknown> = {};
    if (args.status) updates.status = args.status;
    if (args.mechanicId) updates.assignedMechanics = [args.mechanicId];
    await ctx.db.patch(args.orderId, updates);
  },
});

export const updateClientOrderDecision = mutation({
  args: {
    orderId: v.id("workOrders"),
    approvalStatus: v.union(
      v.literal("Pendiente"),
      v.literal("Aprobada"),
      v.literal("Con Observación")
    ),
    comment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Orden no encontrada");

    await ctx.db.patch(args.orderId, {
      clientApprovalStatus: args.approvalStatus,
      ...(args.comment !== undefined
        ? { clientComment: args.comment.trim() }
        : {}),
      clientCommentUpdatedAt: new Date().toLocaleString("es-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
  },
});

export const createCompanyInvoice = mutation({
  args: {
    clientId: v.id("users"),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (caller?.role !== "admin") {
      throw new Error("Solo el administrador puede generar facturas");
    }

    const client = await ctx.db.get(args.clientId);
    if (!client) throw new Error("Cliente no encontrado");

    const allOrders = await ctx.db.query("workOrders").collect();
    const unbilledOrders = allOrders.filter(
      (o) => o.clientId === args.clientId && !o.invoicedId
    );

    if (unbilledOrders.length === 0) {
      throw new Error(
        "Esta compañía no tiene órdenes pendientes por facturar."
      );
    }

    const itemsSummary = await Promise.all(
      unbilledOrders.map(async (order) => {
        const truck = await ctx.db.get(order.truckId);
        const mech = order.assignedMechanics[0]
          ? await ctx.db.get(order.assignedMechanics[0])
          : null;
        return {
          orderCode: order.orderCode,
          unitNumber: truck?.unitNumber || "Unidad",
          description:
            order.technicalReport?.rootCause || order.faultDescription,
          mechanicName:
            order.technicalReport?.mechanicName || mech?.name || "Taller",
          amount: order.totalCost,
        };
      })
    );

    const totalAmount = itemsSummary.reduce((sum, item) => sum + item.amount, 0);
    const existingInvoices = await ctx.db.query("invoices").collect();
    const invoiceNumber = `INV-${1001 + existingInvoices.length}`;

    const invoiceId = await ctx.db.insert("invoices", {
      invoiceNumber,
      clientId: args.clientId,
      companyName: client.companyName || client.name,
      orderIds: unbilledOrders.map((o) => o._id),
      itemsSummary,
      totalAmount,
      status: "Pendiente de Cobro",
      notes: args.notes?.trim() || undefined,
      createdAt: new Date().toLocaleDateString("es-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    });

    for (const order of unbilledOrders) {
      await ctx.db.patch(order._id, { invoicedId: invoiceId });
    }

    return invoiceId;
  },
});

export const markInvoicePaid = mutation({
  args: {
    invoiceId: v.id("invoices"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (caller?.role !== "admin") {
      throw new Error("Solo el administrador puede marcar facturas como pagadas");
    }

    await ctx.db.patch(args.invoiceId, {
      status: "Pagada",
      paidAt: new Date().toLocaleDateString("es-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    });
  },
});

export const addInventoryPart = mutation({
  args: {
    sku: v.string(),
    partName: v.string(),
    category: v.string(),
    compatibleVehicle: v.string(),
    stockQty: v.number(),
    minAlert: v.number(),
    unitPrice: v.number(),
    photoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const caller = identity
      ? await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
          .unique()
      : null;

    return await ctx.db.insert("inventory", {
      sku: args.sku.trim().toUpperCase(),
      partName: args.partName.trim(),
      category: args.category.trim(),
      compatibleVehicle: args.compatibleVehicle.trim(),
      stockQty: args.stockQty,
      minAlert: args.minAlert,
      unitPrice: caller?.role === "admin" ? args.unitPrice : 0,
      photoStorageId: args.photoStorageId,
    });
  },
});

export const updateInventoryPart = mutation({
  args: {
    inventoryId: v.id("inventory"),
    addQty: v.optional(v.number()),
    unitPrice: v.optional(v.number()),
    photoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const caller = identity
      ? await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
          .unique()
      : null;

    const part = await ctx.db.get(args.inventoryId);
    if (!part) throw new Error("Pieza no encontrada");

    await ctx.db.patch(args.inventoryId, {
      ...(args.addQty ? { stockQty: part.stockQty + args.addQty } : {}),
      ...(caller?.role === "admin" && args.unitPrice !== undefined
        ? { unitPrice: args.unitPrice }
        : {}),
      ...(args.photoStorageId ? { photoStorageId: args.photoStorageId } : {}),
    });
  },
});

export const consumePart = mutation({
  args: {
    workOrderId: v.id("workOrders"),
    inventoryId: v.id("inventory"),
    quantity: v.number(),
  },
  handler: async (ctx, args) => {
    const part = await ctx.db.get(args.inventoryId);
    const order = await ctx.db.get(args.workOrderId);
    if (!part || !order) throw new Error("Repuesto u orden no válida");
    if (part.stockQty < args.quantity) throw new Error("Stock insuficiente");

    await ctx.db.patch(args.inventoryId, {
      stockQty: part.stockQty - args.quantity,
    });
    await ctx.db.insert("orderParts", {
      workOrderId: args.workOrderId,
      inventoryId: args.inventoryId,
      quantityUsed: args.quantity,
      priceAtMoment: part.unitPrice,
    });
    await ctx.db.patch(args.workOrderId, {
      totalCost: order.totalCost + part.unitPrice * args.quantity,
    });
  },
});

export const resetWorkshopData = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (caller?.role !== "admin") {
      throw new Error("Solo el administrador puede reiniciar el taller");
    }

    const orderParts = await ctx.db.query("orderParts").collect();
    for (const item of orderParts) await ctx.db.delete(item._id);

    const invoices = await ctx.db.query("invoices").collect();
    for (const inv of invoices) await ctx.db.delete(inv._id);

    const workOrders = await ctx.db.query("workOrders").collect();
    for (const order of workOrders) {
      if (order.technicalReport?.evidenceStorageId) {
        await ctx.storage.delete(order.technicalReport.evidenceStorageId);
      }
      if (order.technicalReport?.damagedPartStorageId) {
        await ctx.storage.delete(order.technicalReport.damagedPartStorageId);
      }
      if (order.technicalReport?.newPartStorageId) {
        await ctx.storage.delete(order.technicalReport.newPartStorageId);
      }
      await ctx.db.delete(order._id);
    }

    const requests = await ctx.db.query("serviceRequests").collect();
    for (const req of requests) await ctx.db.delete(req._id);

    const trucks = await ctx.db.query("trucks").collect();
    for (const truck of trucks) {
      if (truck.photoStorageId) await ctx.storage.delete(truck.photoStorageId);
      await ctx.db.delete(truck._id);
    }

    const inventory = await ctx.db.query("inventory").collect();
    for (const part of inventory) {
      if (part.photoStorageId) await ctx.storage.delete(part.photoStorageId);
      await ctx.db.delete(part._id);
    }

    const users = await ctx.db.query("users").collect();
    for (const u of users) {
      if (
        u._id !== caller._id &&
        (u.clerkId.startsWith("admin_") ||
          u.clerkId.startsWith("mech_") ||
          u.clerkId.startsWith("client_") ||
          u.clerkId.startsWith("team_"))
      ) {
        await ctx.db.delete(u._id);
      }
    }

    return "Taller reiniciado desde cero";
  },
});