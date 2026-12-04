"use client";

import React, { useState } from "react";
import { ShieldAlert, ShieldCheck, PlusCircle, ArrowLeft } from "lucide-react";
import { EventItem, initialEvents } from "@/lib/store";

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState<{
    valid: boolean;
    message: string;
    buyerName?: string;
    category?: string;
  } | null>(null);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [description, setDescription] = useState("");
  const [priceStandard, setPriceStandard] = useState(10000);
  const [pricePremium, setPricePremium] = useState(25000);
  const [priceVip, setPriceVip] = useState(50000);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === "2026") {
      setAuthenticated(true);
    } else {
      alert("Code PIN incorrect (Code par défaut : 2026)");
    }
  };

  const handleVerifyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const newEvt: EventItem = {
      id: `evt-${Date.now()}`,
      title,
      date,
      location,
      posterUrl:
        posterUrl ||
        "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80",
      description,
      categories: [
        {
          id: "STANDARD",
          name: "Standard",
          price: Number(priceStandard),
          description: "Accès zone générale",
        },
        {
          id: "PREMIUM",
          name: "Premium",
          price: Number(pricePremium),
          description: "Placement privilégié + 1 consommation",
        },
        {
          id: "VIP",
          name: "VIP",
          price: Number(priceVip),
          description: "Carré Or, accueil dédié & service table",
        },
      ],
    };

    const existing = JSON.parse(
      localStorage.getItem("nc_events") || JSON.stringify(initialEvents)
    );
    const updated = [newEvt, ...existing];
    localStorage.setItem("nc_events", JSON.stringify(updated));
    alert("Événement publié ! Il est maintenant en tête sur votre lien principal.");
    setTitle("");
    setDate("");
    setLocation("");
    setPosterUrl("");
    setDescription("");
  };

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto min-h-screen flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full bg-[#272C31] p-6 rounded-3xl border border-white/10 space-y-4 shadow-2xl"
        >
          <h1 className="text-xl font-black text-center">
            Administration <span className="text-[#19B5D8]">Nouvelle Com</span>
          </h1>
          <input
            type="password"
            placeholder="Code PIN (Démo : 2026)"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[#1E2226] border border-white/15 text-center tracking-widest"
          />
          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-[#19B5D8] text-[#1E2226] font-black"
          >
            Accéder
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] p-4 space-y-6">
      <a
        href="/"
        className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" /> Retour au site public
      </a>

      <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-4">
        <h2 className="font-black text-base text-[#19B5D8]">
          1. Contrôle des Tickets (Jour J)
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
            VÉRIFIER L&apos;AUTHENTICITÉ
          </button>
        </form>

        {scanResult && (
          <div
            className={`p-4 rounded-2xl border ${
              scanResult.valid
                ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                : "bg-red-500/20 border-red-500 text-red-300"
            }`}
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
      </section>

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
    </div>
  );
}
