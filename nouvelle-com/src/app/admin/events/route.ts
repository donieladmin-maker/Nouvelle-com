import { NextResponse } from "next/server";
import { deleteEvent, getAllEvents, updateEventStatus } from "@/lib/db";
import { isAdminServer } from "@/lib/auth";
import type { EventStatus } from "@/lib/store";

export async function GET() {
    if (!isAdminServer()) {
        return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    }
    const events = await getAllEvents();
    return NextResponse.json({ events });
}

export async function PATCH(req: Request) {
    if (!isAdminServer()) {
        return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    }
    const body = await req.json();
    const id = String(body?.id || "");
    const status = String(body?.status || "").toUpperCase() as EventStatus;

    if (!id || !["PENDING", "APPROVED", "REJECTED"].includes(status)) {
        return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
    }

    const updated = await updateEventStatus(id, status);
    if (!updated) {
        return NextResponse.json({ error: "Événement introuvable." }, { status: 404 });
    }
    return NextResponse.json({ event: updated });
}

export async function DELETE(req: Request) {
    if (!isAdminServer()) {
        return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    }
    const id = new URL(req.url).searchParams.get("id");
    if (!id) {
        return NextResponse.json({ error: "ID manquant." }, { status: 400 });
    }
    const deleted = await deleteEvent(id);
    return deleted
        ? NextResponse.json({ ok: true })
        : NextResponse.json({ error: "Introuvable." }, { status: 404 });
}