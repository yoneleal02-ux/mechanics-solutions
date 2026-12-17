import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getMobilePortalData = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!currentUser) return null;

    const myVehicles = await ctx.db
      .query("retailVehicles")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", currentUser._id))
      .collect();

    const allBookings = await ctx.db.query("mobileBookings").collect();
    allBookings.sort((a, b) => b._creationTime - a._creationTime);

    const enrichedBookings = await Promise.all(
      allBookings.map(async (b) => {
        const damagedPartUrl = b.damagedPartStorageId
          ? await ctx.storage.getUrl(b.damagedPartStorageId)
          : null;
        const newPartUrl = b.newPartStorageId
          ? await ctx.storage.getUrl(b.newPartStorageId)
          : null;
        return {
          ...b,
          damagedPartUrl,
          newPartUrl,
        };
      })
    );

    const availableOrders = enrichedBookings.filter(
      (b) => b.status === "Disponible" && !b.acceptedByMechanicId
    );

    const myAcceptedOrders = enrichedBookings.filter(
      (b) => b.acceptedByMechanicId === currentUser._id
    );

    const myClientBookings = enrichedBookings.filter(
      (b) => b.clientId === currentUser._id
    );

    return {
      currentUser,
      myVehicles,
      availableOrders,
      myAcceptedOrders,
      myClientBookings,
      allBookings: enrichedBookings,
    };
  },
});

export const addRetailVehicle = mutation({
  args: {
    nickname: v.optional(v.string()),
    year: v.string(),
    make: v.string(),
    model: v.string(),
    engine: v.optional(v.string()),
    plateOrVin: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado.");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("Usuario no sincronizado.");

    return await ctx.db.insert("retailVehicles", {
      ownerId: user._id,
      nickname: args.nickname?.trim() || undefined,
      year: args.year.trim(),
      make: args.make.trim(),
      model: args.model.trim(),
      engine: args.engine?.trim() || undefined,
      plateOrVin: args.plateOrVin?.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    });
  },
});

export const createMobileBooking = mutation({
  args: {
    vehicleId: v.id("retailVehicles"),
    clientName: v.string(),
    clientPhone: v.string(),
    serviceType: v.string(),
    address: v.string(),
    problemDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado.");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("Usuario no sincronizado.");

    const vehicle = await ctx.db.get(args.vehicleId);
    if (!vehicle) throw new Error("Vehículo no encontrado.");

    const count = (await ctx.db.query("mobileBookings").collect()).length + 1;
    const bookingCode = `DOM-${1000 + count}`;

    const summaryParts = [
      vehicle.nickname ? `"${vehicle.nickname}"` : null,
      vehicle.year,
      vehicle.make,
      vehicle.model,
      vehicle.engine ? `(${vehicle.engine})` : null,
    ].filter(Boolean);

    return await ctx.db.insert("mobileBookings", {
      bookingCode,
      clientId: user._id,
      clientName: args.clientName.trim(),
      clientPhone: args.clientPhone.trim(),
      vehicleId: vehicle._id,
      vehicleSummary: summaryParts.join(" "),
      serviceType: args.serviceType.trim(),
      address: args.address.trim(),
      problemDescription: args.problemDescription.trim(),
      status: "Disponible",
      createdAt: new Date().toISOString().slice(0, 10),
    });
  },
});

export const acceptMobileBooking = mutation({
  args: {
    bookingId: v.id("mobileBookings"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado.");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("Usuario no sincronizado.");
    if (
      user.role !== "admin" &&
      user.role !== "mechanic" &&
      user.role !== "mobile_mechanic"
    ) {
      throw new Error("Solo un mecánico autorizado puede aceptar órdenes.");
    }

    const booking = await ctx.db.get(args.bookingId);
    if (!booking) throw new Error("La orden no existe.");

    if (booking.status !== "Disponible" || booking.acceptedByMechanicId) {
      throw new Error("Esta orden ya fue tomada por otro mecánico.");
    }

    await ctx.db.patch(args.bookingId, {
      status: "Aceptada",
      acceptedByMechanicId: user._id,
      acceptedByMechanicName: user.name,
      acceptedAt: new Date().toISOString(),
    });

    return { ok: true, bookingCode: booking.bookingCode };
  },
});

export const updateMobileBooking = mutation({
  args: {
    bookingId: v.id("mobileBookings"),
    status: v.optional(
      v.union(
        v.literal("Disponible"),
        v.literal("Aceptada"),
        v.literal("En Camino"),
        v.literal("En Proceso"),
        v.literal("Completada"),
        v.literal("Cancelada")
      )
    ),
    mechanicDiagnosis: v.optional(v.string()),
    workPerformed: v.optional(v.string()),
    partsUsed: v.optional(v.string()),
    damagedPartStorageId: v.optional(v.id("_storage")),
    newPartStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado.");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("Usuario no sincronizado.");

    const booking = await ctx.db.get(args.bookingId);
    if (!booking) throw new Error("Orden no encontrada.");

    const isOwnerMechanic = booking.acceptedByMechanicId === user._id;
    const isAdmin = user.role === "admin";
    if (!isOwnerMechanic && !isAdmin) {
      throw new Error(
        "Solo el mecánico que aceptó la orden o el administrador pueden actualizarla."
      );
    }

    const patchData: Record<string, unknown> = {};
    if (args.status !== undefined) {
      patchData.status = args.status;
      if (args.status === "Completada") {
        patchData.completedAt = new Date().toISOString().slice(0, 10);
      }
    }
    if (args.mechanicDiagnosis !== undefined) {
      patchData.mechanicDiagnosis = args.mechanicDiagnosis.trim();
    }
    if (args.workPerformed !== undefined) {
      patchData.workPerformed = args.workPerformed.trim();
    }
    if (args.partsUsed !== undefined) {
      patchData.partsUsed = args.partsUsed.trim();
    }
    if (args.damagedPartStorageId !== undefined) {
      patchData.damagedPartStorageId = args.damagedPartStorageId;
    }
    if (args.newPartStorageId !== undefined) {
      patchData.newPartStorageId = args.newPartStorageId;
    }

    await ctx.db.patch(args.bookingId, patchData);
    return { ok: true };
  },
});

export const rateMobileBooking = mutation({
  args: {
    bookingId: v.id("mobileBookings"),
    rating: v.number(),
    ratingComment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("No autenticado.");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!user) throw new Error("Usuario no sincronizado.");

    const booking = await ctx.db.get(args.bookingId);
    if (!booking) throw new Error("Orden no encontrada.");
    if (booking.clientId !== user._id) {
      throw new Error("Solo el cliente de esta orden puede calificarla.");
    }

    const stars = Math.min(5, Math.max(1, Math.round(args.rating)));
    await ctx.db.patch(args.bookingId, {
      rating: stars,
      ratingComment: args.ratingComment?.trim() || undefined,
    });

    return { ok: true };
  },
});
