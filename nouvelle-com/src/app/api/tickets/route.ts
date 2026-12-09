import { NextResponse } from "next/server";
import crypto from "crypto";
import { IssuedTicket } from "@/lib/store";
import { createTicket, getApprovedEvents, listTickets } from "@/lib/db";
import { isAdminServer } from "@/lib/auth";

const CATEGORIES = ["STANDARD", "PREMIUM", "VIP"] as const;
type Category = (typeof CATEGORIES)[number];

export async function POST(req: Request) {
  try {
    const { eventId, category, buyerName, buyerPhone, paymentMethod } =
      (await req.json()) ?? {};

    if (!buyerName || !buyerPhone || !category) {
      return NextResponse.json(
        { error: "Nom, téléphone et catégorie sont obligatoires." },
        { status: 400 }
      );
    }

    if (!CATEGORIES.includes(category)) {
      return NextResponse.json(
        { error: "Catégorie de ticket invalide." },
        { status: 400 }
      );
    }

    const approvedEvents = await getApprovedEvents();
    const event = approvedEvents.find((e) => e.id === eventId);
    if (!event) {
      return NextResponse.json(
        { error: "Événement introuvable ou non validé." },
        { status: 404 }
      );
    }

    const ticketCategory = event.categories.find((c) => c.id === category);
    if (!ticketCategory) {
      return NextResponse.json(
        { error: "Catégorie indisponible pour cet événement." },
        { status: 400 }
      );
    }

    const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    const ticketNumber = `NC-${new Date().getFullYear()}-${category as Category}-${suffix}`;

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

export async function GET() {
  if (!isAdminServer()) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  const tickets = await listTickets();
  return NextResponse.json({ tickets });
}