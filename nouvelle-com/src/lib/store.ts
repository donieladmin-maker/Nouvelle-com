export interface TicketCategory {
  id: "STANDARD" | "PREMIUM" | "VIP";
  name: string;
  price: number;
  description: string;
}

export interface EventItem {
  id: string;
  title: string;
  date: string;
  location: string;
  posterUrl: string;
  description: string;
  categories: TicketCategory[];
}

export interface IssuedTicket {
  ticketNumber: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  category: "STANDARD" | "PREMIUM" | "VIP";
  price: number;
  buyerName: string;
  buyerPhone: string;
  paymentMethod: string;
  status: "VALID" | "USED";
  createdAt: string;
  usedAt?: string;
}

export const initialEvents: EventItem[] = [
  {
    id: "evt-abidjan-2026",
    title: "CONCERT LIVE ABIDJAN 2026",
    date: "Samedi 19 Décembre 2026 • 20h00",
    location: "Esplanade du Palais de la Culture, Abidjan",
    posterUrl:
      "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1000&q=80",
    description:
      "Une soirée exceptionnelle signée Nouvelle Com avec artistes invités, scénographie immersive, son & lumière haute définition et espace VIP privilégié.",
    categories: [
      {
        id: "STANDARD",
        name: "Standard",
        price: 10000,
        description: "Accès zone générale",
      },
      {
        id: "PREMIUM",
        name: "Premium",
        price: 25000,
        description: "Placement privilégié + 1 consommation offerte",
      },
      {
        id: "VIP",
        name: "VIP",
        price: 50000,
        description: "Carré Or, accueil dédié & service table",
      },
    ],
  },
];

const globalStore = globalThis as unknown as {
  ticketsDB?: Map<string, IssuedTicket>;
  eventsDB?: EventItem[];
};

if (!globalStore.ticketsDB) {
  globalStore.ticketsDB = new Map<string, IssuedTicket>();
}
if (!globalStore.eventsDB) {
  globalStore.eventsDB = [...initialEvents];
}

export const ticketsDB = globalStore.ticketsDB;
export const eventsDB = globalStore.eventsDB;
