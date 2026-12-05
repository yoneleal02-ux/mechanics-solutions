import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const roleValidator = v.union(
  v.literal("admin"),
  v.literal("mechanic"),
  v.literal("client")
);

export const getCurrentUser = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    if (!args.clerkId) return null;
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("users").collect();
  },
});

// Sincroniza usuario desde Clerk:
// - Primer usuario de una BD vacía => "admin"
// - Nuevos usuarios posteriores => "client" (hasta que un "admin" lo actualice)
export const upsertUserFromClerk = mutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    companyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        email: args.email,
        ...(args.companyName !== undefined ? { companyName: args.companyName } : {}),
      });
      return existing._id;
    }

    const allUsers = await ctx.db.query("users").collect();
    const defaultRole = allUsers.length === 0 ? "admin" : "client";

    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      name: args.name,
      email: args.email,
      role: defaultRole,
      companyName: args.companyName,
    });
  },
});

// Permite al administrador crear un perfil directamente en Convex (antes o después de su login en Clerk)
export const createManagedProfile = mutation({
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
        name: args.name,
        email: args.email,
        role: args.role,
        companyName: args.companyName,
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      name: args.name,
      email: args.email,
      role: args.role,
      companyName: args.companyName,
    });
  },
});

// Cambia el rol ("admin" | "mechanic" | "client") y/o compañía de un usuario existente
export const setUserRoleAndCompany = mutation({
  args: {
    userId: v.id("users"),
    role: roleValidator,
    companyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      role: args.role,
      companyName: args.companyName,
    });
    return args.userId;
  },
});

// Precarga de una sola vez los perfiles de mecánicos (Marvin, Jorjand) y las 7 flotas cliente
export const seedFleetProfiles = mutation({
  args: {},
  handler: async (ctx) => {
    const presets: Array<{
      clerkId: string;
      name: string;
      email: string;
      role: "admin" | "mechanic" | "client";
      companyName?: string;
    }> = [
      {
        clerkId: "mech_marvin",
        name: "Marvin",
        email: "marvin@purplemechanics.local",
        role: "mechanic",
        companyName: "Purple Mechanics",
      },
      {
        clerkId: "mech_jorjand",
        name: "Jorjand",
        email: "jorjand@purplemechanics.local",
        role: "mechanic",
        companyName: "Purple Mechanics",
      },
      {
        clerkId: "client_north_west",
        name: "North West Fleet",
        email: "fleet@northwest.local",
        role: "client",
        companyName: "North West",
      },
      {
        clerkId: "client_summet_delivery",
        name: "Summet Delivery CO",
        email: "fleet@summetdelivery.local",
        role: "client",
        companyName: "Summet Delivery CO",
      },
      {
        clerkId: "client_dkst_trucks",
        name: "DKST TRUCKS",
        email: "fleet@dksttrucks.local",
        role: "client",
        companyName: "DKST TRUCKS",
      },
      {
        clerkId: "client_hidden_arrow",
        name: "HIDDEN ARROW",
        email: "fleet@hiddenarrow.local",
        role: "client",
        companyName: "HIDDEN ARROW",
      },
      {
        clerkId: "client_pt_logistics",
        name: "PT LOGISTICS",
        email: "fleet@ptlogistics.local",
        role: "client",
        companyName: "PT LOGISTICS",
      },
      {
        clerkId: "client_alpimex",
        name: "ALPIMEX",
        email: "fleet@alpimex.local",
        role: "client",
        companyName: "ALPIMEX",
      },
      {
        clerkId: "client_purple_runn",
        name: "PURPLE RUNN",
        email: "fleet@purplerunn.local",
        role: "client",
        companyName: "PURPLE RUNN",
      },
    ];

    let createdOrUpdated = 0;

    for (const profile of presets) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", profile.clerkId))
        .unique();

      if (existing) {
        await ctx.db.patch(existing._id, {
          name: profile.name,
          email: profile.email,
          role: profile.role,
          companyName: profile.companyName,
        });
      } else {
        await ctx.db.insert("users", profile);
      }
      createdOrUpdated++;
    }

    return { count: createdOrUpdated };
  },
});