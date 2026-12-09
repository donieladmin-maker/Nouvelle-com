import { NextResponse } from "next/server";
import { markTicketUsed } from "@/lib/db";
import { getOrganizerSessionServer, isAdminServer } from "@/lib/auth";

export async function POST(req: Request) {
  if (!isAdminServer() && !getOrganizerSessionServer()) {
    return NextResponse.json(
      { valid: false, reason: "NON AUTORISÉ" },
      { status: 401 }
    );
  }

  try {
    const { ticketNumber } = (await req.json()) ?? {};
    const cleanCode = String(ticketNumber || "").trim().toUpperCase();

    if (!cleanCode) {
      return NextResponse.json(
        { valid: false, reason: "NUMÉRO VIDE" },
        { status: 400 }
      );
    }

    const result = await markTicketUsed(cleanCode);

    if (result.status === "not_found") {
      return NextResponse.json(
        { valid: false, reason: "TICKET INEXISTANT OU FALSIFIÉ" },
        { status: 404 }
      );
    }

    if (result.status === "already_used") {
      const dateStr = new Date(
        result.ticket.usedAt || result.ticket.createdAt
      ).toLocaleString("fr-FR");
      return NextResponse.json(
        {
          valid: false,
          reason: `DÉJÀ SCANNÉ LE ${dateStr}`,
          ticket: result.ticket,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      valid: true,
      message: `ACCÈS AUTORISÉ — CATÉGORIE ${result.ticket.category}`,
      ticket: result.ticket,
    });
  } catch (error) {
    console.error("[POST /api/tickets/verify]", error);
    return NextResponse.json(
      { valid: false, reason: "ERREUR DE VÉRIFICATION" },
      { status: 500 }
    );
  }
}