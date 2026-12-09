import postgres from "postgres";
import { EventItem, EventStatus, IssuedTicket, OrganizerUser, initialEvents } from "./store";

type Sql = ReturnType<typeof postgres>;
const globalForDb = globalThis as unknown as { __ncSql?: Sql; __ncSchemaReady?: Promise<void> };

function databaseUrl(): string | null {
  const url = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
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
      prepare: false,
    });
  }
  return globalForDb.__ncSql;
}

async function ensureSchema(): Promise<void> {
  if (!globalForDb.__ncSchemaReady) {
    globalForDb.__ncSchemaReady = (async () => {
      const db = getSql();
      await db`
        create table if not exists organizers (
          id text primary key,
          name text not null,
          email text not null unique,
          phone text not null default '',
          password_hash text not null,
          created_at timestamptz not null default now()
        )
      `;
      await db`
        create table if not exists events (
          id text primary key,
          title text not null,
          event_date text not null,
          event_location text not null,
          poster_url text not null default '',
          description text not null default '',
          status text not null default 'APPROVED',
          organizer_id text,
          organizer_name text,
          categories jsonb not null default '[]'::jsonb,
          created_at timestamptz not null default now()
        )
      `;
      await db`
        alter table events
          add column if not exists status text not null default 'APPROVED',
          add column if not exists organizer_id text,
          add column if not exists organizer_name text
      `;
      await db`
        create table if not exists tickets (
          ticket_number text primary key,
          event_id text not null,
          event_title text not null,
          event_date text not null,
          event_location text not null,
          category text not null,
          price integer not null,
          buyer_name text not null,
          buyer_phone text not null,
          payment_method text not null default '',
          status text not null default 'VALID',
          created_at timestamptz not null default now(),
          used_at timestamptz
        )
      `;
      await db`create index if not exists events_status_idx on events (status)`;
      await db`create index if not exists events_organizer_idx on events (organizer_id)`;
      await db`create index if not exists tickets_event_idx on tickets (event_id)`;
      await db`create index if not exists tickets_status_idx on tickets (status)`;

      const [row] = await db<{ count: number }[]>`select count(*)::int as count from events`;
      if (row.count === 0) {
        for (const ev of initialEvents) {
          await db`
            insert into events (id, title, event_date, event_location, poster_url, description, status, organizer_id, organizer_name, categories)
            values (${ev.id}, ${ev.title}, ${ev.date}, ${ev.location}, ${ev.posterUrl}, ${ev.description}, ${ev.status || "APPROVED"}, ${ev.organizerId || null}, ${ev.organizerName || "Nouvelle Com"}, ${db.json(ev.categories)})
            on conflict (id) do nothing
          `;
        }
      }
    })().catch((err) => {
      globalForDb.__ncSchemaReady = undefined;
      throw err;
    });
  }
  return globalForDb.__ncSchemaReady;
}

function toEvent(row: any): EventItem {
  const st = (row.status || "APPROVED").toUpperCase() as EventStatus;
  return {
    id: row.id,
    title: row.title,
    date: row.event_date,
    location: row.event_location,
    posterUrl: row.poster_url,
    description: row.description,
    status: ["PENDING", "APPROVED", "REJECTED"].includes(st) ? st : "APPROVED",
    organizerId: row.organizer_id,
    organizerName: row.organizer_name,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    categories: (row.categories as EventItem["categories"]) ?? [],
  };
}

function toTicket(row: any): IssuedTicket {
  return {
    ticketNumber: row.ticket_number,
    eventId: row.event_id,
    eventTitle: row.event_title,
    eventDate: row.event_date,
    eventLocation: row.event_location,
    category: row.category,
    price: row.price,
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    paymentMethod: row.payment_method,
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    usedAt: row.used_at ? new Date(row.used_at).toISOString() : undefined,
  };
}

const memory = { events: [...initialEvents], tickets: {} as Record<string, IssuedTicket>, organizers: [] as any[] };

export async function findOrganizerByEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()`select * from organizers where lower(email) = ${normalized} limit 1`;
    if (rows.length === 0) return null;
    const r = rows[0];
    return { id: r.id, name: r.name, email: r.email, phone: r.phone, passwordHash: r.password_hash, createdAt: new Date(r.created_at).toISOString() };
  }
  return memory.organizers.find((o) => o.email.toLowerCase() === normalized) ?? null;
}

export async function createOrganizer(input: { id: string; name: string; email: string; phone: string; passwordHash: string }): Promise<OrganizerUser> {
  const user: OrganizerUser = { id: input.id, name: input.name.trim(), email: input.email.trim().toLowerCase(), phone: input.phone.trim(), createdAt: new Date().toISOString() };
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    await getSql()`insert into organizers (id, name, email, phone, password_hash) values (${user.id}, ${user.name}, ${user.email}, ${user.phone}, ${input.passwordHash})`;
    return user;
  }
  memory.organizers.push({ ...user, passwordHash: input.passwordHash });
  return user;
}

export async function getApprovedEvents(): Promise<EventItem[]> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()`select * from events where status = 'APPROVED' order by created_at desc`;
    return rows.map(toEvent);
  }
  return memory.events.filter((e) => (e.status || "APPROVED") === "APPROVED");
}

export async function getAllEvents(): Promise<EventItem[]> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()`select * from events order by created_at desc`;
    return rows.map(toEvent);
  }
  return [...memory.events];
}

export async function getEventsByOrganizer(organizerId: string): Promise<EventItem[]> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()`select * from events where organizer_id = ${organizerId} order by created_at desc`;
    return rows.map(toEvent);
  }
  return memory.events.filter((e) => e.organizerId === organizerId);
}

export async function addEvent(event: EventItem): Promise<void> {
  const status: EventStatus = event.status || "PENDING";
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();
    await db`insert into events (id, title, event_date, event_location, poster_url, description, status, organizer_id, organizer_name, categories) values (${event.id}, ${event.title}, ${event.date}, ${event.location}, ${event.posterUrl}, ${event.description}, ${status}, ${event.organizerId || null}, ${event.organizerName || null}, ${db.json(event.categories)})`;
    return;
  }
  memory.events = [{ ...event, status }, ...memory.events];
}

export async function updateEventStatus(id: string, status: EventStatus): Promise<EventItem | null> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()`update events set status = ${status} where id = ${id} returning *`;
    return rows.length > 0 ? toEvent(rows[0]) : null;
  }
  const idx = memory.events.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  memory.events[idx] = { ...memory.events[idx], status };
  return memory.events[idx];
}

export async function deleteEvent(id: string): Promise<boolean> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()`delete from events where id = ${id} returning id`;
    return rows.length > 0;
  }
  const len = memory.events.length;
  memory.events = memory.events.filter((e) => e.id !== id);
  return memory.events.length < len;
}

export async function createTicket(ticket: IssuedTicket): Promise<void> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    await getSql()`insert into tickets (ticket_number, event_id, event_title, event_date, event_location, category, price, buyer_name, buyer_phone, payment_method, status, created_at) values (${ticket.ticketNumber}, ${ticket.eventId}, ${ticket.eventTitle}, ${ticket.eventDate}, ${ticket.eventLocation}, ${ticket.category}, ${ticket.price}, ${ticket.buyerName}, ${ticket.buyerPhone}, ${ticket.paymentMethod}, ${ticket.status}, ${ticket.createdAt})`;
    return;
  }
  memory.tickets[ticket.ticketNumber] = ticket;
}

export async function markTicketUsed(ticketNumber: string) {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const db = getSql();
    const updated = await db`update tickets set status = 'USED', used_at = now() where ticket_number = ${ticketNumber} and status = 'VALID' returning *`;
    if (updated.length > 0) return { status: "ok" as const, ticket: toTicket(updated[0]) };
    const existing = await db`select * from tickets where ticket_number = ${ticketNumber} limit 1`;
    if (existing.length === 0) return { status: "not_found" as const };
    return { status: "already_used" as const, ticket: toTicket(existing[0]) };
  }
  const t = memory.tickets[ticketNumber];
  if (!t) return { status: "not_found" as const };
  if (t.status === "USED") return { status: "already_used" as const, ticket: t };
  const used = { ...t, status: "USED" as const, usedAt: new Date().toISOString() };
  memory.tickets[ticketNumber] = used;
  return { status: "ok" as const, ticket: used };
}

export async function listTickets(): Promise<IssuedTicket[]> {
  if (isPersistentStorageConfigured()) {
    await ensureSchema();
    const rows = await getSql()`select * from tickets order by created_at desc`;
    return rows.map(toTicket);
  }
  return Object.values(memory.tickets);
}
