import { NextResponse } from "next/server";
import crypto from "crypto";
import { IssuedTicket } from "@/lib/store";
import { createTicket, getEvents, listTickets } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

const CATEGORIES = ["STANDARD", "PREMIUM", "VIP"] as const;
type Category = (typeof CATEGORIES)[number];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { eventId, category, buyerName, buyerPhone, paymentMethod } =
      body ?? {};

    if (!buyerName || !buyerPhone || !category) {
      return NextResponse.json(
        { error: "Veuillez remplir toutes les informations obligatoires." },
        { status: 400 }
      );
    }

    if (!CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Catégorie invalide." }, { status: 400 });
    }

    // Prix et infos événement viennent de la base : le client ne peut pas
    // acheter un VIP au prix d'un Standard.
    const events = await getEvents();
    const event = events.find((e) => e.id === eventId);
    if (!event) {
      return NextResponse.json(
        { error: "Événement introuvable ou terminé." },
        { status: 404 }
      );
    }

    const ticketCategory = event.categories.find((c) => c.id === category);
    if (!ticketCategory) {
      return NextResponse.json(
        { error: "Cette catégorie n'est pas disponible pour cet événement." },
        { status: 400 }
      );
    }

    const randomCode = crypto.randomBytes(4).toString("hex").toUpperCase();
    const ticketNumber = `NC-${new Date().getFullYear()}-${
      category as Category
    }-${randomCode}`;

    const newTicket: IssuedTicket = {
      ticketNumber,
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.date,
      eventLocation: event.location,
      category: category as Category,
      price: ticketCategory.price,
      buyerName: String(buyerName).trim(),
      buyerPhone: String(buyerPhone).trim(),
      paymentMethod: String(paymentMethod || "Non renseigné"),
      status: "VALID",
      createdAt: new Date().toISOString(),
    };

    await createTicket(newTicket);

    return NextResponse.json({ ticket: newTicket }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tickets]", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du ticket." },
      { status: 500 }
    );
  }
}

/** Liste des tickets — réservée à l'administration. */
export async function GET() {
  if (!isAdmin()) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  try {
    const tickets = await listTickets();
    return NextResponse.json({ tickets });
  } catch (error) {
    console.error("[GET /api/tickets]", error);
    return NextResponse.json(
      { error: "Erreur lors de la lecture des tickets." },
      { status: 500 }
    );
  }
}
