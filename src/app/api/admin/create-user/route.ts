import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      username,
      email,
      password,
      role,
      companyName,
    }: {
      name: string;
      username: string;
      email: string;
      password: string;
      role: "admin" | "mechanic" | "client";
      companyName?: string;
    } = body;

    if (!name || !username || !password || !role) {
      return NextResponse.json(
        {
          error:
            "Faltan campos obligatorios (nombre, usuario, contraseña o rol).",
        },
        { status: 400 }
      );
    }

    const cleanUsername = username
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    const cleanEmail = (email || `${cleanUsername}@mechanicssolutions.com`)
      .trim()
      .toLowerCase();

    const client = await clerkClient();

    const createdClerkUser = await client.users.createUser({
      firstName: name.trim(),
      username: cleanUsername,
      emailAddress: [cleanEmail],
      password: password.trim(),
      publicMetadata: {
        role,
        companyName:
          companyName?.trim() ||
          (role === "client" ? name.trim() : "Purple Mechanics LLC"),
      },
      skipPasswordChecks: false,
    });

    await convex.mutation(api.shop.registerProvisionedUser, {
      clerkId: createdClerkUser.id,
      name: name.trim(),
      email: cleanEmail,
      role,
      companyName:
        companyName?.trim() ||
        (role === "client" ? name.trim() : "Purple Mechanics LLC"),
    });

    return NextResponse.json({
      ok: true,
      clerkId: createdClerkUser.id,
      username: cleanUsername,
      role,
    });
  } catch (err: unknown) {
    const message =
      err && typeof err === "object" && "errors" in err
        ? (
            err as {
              errors?: Array<{ longMessage?: string; message?: string }>;
            }
          ).errors?.[0]?.longMessage ||
          (err as { errors?: Array<{ message?: string }> }).errors?.[0]?.message
        : err instanceof Error
          ? err.message
          : "Error creando usuario en Clerk y Convex";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}