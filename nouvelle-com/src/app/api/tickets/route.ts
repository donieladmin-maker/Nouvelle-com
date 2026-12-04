import { NextResponse } from "next/server";
import crypto from "crypto";
import { ticketsDB, IssuedTicket } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      eventId,
      eventTitle,
      eventDate,
      eventLocation,
      category,
      price,
      buyerName,
      buyerPhone,
      paymentMethod,
    } = body;

    if (!buyerName || !buyerPhone || !category) {
      return NextResponse.json(
        { error: "Veuillez remplir toutes les informations obligatoires." },
        { status: 400 }
      );
    }

    const randomCode = crypto.randomBytes(3).toString("hex").toUpperCase();
    const ticketNumber = `NC-${new Date().getFullYear()}-${category}-${randomCode}`;

    const newTicket: IssuedTicket = {
      ticketNumber,
      eventId,
      eventTitle,
      eventDate,
      eventLocation,
      category,
      price,
      buyerName: buyerName.trim(),
      buyerPhone: buyerPhone.trim(),
      paymentMethod,
      status: "VALID",
      createdAt: new Date().toISOString(),
    };

    ticketsDB.set(ticketNumber, newTicket);

    return NextResponse.json({ ticket: newTicket }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de la création du ticket." },
      { status: 500 }
    );
  }
}
