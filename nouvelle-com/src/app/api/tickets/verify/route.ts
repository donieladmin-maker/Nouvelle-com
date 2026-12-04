import { NextResponse } from "next/server";
import { ticketsDB } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const { ticketNumber } = await req.json();
    const cleanCode = (ticketNumber || "").trim().toUpperCase();

    const ticket = ticketsDB.get(cleanCode);

    if (!ticket) {
      return NextResponse.json(
        {
          valid: false,
          reason: "TICKET INEXISTANT OU FALSIFIÉ",
        },
        { status: 404 }
      );
    }

    if (ticket.status === "USED") {
      return NextResponse.json(
        {
          valid: false,
          reason: `DÉJÀ SCANNÉ LE ${new Date(ticket.usedAt!).toLocaleString("fr-FR")}`,
          ticket,
        },
        { status: 409 }
      );
    }

    ticket.status = "USED";
    ticket.usedAt = new Date().toISOString();
    ticketsDB.set(cleanCode, ticket);

    return NextResponse.json({
      valid: true,
      message: `ACCÈS AUTORISÉ — CATÉGORIE ${ticket.category}`,
      ticket,
    });
  } catch {
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
