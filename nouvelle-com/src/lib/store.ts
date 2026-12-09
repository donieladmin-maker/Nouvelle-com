export type EventStatus = "PENDING" | "APPROVED" | "REJECTED";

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
  status: EventStatus;
  organizerId?: string | null;
  organizerName?: string | null;
  createdAt?: string;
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

export interface OrganizerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

export const defaultCategories: TicketCategory[] = [
  { id: "STANDARD", name: "Standard", price: 10000, description: "Accès zone générale" },
  { id: "PREMIUM", name: "Premium", price: 25000, description: "Placement privilégié + 1 consommation offerte" },
  { id: "VIP", name: "VIP", price: 50000, description: "Carré Or, accueil dédié & service table" },
];

export const initialEvents: EventItem[] = [
  {
    id: "evt-abidjan-2026",
    title: "CONCERT LIVE ABIDJAN 2026",
    date: "Samedi 19 Décembre 2026 • 20h00",
    location: "Esplanade du Palais de la Culture, Abidjan",
    posterUrl: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1000&q=80",
    description: "Une soirée exceptionnelle signée Nouvelle Com avec artistes invités, scénographie immersive, son & lumière haute définition et espace VIP privilégié.",
    status: "APPROVED",
    organizerName: "Nouvelle Com Officiel",
    categories: defaultCategories,
  },
  {
    id: "evt-gala-prestiges-2026",
    title: "DÎNER GALA DES PRESTIGES",
    date: "Samedi 26 Décembre 2026 • 20h30",
    location: "Sofitel Hôtel Ivoire, Cocody, Abidjan",
    posterUrl: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1000&q=80",
    description: "Soirée de prestige, dîner gastronomique, live acoustique et networking VIP dans un cadre raffiné.",
    status: "APPROVED",
    organizerName: "Nouvelle Com Officiel",
    categories: [
      { id: "STANDARD", name: "Standard", price: 20000, description: "Accès soirée & cocktail d'accueil" },
      { id: "PREMIUM", name: "Premium", price: 45000, description: "Dîner assis + placement privilégié" },
      { id: "VIP", name: "VIP", price: 100000, description: "Table d'honneur, champagne & accueil dédié" },
    ],
  },
];