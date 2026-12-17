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
      v.literal("mobile_mechanic"),
      v.literal("client"),
      v.literal("retail_client")
    ),
    companyName: v.optional(v.string()),
    phone: v.optional(v.string()),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_role", ["role"]),

  trucks: defineTable({
    unitNumber: v.string(),
    makeModel: v.string(),
    vin: v.string(),
    plate: v.string(),
    year: v.optional(v.string()),
    engine: v.optional(v.string()),
    mileage: v.optional(v.string()),
    location: v.string(),
    ownerId: v.optional(v.id("users")),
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
          faultCode: v.optional(v.string()),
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

  workOrders: defineTable({
    orderCode: v.string(),
    truckId: v.id("trucks"),
    clientId: v.id("users"),
    serviceRequestId: v.optional(v.id("serviceRequests")),
    assignedMechanics: v.array(v.id("users")),
    faultDescription: v.string(),
    faultCode: v.optional(v.string()),
    status: v.string(),
    laborCost: v.optional(v.number()),
    totalCost: v.number(),
    archivedFromDashboard: v.optional(v.boolean()),
    clientApprovalStatus: v.optional(
      v.union(
        v.literal("Pendiente"),
        v.literal("Aprobada"),
        v.literal("Con Observación")
      )
    ),
    clientComment: v.optional(v.string()),
    clientCommentUpdatedAt: v.optional(v.string()),
    invoicedId: v.optional(v.id("invoices")),
    technicalReport: v.optional(
      v.object({
        mechanicName: v.string(),
        mileageAtCheck: v.optional(v.string()),
        symptoms: v.string(),
        rootCause: v.string(),
        recommendedParts: v.string(),
        scannerNotes: v.optional(v.string()),
        evidenceStorageId: v.optional(v.id("_storage")),
        damagedPartStorageId: v.optional(v.id("_storage")),
        newPartStorageId: v.optional(v.id("_storage")),
        publishedToClient: v.optional(v.boolean()),
        updatedAt: v.string(),
      })
    ),
  })
    .index("by_orderCode", ["orderCode"])
    .index("by_truckId", ["truckId"])
    .index("by_clientId", ["clientId"]),

  serviceRequests: defineTable({
    requestCode: v.string(),
    clientId: v.id("users"),
    truckNumber: v.string(),
    location: v.string(),
    faultDescription: v.string(),
    status: v.string(),
    createdAt: v.optional(v.string()),
    assignedMechanic: v.optional(v.id("users")),
    truckId: v.optional(v.id("trucks")),
    workOrderId: v.optional(v.id("workOrders")),
  }).index("by_clientId", ["clientId"]),

  inventory: defineTable({
    sku: v.string(),
    partName: v.string(),
    category: v.string(),
    compatibleVehicle: v.string(),
    stockQty: v.number(),
    minAlert: v.number(),
    unitPrice: v.number(),
    photoStorageId: v.optional(v.id("_storage")),
  }).index("by_sku", ["sku"]),

  orderParts: defineTable({
    orderId: v.id("workOrders"),
    inventoryId: v.id("inventory"),
    partName: v.string(),
    sku: v.string(),
    quantity: v.number(),
    unitPrice: v.number(),
    usedAt: v.string(),
  }).index("by_orderId", ["orderId"]),

  invoices: defineTable({
    invoiceNumber: v.string(),
    clientId: v.id("users"),
    companyName: v.string(),
    status: v.string(),
    totalAmount: v.number(),
    notes: v.optional(v.string()),
    createdAt: v.string(),
    paidAt: v.optional(v.string()),
    orderIds: v.array(v.id("workOrders")),
    itemsSummary: v.optional(
      v.array(
        v.object({
          orderCode: v.string(),
          unitNumber: v.string(),
          description: v.string(),
          mechanicName: v.string(),
          amount: v.number(),
        })
      )
    ),
  }).index("by_clientId", ["clientId"]),

  retailVehicles: defineTable({
    ownerId: v.id("users"),
    nickname: v.optional(v.string()),
    year: v.string(),
    make: v.string(),
    model: v.string(),
    engine: v.optional(v.string()),
    plateOrVin: v.optional(v.string()),
    createdAt: v.string(),
  }).index("by_ownerId", ["ownerId"]),

  mobileBookings: defineTable({
    bookingCode: v.string(),
    clientId: v.id("users"),
    clientName: v.string(),
    clientPhone: v.string(),
    vehicleId: v.id("retailVehicles"),
    vehicleSummary: v.string(),
    serviceType: v.string(),
    address: v.string(),
    problemDescription: v.string(),
    status: v.union(
      v.literal("Disponible"),
      v.literal("Aceptada"),
      v.literal("En Camino"),
      v.literal("En Proceso"),
      v.literal("Completada"),
      v.literal("Cancelada")
    ),
    acceptedByMechanicId: v.optional(v.id("users")),
    acceptedByMechanicName: v.optional(v.string()),
    acceptedAt: v.optional(v.string()),
    completedAt: v.optional(v.string()),
    mechanicDiagnosis: v.optional(v.string()),
    workPerformed: v.optional(v.string()),
    partsUsed: v.optional(v.string()),
    damagedPartStorageId: v.optional(v.id("_storage")),
    newPartStorageId: v.optional(v.id("_storage")),
    rating: v.optional(v.number()),
    ratingComment: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_status", ["status"])
    .index("by_clientId", ["clientId"])
    .index("by_acceptedByMechanicId", ["acceptedByMechanicId"]),
});
