import { NextResponse } from "next/server";
import {
  addEvent,
  getAllEvents,
  getApprovedEvents,
  getEventsByOrganizer,
} from "@/lib/db";
import { getOrganizerSessionServer, isAdminServer } from "@/lib/auth";
import type { TicketCategory } from "@/lib/store";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope");

    if (scope === "organizer") {
      const org = getOrganizerSessionServer();
      if (!org) {
        return NextResponse.json({ error: "Non connecté." }, { status: 401 });
      }
      const events = await getEventsByOrganizer(org.id);
      return NextResponse.json({ events, organizer: org });
    }

    if (scope === "all") {
      if (!isAdminServer()) {
        return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
      }
      const events = await getAllEvents();
      return NextResponse.json({ events });
    }

    const events = await getApprovedEvents();
    return NextResponse.json({ events });
  } catch (error) {
    console.error("[GET /api/events]", error);
    return NextResponse.json(
      { error: "Erreur lors de la lecture des événements." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = isAdminServer();
    const org = getOrganizerSessionServer();

    if (!admin && !org) {
      return NextResponse.json(
        { error: "Connectez-vous en tant qu'organisateur pour publier un événement." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { title, date, location, posterUrl, description, prices } = body ?? {};

    if (!title || !date || !location || !description) {
      return NextResponse.json(
        { error: "Tous les champs sont obligatoires." },
        { status: 400 }
      );
    }

    const priceStandard = Math.max(0, Number(prices?.standard ?? 10000));
    const pricePremium = Math.max(0, Number(prices?.premium ?? 25000));
    const priceVip = Math.max(0, Number(prices?.vip ?? 50000));
    const status = admin ? "APPROVED" : "PENDING";

    const newEvent = {
      id: `evt-${Date.now()}`,
      title: String(title).trim(),
      date: String(date).trim(),
      location: String(location).trim(),
      posterUrl:
        String(posterUrl || "").trim() ||
        "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80",
      description: String(description).trim(),
      status: status as "PENDING" | "APPROVED",
      organizerId: org ? org.id : null,
      organizerName: org ? org.name : "Nouvelle Com Officiel",
      categories: [
        { id: "STANDARD", name: "Standard", price: priceStandard, description: "Accès zone générale" },
        { id: "PREMIUM", name: "Premium", price: pricePremium, description: "Placement privilégié + 1 consommation offerte" },
        { id: "VIP", name: "VIP", price: priceVip, description: "Carré Or, accueil dédié & service table" },
      ] as TicketCategory[],
    };

    await addEvent(newEvent);

    return NextResponse.json(
      {
        event: newEvent,
        message:
          status === "PENDING"
            ? "Événement soumis ! Il sera visible sur le site après validation de l'administrateur."
            : "Événement publié et visible immédiatement sur le site.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/events]", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de l'événement." },
      { status: 500 }
    );
  }
}