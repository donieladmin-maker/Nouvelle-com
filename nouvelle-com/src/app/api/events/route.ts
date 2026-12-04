import { NextResponse } from "next/server";
import { addEvent, deleteEvent, getEvents } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import type { TicketCategory } from "@/lib/store";

/** Liste publique des événements. */
export async function GET() {
  try {
    const events = await getEvents();
    return NextResponse.json({ events });
  } catch (error) {
    console.error("[GET /api/events]", error);
    return NextResponse.json(
      { error: "Erreur lors de la lecture des événements." },
      { status: 500 }
    );
  }
}

/**
 * Ajoute un événement — réservé à l'administration.
 * Le corps attendu :
 * { title, date, location, posterUrl, description, prices: { standard, premium, vip } }
 */
export async function POST(req: Request) {
  if (!isAdmin()) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, date, location, posterUrl, description, prices } =
      body ?? {};

    if (!title || !date || !location || !description) {
      return NextResponse.json(
        { error: "Tous les champs sont obligatoires." },
        { status: 400 }
      );
    }

    const priceStandard = Number(prices?.standard ?? 10000);
    const pricePremium = Number(prices?.premium ?? 25000);
    const priceVip = Number(prices?.vip ?? 50000);

    const newEvent = {
      id: `evt-${Date.now()}`,
      title: String(title),
      date: String(date),
      location: String(location),
      posterUrl: String(posterUrl || ""),
      description: String(description),
      categories: [
        { id: "STANDARD", name: "Standard", price: priceStandard, description: "Accès zone générale" },
        { id: "PREMIUM", name: "Premium", price: pricePremium, description: "Placement privilégié + 1 consommation" },
        { id: "VIP", name: "VIP", price: priceVip, description: "Carré Or, accueil dédié & service table" },
      ] as TicketCategory[],
    };

    await addEvent(newEvent);

    return NextResponse.json({ event: newEvent }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/events]", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de l'événement." },
      { status: 500 }
    );
  }
}

/**
 * Supprime un événement — réservé à l'administration.
 * Query param : ?id=xxx
 */
export async function DELETE(req: Request) {
  if (!isAdmin()) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID d'événement manquant." }, { status: 400 });
    }

    const ok = await deleteEvent(id);
    if (!ok) {
      return NextResponse.json({ error: "Événement introuvable." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/events]", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression." },
      { status: 500 }
    );
  }
}
