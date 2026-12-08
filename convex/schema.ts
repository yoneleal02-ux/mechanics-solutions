import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.union(
      v.literal("admin"),
      v.literal("mechanic"),
      v.literal("client")
    ),
    companyName: v.optional(v.string()),
  }).index("by_clerk_id", ["clerkId"]),

  trucks: defineTable({
    unitNumber: v.string(),
    makeModel: v.string(),
    vin: v.string(),
    plate: v.string(),
    ownerId: v.id("users"),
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
    year: v.optional(v.string()),
    engine: v.optional(v.string()),
    mileage: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
    repairHistory: v.optional(
      v.array(
        v.object({
          orderId: v.string(),
          orderCode: v.string(),
          date: v.string(),
          mechanicName: v.string(),
          mileage: v.string(),
          faultCode: v.string(),
          symptoms: v.string(),
          rootCause: v.string(),
          recommendedParts: v.string(),
          status: v.string(),
          totalCost: v.number(),
          damagedPartStorageId: v.optional(v.id("_storage")),
          newPartStorageId: v.optional(v.id("_storage")),
          truckPhotoStorageId: v.optional(v.id("_storage")),
        })
      )
    ),
  }).index("by_unit", ["unitNumber"]),

  serviceRequests: defineTable({
    requestCode: v.string(),
    clientId: v.id("users"),
    truckNumber: v.string(),
    location: v.string(),
    faultDescription: v.string(),
    status: v.string(),
    createdAt: v.string(),
    assignedMechanic: v.optional(v.id("users")),
    truckId: v.optional(v.id("trucks")),
    workOrderId: v.optional(v.id("workOrders")),
  }),

  workOrders: defineTable({
    orderCode: v.string(),
    truckId: v.id("trucks"),
    clientId: v.id("users"),
    serviceRequestId: v.optional(v.id("serviceRequests")),
    assignedMechanics: v.array(v.id("users")),
    status: v.union(
      v.literal("Solicitud Nueva"),
      v.literal("En Diagnóstico"),
      v.literal("En Servicio"),
      v.literal("Esperando Piezas"),
      v.literal("Listo")
    ),
    faultDescription: v.string(),
    faultCode: v.optional(v.string()),
    laborCost: v.number(),
    totalCost: v.number(),
    invoicedId: v.optional(v.id("invoices")),
    clientApprovalStatus: v.optional(
      v.union(
        v.literal("Pendiente"),
        v.literal("Aprobada"),
        v.literal("Con Observación")
      )
    ),
    clientComment: v.optional(v.string()),
    clientCommentUpdatedAt: v.optional(v.string()),
    technicalReport: v.optional(
      v.object({
        mechanicName: v.string(),
        mileageAtCheck: v.string(),
        symptoms: v.string(),
        rootCause: v.string(),
        recommendedParts: v.string(),
        scannerNotes: v.optional(v.string()),
        evidenceStorageId: v.optional(v.id("_storage")),
        damagedPartStorageId: v.optional(v.id("_storage")),
        newPartStorageId: v.optional(v.id("_storage")),
        publishedToClient: v.boolean(),
        updatedAt: v.string(),
      })
    ),
  }),

  inventory: defineTable({
    sku: v.string(),
    partName: v.string(),
    category: v.string(),
    compatibleVehicle: v.string(),
    stockQty: v.number(),
    minAlert: v.number(),
    unitPrice: v.number(),
    photoStorageId: v.optional(v.id("_storage")),
  }),

  orderParts: defineTable({
    workOrderId: v.id("workOrders"),
    inventoryId: v.id("inventory"),
    quantityUsed: v.number(),
    priceAtMoment: v.number(),
  }),

  invoices: defineTable({
    invoiceNumber: v.string(),
    clientId: v.id("users"),
    companyName: v.string(),
    orderIds: v.array(v.id("workOrders")),
    itemsSummary: v.array(
      v.object({
        orderCode: v.string(),
        unitNumber: v.string(),
        description: v.string(),
        mechanicName: v.string(),
        amount: v.number(),
      })
    ),
    totalAmount: v.number(),
    status: v.string(),
    notes: v.optional(v.string()),
    createdAt: v.string(),
    paidAt: v.optional(v.string()),
  }),
});