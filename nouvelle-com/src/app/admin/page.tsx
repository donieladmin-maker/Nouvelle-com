"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck, PlusCircle, ArrowLeft } from "lucide-react";
import { EventItem, initialEvents } from "@/lib/store";

export default function AdminPage() {
  // Le middleware redirige vers /connexion si non authentifié
  // Donc si on est ici, on est connecté
  
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState<
    { valid: boolean; message: string; buyerName?: string; category?: string } | null
  >(null);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [description, setDescription] = useState("");
  const [priceStandard, setPriceStandard] = useState(10000);
  const [pricePremium, setPricePremium] = useState(25000);
  const [priceVip, setPriceVip] = useState(50000);

  // Le middleware a déjà validé l'authentification
  // Donc on peut afficher l'interface admin directement

  const handleLogin = () => {
    // Avec BetterAuth, la session est déjà gérée via le cookie
    // On marque simplement l'authentification comme validée
    setAuthenticated(true);
  };

  const handleVerifyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Appel API verification avec BetterAuth utilisateur
    const res = await fetch("/api/tickets/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketNumber: scanInput }),
    });
    const data = await res.json();
    if (res.ok && data.valid) {
      setScanResult({
        valid: true,
        message: data.message,
        buyerName: data.ticket.buyerName,
        category: data.ticket.category,
      });
    } else {
      setScanResult({
        valid: false,
        message: data.reason || "Ticket invalide",
        buyerName: data.ticket?.buyerName,
        category: data.ticket?.category,
      });
    }
    setScanInput("");
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        date,
        location,
        posterUrl,
        description,
        prices: { standard: priceStandard, premium: pricePremium, vip: priceVip },
      }),
    });
    const data = await res.json();
    if (res.ok && data.event) {
      alert("Événement publié ! Il est maintenant en tête sur votre lien principal.");
      setTitle("");
      setDate("");
      setLocation("");
      setPosterUrl("");
      setDescription("");
    } else {
      alert(data.error || "Erreur lors de la publication de l'événement.");
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] p-4 space-y-6">
      <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-4">
        <h2 className="font-black text-base text-[#19B5D8] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" /> 1. Contrôle des Tickets (Jour J)
        </h2>
        <form onSubmit={handleVerifyTicket} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Scannez ou entrez N° (ex: NC-2026-VIP-...)"
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            className="w-full px-3.5 py-3 rounded-xl bg-[#1E2226] border border-white/15 font-mono text-sm uppercase"
          />
          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-[#F59E0B] text-[#1E2226] font-black text-sm"
          >
            VÉRIFIER L'AUTHENTICITÉ
          </button>
        </form>

        {scanResult && (
          <div
            className={`p-4 rounded-2xl border ${scanResult.valid ? "bg-emerald-500/20 border-emerald-500 text-emerald-300" : "bg-red-500/20 border-red-500 text-red-300"}`}
          >
            <div className="flex items-center gap-2 font-black text-sm">
              {scanResult.valid ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <ShieldAlert className="w-5 h-5" />
              )}
              {scanResult.message}
            </div>
            {scanResult.buyerName && (
              <p className="text-xs mt-1 text-white">
                Titulaire : <strong>{scanResult.buyerName}</strong> ({scanResult.category})
              </p>
            )}
          </div>
        )}

        <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-4">
          <h2 className="font-black text-base text-[#F59E0B] flex items-center gap-2">
            <PlusCircle className="w-5 h-5" /> 2. Publier un nouvel événement
          </h2>
          <form onSubmit={handleAddEvent} className="space-y-3 text-sm">
            <input
              type="text"
              required
              placeholder="Nom de l'événement"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1E2226] border border-white/15"
            />
            <input
              type="text"
              required
              placeholder="Date & Heure (ex: Sam. 26 Déc. 2026 • 21h)"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1E2226] border border-white/15"
            />
            <input
              type="text"
              required
              placeholder="Lieu (ex: Sofitel Hôtel Ivoire)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1E2226] border border-white/15"
            />
            <input
              type="url"
              placeholder="Lien URL de l'affiche HD"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1E2226] border border-white/15"
            />
            <textarea
              required
              rows={3}
              placeholder="Détails et programme de l'événement"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1E2226] border border-white/15"
            />

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div>
                <label className="text-[11px] text-gray-400">Standard (F)</label>
                <input
                  type="number"
                  value={priceStandard}
                  onChange={(e) => setPriceStandard(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg bg-[#1E2226] border border-white/15"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-400">Premium (F)</label>
                <input
                  type="number"
                  value={pricePremium}
                  onChange={(e) => setPricePremium(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg bg-[#1E2226] border border-white/15"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-400">VIP (F)</label>
                <input
                  type="number"
                  value={priceVip}
                  onChange={(e) => setPriceVip(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg bg-[#1E2226] border border-white/15"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#19B5D8] text-[#1E2226] font-black"
            >
              METTRE À JOUR LE SITE
            </button>
          </form>
        </section>
      </section>
    </div>
  );
}