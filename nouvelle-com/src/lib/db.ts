import postgres from "postgres";
import { EventItem, IssuedTicket, initialEvents } from "./store";

/**
 * Couche de stockage.
 *
 * Production : Neon Postgres via la variable d'environnement DATABASE_URL
 * (injectée automatiquement par l'intégration Vercel ↔ Neon).
 *
 * Développement sans DATABASE_URL : fichier local `.data/db.json`
 * (ignoré par git), pour pouvoir travailler hors ligne.
 */

/* -------------------------------------------------------------------------- */
/*                                  Connexion                                 */
/* -------------------------------------------------------------------------- */

type Sql = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as {
  __ncSql?: Sql;
  __ncSchemaReady?: Promise<void>;
};

function databaseUrl(): string | null {
  // Sur Vercel, on préfère le pooler (DATABASE_URL_POOLED) pour une app serverless.
  const url =
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    "";
  return url.trim() ? url : null;
}

export function isPersistentStorageConfigured(): boolean {
  return databaseUrl() !== null;
}

function getSql(): Sql {
  if (!globalForDb.__ncSql) {
    globalForDb.__ncSql = postgres(databaseUrl()!, {
      ssl: "require",
      max: 5,
      idle_timeout: 20,
      connect_timeout: 15,
      // Requis pour le pooler de Neon (PgBouncer en mode transaction).
      prepare: false,
    });
  }
  return globalForDb.__ncSql;
}

/* -------------------------------------------------------------------------- */
/*                                   Schéma                                   */
/* -------------------------------------------------------------------------- */

async function ensureSchema(): Promise<void> {
  if (!globalForDb.__ncSchemaReady) {
    globalForDb.__ncSchemaReady = (async () => {
      const db = getSql();

      await db`
        create table if not exists events (
          id             text primary key,
          title          text not null,
          event_date     text not null,
          event_location text not null,
          poster_url     text not null default '',
          description    text not null default '',
          categories     jsonb not null default '[]'::jsonb,
          created_at     timestamptz not null default now()
        )
      `;

      await db`
        create table if not exists tickets (
          ticket_number  text primary key,
          event_id       text not null,
          event_title    text not null,
          event_date     text not null,
          event_location text not null,
          category       text not null,
          price          integer not null,
          buyer_name     text not null,
          buyer_phone    text not null,
          payment_method text not null default '',
          status         text not null default 'VALID',
          created_at     timestamptz not null default now(),
          used_at        timestamptz
        )
      `;

      await db`create index if not exists tickets_event_idx on tickets (event_id)`;
      await db`create index if not exists tickets_status_idx on tickets (status)`;
      await db`create index if not exists tickets_created_idx on tickets (created_at desc)`;

      const [row] = await db<{ count: number }[]>`
        select count(*)::int as count from events
      `;

      if (row.count === 0) {
        for (const ev of initialEvents) {
          await db`
            insert into events
              (id, title, event_date, event_location, poster_url, description, categories)
            values
              (${ev.id}, ${ev.title}, ${ev.date}, ${ev.location},
               ${ev.posterUrl}, ${ev.description}, ${db.json(ev.categories)})
            on conflict (id) do nothing
          `;
        }
      }
    })().catch((error) => {
      // On autorise une nouvelle tentative au prochain appel.
      globalForDb.__ncSchemaReady = undefined;
      throw error;
    });
  }

  return globalForDb.__ncSchemaReady;
}

/* -------------------------------------------------------------------------- */
/*                                Conversions                                 */
/* -------------------------------------------------------------------------- */

type EventRow = {
  id: string;
  title: string;
  event_date: string;
  event_location: string;
  poster_url: string;
  description: string;
  categories: unknown;
};

type TicketRow = {
  ticket_number: string;
  event_id: string;
  event_title: string;
  event_date: string;
  event_location: string;
  category: string;
  price: number;
  buyer_name: string;
  buyer_phone: string;
  payment_method: string;
  status: string;
  created_at: Date | string;
  used_at: Date | string | null;
};

function toEvent(row: EventRow): EventItem {
  return {
    id: row.id,
    title: row.title,
    date: row.event_date,
    location: row.event_location,
    posterUrl: row.poster_url,
    description: row.description,
    categories: (row.categories as EventItem["categories"]) ?? [],
  };
}

function toTicket(row: TicketRow): IssuedTicket {
  return {
    ticketNumber: row.ticket_number,
    eventId: row.event_id,
    eventTitle: row.event_title,
    eventDate: row.event_date,
    eventLocation: row.event_location,
    category: row.category as IssuedTicket["category"],
    price: row.price,
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    paymentMethod: row.payment_method,
    status: row.status as IssuedTicket["status"],
    createdAt: new Date(row.created_at).toISOString(),
    usedAt: row.used_at ? new Date(row.used_at).toISOString() : undefined,
  };
}

/* -------------------------------------------------------------------------- */
/*                       Repli local (fichier / mémoire)                      */
/* -------------------------------------------------------------------------- */

type LocalData = {
  events: EventItem[];
  tickets: Record<string, IssuedTicket>;
};

const memory: LocalData = { events: [...initialEvents], tickets: {} };
let fileLoaded = false;
let resolvedFilePath: string | null | undefined;

async function localFilePath(): Promise<string | null> {
  if (resolvedFilePath !== undefined) return resolvedFilePath;
  try {
    const path = await import("path");
    resolvedFilePath = path.join(process.cwd(), ".data", "db.json");
  } catch {
    resolvedFilePath = null;
  }
  return resolvedFilePath;
}

async function loadLocal(): Promise<LocalData> {
  if (fileLoaded) return memory;
  fileLoaded = true;
  try {
    const fs = await import("fs/promises");
    const file = await localFilePath();
    if (!file) return memory;
    const parsed = JSON.parse(await fs.readFile(file, "utf8")) as Partial<LocalData>;
    if (Array.isArray(parsed.events) && parsed.events.length > 0) {
      memory.events = parsed.events;
    }
    if (parsed.tickets && typeof parsed.tickets === "object") {
      memory.tickets = parsed.tickets;
    }
  } catch {
    /* fichier absent : valeurs par défaut */
  }
  return memory;
}

async function saveLocal(): Promise<void> {
  try {
    const fs = await import("fs/promises");
    const path = await import("path");
    const file = await localFilePath();
    if (!file) return;
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(memory, null, 2), "utf8");
  } catch {
    /* lecture seule (Vercel) : on reste en mémoire */
  }
}

/* -------------------------------------------------------------------------- */
/*                                Événements                                  */
/* -------------------------------------------------------------------------- */

export async function getEvents(): Promise<EventItem[]> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();
    const rows = await db<EventRow[]>`
      select id, title, event_date, event_location, poster_url, description, categories
      from events
      order by created_at desc
    `;
    return rows.map(toEvent);
  }

  const data = await loadLocal();
  return [...data.events];
}

export async function addEvent(event: EventItem): Promise<void> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();
    await db`
      insert into events
        (id, title, event_date, event_location, poster_url, description, categories)
      values
        (${event.id}, ${event.title}, ${event.date}, ${event.location},
         ${event.posterUrl}, ${event.description}, ${db.json(event.categories)})
    `;
    return;
  }

  const data = await loadLocal();
  data.events = [event, ...data.events];
  await saveLocal();
}

export async function deleteEvent(id: string): Promise<boolean> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();
    const rows = await db`delete from events where id = ${id} returning id`;
    return rows.length > 0;
  }

  const data = await loadLocal();
  const updated = data.events.filter((e) => e.id !== id);
  if (updated.length === data.events.length) return false;
  data.events = updated;
  await saveLocal();
  return true;
}

/* -------------------------------------------------------------------------- */
/*                                  Tickets                                   */
/* -------------------------------------------------------------------------- */

export async function createTicket(ticket: IssuedTicket): Promise<void> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();
    await db`
      insert into tickets
        (ticket_number, event_id, event_title, event_date, event_location,
         category, price, buyer_name, buyer_phone, payment_method, status, created_at)
      values
        (${ticket.ticketNumber}, ${ticket.eventId}, ${ticket.eventTitle},
         ${ticket.eventDate}, ${ticket.eventLocation}, ${ticket.category},
         ${ticket.price}, ${ticket.buyerName}, ${ticket.buyerPhone},
         ${ticket.paymentMethod}, ${ticket.status}, ${ticket.createdAt})
    `;
    return;
  }

  const data = await loadLocal();
  data.tickets[ticket.ticketNumber] = ticket;
  await saveLocal();
}

export async function getTicket(
  ticketNumber: string
): Promise<IssuedTicket | null> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();
    const rows = await db<TicketRow[]>`
      select * from tickets where ticket_number = ${ticketNumber} limit 1
    `;
    return rows.length > 0 ? toTicket(rows[0]) : null;
  }

  const data = await loadLocal();
  return data.tickets[ticketNumber] ?? null;
}

export type MarkUsedResult =
  | { status: "ok"; ticket: IssuedTicket }
  | { status: "already_used"; ticket: IssuedTicket }
  | { status: "not_found" };

/**
 * Marque un ticket comme utilisé de façon atomique.
 * `update ... where status = 'VALID'` garantit qu'un double scan simultané
 * ne peut pas valider deux fois le même ticket.
 */
export async function markTicketUsed(
  ticketNumber: string
): Promise<MarkUsedResult> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();

    const updated = await db<TicketRow[]>`
      update tickets
         set status = 'USED', used_at = now()
       where ticket_number = ${ticketNumber}
         and status = 'VALID'
      returning *
    `;

    if (updated.length > 0) {
      return { status: "ok", ticket: toTicket(updated[0]) };
    }

    const existing = await db<TicketRow[]>`
      select * from tickets where ticket_number = ${ticketNumber} limit 1
    `;

    if (existing.length === 0) return { status: "not_found" };
    return { status: "already_used", ticket: toTicket(existing[0]) };
  }

  const data = await loadLocal();
  const ticket = data.tickets[ticketNumber];
  if (!ticket) return { status: "not_found" };
  if (ticket.status === "USED") return { status: "already_used", ticket };

  const used: IssuedTicket = {
    ...ticket,
    status: "USED",
    usedAt: new Date().toISOString(),
  };
  data.tickets[ticketNumber] = used;
  await saveLocal();
  return { status: "ok", ticket: used };
}

export async function listTickets(): Promise<IssuedTicket[]> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()<TicketRow[]>`
      select * from tickets order by created_at desc
    `;
    return rows.map(toTicket);
  }

  const data = await loadLocal();
  return Object.values(data.tickets).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}
