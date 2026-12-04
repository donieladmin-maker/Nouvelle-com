import { NextResponse } from "next/server";
import { markTicketUsed } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export async function POST(req: Request) {
  if (!isAdmin()) {
    return NextResponse.json(
      { valid: false, reason: "NON AUTORISÉ" },
      { status: 401 }
    );
  }

  try {
    const { ticketNumber } = await req.json();
    const cleanCode = String(ticketNumber || "").trim().toUpperCase();

    if (!cleanCode) {
      return NextResponse.json(
        { valid: false, reason: "NUMÉRO DE TICKET VIDE" },
        { status: 400 }
      );
    }

    const result = await markTicketUsed(cleanCode);

    if (result.status === "not_found") {
      return NextResponse.json(
        {
          valid: false,
          reason: "TICKET INEXISTANT OU FALSIFIÉ",
        },
        { status: 404 }
      );
    }

    if (result.status === "already_used") {
      return NextResponse.json(
        {
          valid: false,
          reason: `DÉJÀ SCANNÉ LE ${new Date(
            result.ticket.usedAt || result.ticket.createdAt
          ).toLocaleString("fr-FR")}`,
          ticket: result.ticket,
        },
        { status: 409 }
      );
    }

    const usedTicket = result.ticket;
    return NextResponse.json({
      valid: true,
      message: `ACCÈS AUTORISÉ — CATÉGORIE ${usedTicket.category}`,
      ticket: usedTicket,
    });
  } catch (error) {
    console.error("[POST /api/tickets/verify]", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
