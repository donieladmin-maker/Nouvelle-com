import { NextResponse } from "next/server";
import crypto from "crypto";
import { ORG_COOKIE_NAME, hashPassword, signPayload } from "@/lib/auth";
import { createOrganizer, findOrganizerByEmail } from "@/lib/db";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const name = String(body?.name || "").trim();
        const email = String(body?.email || "").trim().toLowerCase();
        const phone = String(body?.phone || "").trim();
        const password = String(body?.password || "");

        if (!name || !email || !password) {
            return NextResponse.json(
                { error: "Nom, e-mail et mot de passe sont requis." },
                { status: 400 }
            );
        }

        if (password.length < 6) {
            return NextResponse.json(
                { error: "Le mot de passe doit contenir au moins 6 caractères." },
                { status: 400 }
            );
        }

        const existing = await findOrganizerByEmail(email);
        if (existing) {
            return NextResponse.json(
                { error: "Un compte organisateur existe déjà avec cet e-mail." },
                { status: 409 }
            );
        }

        const organizer = await createOrganizer({
            id: `org-${crypto.randomBytes(4).toString("hex")}`,
            name,
            email,
            phone,
            passwordHash: hashPassword(password),
        });

        const token = signPayload(
            JSON.stringify({
                id: organizer.id,
                name: organizer.name,
                email: organizer.email,
            })
        );

        const res = NextResponse.json({ ok: true, organizer }, { status: 201 });
        res.cookies.set(ORG_COOKIE_NAME, token, {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24 * 7,
        });
        return res;
    } catch (error) {
        console.error("[POST /api/auth/register]", error);
        return NextResponse.json(
            { error: "Erreur lors de la création du compte organisateur." },
            { status: 500 }
        );
    }
}