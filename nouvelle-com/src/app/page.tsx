"use client";

import React, { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Calendar,
  MapPin,
  Ticket,
  Download,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  ArrowLeft,
  Crown,
  Star,
} from "lucide-react";
import { EventItem, initialEvents, IssuedTicket } from "@/lib/store";

export default function HomePage() {
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [selectedEvent, setSelectedEvent] = useState<EventItem>(initialEvents[0]);
  const [selectedCategory, setSelectedCategory] = useState<"STANDARD" | "PREMIUM" | "VIP">("VIP");
  const [step, setStep] = useState<"BROWSE" | "CHECKOUT" | "TICKET">("BROWSE");

  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Wave");
  const [loading, setLoading] = useState(false);
  const [issuedTicket, setIssuedTicket] = useState<IssuedTicket | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/events", { cache: "no-store" });
        const data = await res.json();
        if (Array.isArray(data?.events) && data.events.length > 0) {
          setEvents(data.events);
          setSelectedEvent(data.events[0]);
        }
      } catch {
        // En cas d'échec réseau, on garde initialEvents.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentCatObj =
    selectedEvent.categories.find((c) => c.id === selectedCategory) ||
    selectedEvent.categories[0];

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEvent.id,
          eventTitle: selectedEvent.title,
          eventDate: selectedEvent.date,
          eventLocation: selectedEvent.location,
          category: currentCatObj.id,
          price: currentCatObj.price,
          buyerName,
          buyerPhone,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ticket) {
        setIssuedTicket(data.ticket);
        setStep("TICKET");
      } else {
        alert(data.error || "Erreur lors du paiement.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTicket = () => {
    if (!issuedTicket) return;
    const svg = document.getElementById("ticket-qr-svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 1120;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fond anthracite premium
    ctx.fillStyle = "#1E2226";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Cadre lumineux Cyan / Or
    ctx.strokeStyle = issuedTicket.category === "VIP" ? "#F59E0B" : "#19B5D8";
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    // En-tête Nouvelle Com
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NOUVELLE COM", canvas.width / 2, 105);

    ctx.fillStyle = "#19B5D8";
    ctx.font = "bold 19px sans-serif";
    ctx.fillText("PASS OFFICIEL NUMÉROTÉ", canvas.width / 2, 142);

    // Badge Catégorie
    ctx.fillStyle = issuedTicket.category === "VIP" ? "#F59E0B" : "#19B5D8";
    ctx.fillRect(170, 180, 420, 66);
    ctx.fillStyle = "#1E2226";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(`ACCÈS ${issuedTicket.category}`, canvas.width / 2, 224);

    // Titre & Infos
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(issuedTicket.eventTitle, canvas.width / 2, 315);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = "22px sans-serif";
    ctx.fillText(issuedTicket.eventDate, canvas.width / 2, 365);
    ctx.fillText(issuedTicket.eventLocation, canvas.width / 2, 405);

    // Ligne pointillée de coupon
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, 450);
    ctx.lineTo(canvas.width - 60, 450);
    ctx.stroke();
    ctx.setLineDash([]);

    // Numéro & Titulaire
    ctx.fillStyle = "#F59E0B";
    ctx.font = "bold 25px monospace";
    ctx.fillText(issuedTicket.ticketNumber, canvas.width / 2, 505);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "22px sans-serif";
    ctx.fillText(`Titulaire : ${issuedTicket.buyerName}`, canvas.width / 2, 548);

    ctx.fillStyle = "#22C55E";
    ctx.font = "bold 23px sans-serif";
    ctx.fillText(
      `STATUT : PAYÉ (${issuedTicket.price.toLocaleString()} FCFA)`,
      canvas.width / 2,
      592
    );

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(225, 635, 310, 310);
      ctx.drawImage(qrImg, 240, 650, 280, 280);

      ctx.fillStyle = "#94A3B8";
      ctx.font = "18px sans-serif";
      ctx.fillText(
        "Présentez ce QR code à l'entrée (usage unique)",
        canvas.width / 2,
        1010
      );

      const link = document.createElement("a");
      link.download = `${issuedTicket.ticketNumber}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    qrImg.src =
      "data:image/svg+xml;base64," +
      btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col bg-[#1E2226] shadow-2xl border-x border-white/5">
      {/* Header fixe avec le logo Nouvelle Com */}
      <header className="sticky top-0 z-20 bg-[#1E2226]/95 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div
          onClick={() => setStep("BROWSE")}
          className="flex items-center gap-3 cursor-pointer"
        >
          <img
            src="/logo.jpg"
            alt="Nouvelle Com"
            className="h-11 w-11 rounded-lg object-cover border border-white/10"
          />
          <div>
            <span className="font-extrabold tracking-wide text-lg text-white block leading-none">
              NOUVELLE <span className="text-[#19B5D8]">COM</span>
            </span>
            <span className="text-[10px] uppercase tracking-widest text-gray-400">
              Billetterie Officielle
            </span>
          </div>
        </div>
        <a
          href="/admin"
          className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition"
        >
          Espace Pro
        </a>
      </header>

      {/* ÉTAPE 1 : MUR DES ÉVÉNEMENTS */}
      {step === "BROWSE" && (
        <main className="p-4 space-y-6 flex-1">
          <div className="rounded-3xl overflow-hidden bg-[#272C31] border border-white/10 shadow-xl">
            <div className="relative h-72 w-full">
              <img
                src={selectedEvent.posterUrl}
                alt={selectedEvent.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#272C31] via-[#272C31]/40 to-transparent" />
              <span className="absolute top-3 left-3 bg-[#19B5D8] text-[#1E2226] text-xs font-extrabold px-3 py-1 rounded-full shadow">
                ÉVÉNEMENT À LA UNE
              </span>
            </div>

            <div className="p-5 -mt-12 relative">
              <h1 className="text-2xl font-black text-white leading-tight tracking-tight">
                {selectedEvent.title}
              </h1>

              <div className="mt-3 space-y-1.5 text-sm text-gray-300">
                <p className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  {selectedEvent.date}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#19B5D8] shrink-0" />
                  {selectedEvent.location}
                </p>
              </div>

              <p className="mt-4 text-sm text-gray-300 leading-relaxed">
                {selectedEvent.description}
              </p>

              {/* Sélection rapide des 3 catégories comme sur la maquette */}
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                  Choisissez votre accès
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {selectedEvent.categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setStep("CHECKOUT");
                      }}
                      className={`p-3 rounded-2xl border text-center transition hover:scale-[1.02] ${
                        cat.id === "VIP"
                          ? "border-[#F59E0B] bg-gradient-to-b from-[#F59E0B]/20 to-[#F59E0B]/5"
                          : cat.id === "PREMIUM"
                          ? "border-[#19B5D8] bg-gradient-to-b from-[#19B5D8]/20 to-[#19B5D8]/5"
                          : "border-white/15 bg-white/5"
                      }`}
                    >
                      <div className="text-xs font-extrabold uppercase text-white">
                        {cat.name}
                      </div>
                      <div
                        className={`text-xs font-black mt-1 ${
                          cat.id === "VIP"
                            ? "text-[#F59E0B]"
                            : cat.id === "PREMIUM"
                            ? "text-[#19B5D8]"
                            : "text-gray-200"
                        }`}
                      >
                        {cat.price.toLocaleString()} F
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setStep("CHECKOUT")}
                className="mt-5 w-full py-4 rounded-2xl bg-gradient-to-r from-[#F59E0B] to-amber-500 text-[#1E2226] font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:brightness-110 transition"
              >
                <Ticket className="w-5 h-5" />
                ACHETER MON TICKET
              </button>
            </div>
          </div>

          {events.length > 1 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                Autres événements programmés
              </h2>
              <div className="space-y-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className={`p-3 rounded-2xl bg-[#272C31] border flex items-center gap-3 cursor-pointer transition ${
                      ev.id === selectedEvent.id
                        ? "border-[#19B5D8]"
                        : "border-white/10 hover:border-white/25"
                    }`}
                  >
                    <img
                      src={ev.posterUrl}
                      alt={ev.title}
                      className="w-16 h-16 rounded-xl object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm truncate">{ev.title}</h3>
                      <p className="text-xs text-gray-400 mt-0.5">{ev.date}</p>
                      <p className="text-xs text-[#19B5D8] mt-0.5 truncate">
                        {ev.location}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      )}

      {/* ÉTAPE 2 : CHOIX DE LA PLACE & PAIEMENT */}
      {step === "CHECKOUT" && (
        <main className="p-4 space-y-5 flex-1">
          <button
            onClick={() => setStep("BROWSE")}
            className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Retour à l&apos;événement
          </button>

          <div>
            <h2 className="text-xl font-black">Sélectionnez votre place</h2>
            <p className="text-xs text-gray-400 mt-0.5">{selectedEvent.title}</p>
          </div>

          <div className="space-y-3">
            {selectedEvent.categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition ${
                    active
                      ? cat.id === "VIP"
                        ? "border-[#F59E0B] bg-[#F59E0B]/15"
                        : "border-[#19B5D8] bg-[#19B5D8]/15"
                      : "border-white/10 bg-[#272C31]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base flex items-center gap-2">
                      {cat.id === "VIP" && (
                        <Crown className="w-4 h-4 text-[#F59E0B]" />
                      )}
                      {cat.id === "PREMIUM" && (
                        <Star className="w-4 h-4 text-[#19B5D8]" />
                      )}
                      {cat.name.toUpperCase()}
                    </span>
                    <span className="font-black text-lg text-[#F59E0B]">
                      {cat.price.toLocaleString()} FCFA
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 mt-1">{cat.description}</p>
                </div>
              );
            })}
          </div>

          <form onSubmit={handlePurchase} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Nom et Prénom (inscrits sur votre pass)
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Kouassi Jean-Marc"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-[#272C31] border border-white/15 text-sm focus:outline-none focus:border-[#19B5D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Numéro WhatsApp / Téléphone
              </label>
              <input
                type="tel"
                required
                placeholder="Ex: 07 00 00 00 00"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-[#272C31] border border-white/15 text-sm focus:outline-none focus:border-[#19B5D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Moyen de paiement Mobile Money / Carte
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["Wave", "Orange Money", "MTN / Carte"].map((method) => (
                  <button
                    type="button"
                    key={method}
                    onClick={() => setPaymentMethod(method)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                      paymentMethod === method
                        ? "border-[#19B5D8] bg-[#19B5D8]/20 text-white"
                        : "border-white/10 bg-[#272C31] text-gray-400"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#19B5D8] to-cyan-500 text-[#1E2226] font-black text-base shadow-lg shadow-cyan-500/20 hover:brightness-110 transition disabled:opacity-50"
            >
              {loading
                ? "Création de votre pass sécurisé..."
                : `PAYER ${currentCatObj.price.toLocaleString()} FCFA`}
            </button>
          </form>
        </main>
      )}

      {/* ÉTAPE 3 : COUPON / PASS OFFICIEL TÉLÉCHARGEABLE */}
      {step === "TICKET" && issuedTicket && (
        <main className="p-4 space-y-5 flex-1 flex flex-col items-center">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
            <CheckCircle2 className="w-5 h-5" />
            Paiement validé • Pass officiel généré
          </div>

          <div className="w-full rounded-3xl bg-gradient-to-b from-[#272C31] to-[#1E2226] border-2 border-[#F59E0B] p-6 text-center shadow-2xl relative overflow-hidden">
            <div className="flex justify-center mb-3">
              <img
                src="/logo.jpg"
                alt="Nouvelle Com"
                className="h-12 w-12 rounded-xl object-cover border border-white/15"
              />
            </div>

            <p className="text-[11px] font-bold tracking-[0.2em] text-[#19B5D8]">
              NOUVELLE COM — PASS OFFICIEL
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-gradient-to-r from-[#F59E0B] to-amber-400 text-[#1E2226] font-black text-sm shadow">
              <Sparkles className="w-4 h-4" />
              ACCÈS {issuedTicket.category}
            </div>

            <h2 className="mt-4 text-xl font-black text-white">
              {issuedTicket.eventTitle}
            </h2>
            <p className="text-xs text-gray-300 mt-1">{issuedTicket.eventDate}</p>
            <p className="text-xs text-gray-400">{issuedTicket.eventLocation}</p>

            <div className="my-5 border-t border-dashed border-white/20" />

            <div className="space-y-1 text-sm">
              <p className="text-gray-400 text-[11px] uppercase tracking-wider">
                Titulaire du pass
              </p>
              <p className="font-bold text-base text-white">
                {issuedTicket.buyerName}
              </p>
              <p className="font-mono text-xs text-[#F59E0B] pt-1">
                N° {issuedTicket.ticketNumber}
              </p>
              <span className="inline-block mt-1.5 px-3.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-extrabold">
                PAYÉ • {issuedTicket.price.toLocaleString()} FCFA
              </span>
            </div>

            <div className="mt-5 flex justify-center">
              <div className="p-3 bg-white rounded-2xl shadow-inner">
                <QRCodeSVG
                  id="ticket-qr-svg"
                  value={issuedTicket.ticketNumber}
                  size={175}
                  level="H"
                />
              </div>
            </div>

            <p className="mt-3 text-[11px] text-gray-400 flex items-center justify-center gap-1">
              <ShieldCheck className="w-4 h-4 text-[#19B5D8]" />
              QR code à usage unique — Toute copie sera bloquée à l&apos;entrée
            </p>
          </div>

          <button
            onClick={handleDownloadTicket}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#F59E0B] to-amber-500 text-[#1E2226] font-black flex items-center justify-center gap-2 shadow-lg hover:brightness-110 transition"
          >
            <Download className="w-5 h-5" />
            TÉLÉCHARGER MON COUPON (PNG)
          </button>

          <button
            onClick={() => setStep("BROWSE")}
            className="text-xs text-gray-400 underline"
          >
            Retourner à l&apos;accueil
          </button>
        </main>
      )}
    </div>
  );
}
