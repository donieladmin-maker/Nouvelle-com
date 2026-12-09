import { NextResponse } from "next/server";
import {
    ADMIN_COOKIE_NAME,
    ORG_COOKIE_NAME,
    getExpectedAdminPin,
    signPayload,
    verifyPassword,
} from "@/lib/auth";
import { findOrganizerByEmail } from "@/lib/db";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const role = String(body?.role || "organizer");

        if (role === "admin") {
            const pin = String(body?.pin || "").trim();
            const expected = getExpectedAdminPin();
            if (!pin || pin !== expected) {
                return NextResponse.json(
                    { error: "Code PIN administrateur invalide." },
                    { status: 401 }
                );
            }

            const token = signPayload("admin:authenticated");
            const res = NextResponse.json({ ok: true, role: "admin" });
            res.cookies.set(ADMIN_COOKIE_NAME, token, {
                httpOnly: true,
                sameSite: "lax",
                path: "/",
                maxAge: 60 * 60 * 12,
            });
            return res;
        }

        const email = String(body?.email || "").trim();
        const password = String(body?.password || "");
        if (!email || !password) {
            return NextResponse.json(
                { error: "Veuillez saisir votre e-mail et mot de passe." },
                { status: 400 }
            );
        }

        const organizer = await findOrganizerByEmail(email);
        if (!organizer || !verifyPassword(password, organizer.passwordHash)) {
            return NextResponse.json(
                { error: "Identifiants organisateur incorrects." },
                { status: 401 }
            );
        }

        const token = signPayload(
            JSON.stringify({
                id: organizer.id,
                name: organizer.name,
                email: organizer.email,
            })
        );

        const res = NextResponse.json({
            ok: true,
            role: "organizer",
            organizer: {
                id: organizer.id,
                name: organizer.name,
                email: organizer.email,
            },
        });
        res.cookies.set(ORG_COOKIE_NAME, token, {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24 * 7,
        });
        return res;
    } catch (error) {
        console.error("[POST /api/auth/login]", error);
        return NextResponse.json({ error: "Erreur de connexion." }, { status: 500 });
    }
}