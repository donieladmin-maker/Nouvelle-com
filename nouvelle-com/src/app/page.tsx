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
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Users,
} from "lucide-react";
import { EventItem, initialEvents, IssuedTicket } from "@/lib/store";

export default function HomePage() {
  const [darkMode, setDarkMode] = useState(true);
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [activeIndex, setActiveIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<"STANDARD" | "PREMIUM" | "VIP">("VIP");
  const [step, setStep] = useState<"BROWSE" | "CHECKOUT" | "TICKET">("BROWSE");
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Wave");
  const [loading, setLoading] = useState(false);
  const [issuedTicket, setIssuedTicket] = useState<IssuedTicket | null>(null);

  useEffect(() => {
    if (localStorage.getItem("nc_theme") === "day") setDarkMode(false);
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/events", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled && Array.isArray(data?.events) && data.events.length > 0) {
          setEvents(data.events);
          setActiveIndex(0);
        }
      } catch { }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("nc_theme", next ? "night" : "day");
      return next;
    });
  };

  const selectedEvent = events[activeIndex] || events[0] || initialEvents[0];
  const prevSlide = () => {
    if (events.length > 1) setActiveIndex((p) => (p - 1 + events.length) % events.length);
  };
  const nextSlide = () => {
    if (events.length > 1) setActiveIndex((p) => (p + 1) % events.length);
  };
  const handleTouchStart = (e: React.TouchEvent) => setTouchStartX(e.touches[0].clientX);
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      diff > 0 ? nextSlide() : prevSlide();
    }
    setTouchStartX(null);
  };

  const currentCatObj =
    selectedEvent.categories.find((c) => c.id === selectedCategory) || selectedEvent.categories[0];

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEvent.id,
          category: currentCatObj.id,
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
        alert(data.error || "Erreur lors de l'achat.");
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

    ctx.fillStyle = darkMode ? "#1E2226" : "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = issuedTicket.category === "VIP" ? "#F59E0B" : "#19B5D8";
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    ctx.fillStyle = darkMode ? "#FFFFFF" : "#1E2226";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NOUVELLE COM", canvas.width / 2, 105);

    ctx.fillStyle = "#19B5D8";
    ctx.font = "bold 19px sans-serif";
    ctx.fillText("PASS OFFICIEL NUMÉROTÉ", canvas.width / 2, 142);

    ctx.fillStyle = issuedTicket.category === "VIP" ? "#F59E0B" : "#19B5D8";
    ctx.fillRect(170, 180, 420, 66);
    ctx.fillStyle = "#1E2226";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(`ACCÈS ${issuedTicket.category}`, canvas.width / 2, 224);

    ctx.fillStyle = darkMode ? "#FFFFFF" : "#1E2226";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(issuedTicket.eventTitle, canvas.width / 2, 315);

    ctx.fillStyle = darkMode ? "#CBD5E1" : "#475569";
    ctx.font = "22px sans-serif";
    ctx.fillText(issuedTicket.eventDate, canvas.width / 2, 365);
    ctx.fillText(issuedTicket.eventLocation, canvas.width / 2, 405);

    ctx.fillStyle = "#F59E0B";
    ctx.font = "bold 25px monospace";
    ctx.fillText(issuedTicket.ticketNumber, canvas.width / 2, 505);

    ctx.fillStyle = darkMode ? "#FFFFFF" : "#1E2226";
    ctx.font = "22px sans-serif";
    ctx.fillText(`Titulaire : ${issuedTicket.buyerName}`, canvas.width / 2, 548);

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(225, 635, 310, 310);
      ctx.drawImage(qrImg, 240, 650, 280, 280);
      const link = document.createElement("a");
      link.download = `${issuedTicket.ticketNumber}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    qrImg.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const shellBg = darkMode
    ? "bg-[#1E2226] text-white border-white/10"
    : "bg-[#F8FAFC] text-[#1E2226] border-slate-200";
  const headerBg = darkMode
    ? "bg-[#1E2226]/95 border-white/10"
    : "bg-white/95 border-slate-200";
  const cardBg = darkMode
    ? "bg-[#272C31] border-white/10 text-white"
    : "bg-white border-slate-200 text-[#1E2226]";
  const mutedText = darkMode ? "text-gray-300" : "text-slate-600";
  const subtleText = darkMode ? "text-gray-400" : "text-slate-500";
  const inputBg = darkMode
    ? "bg-[#1E2226] border-white/15 text-white placeholder-gray-500"
    : "bg-slate-50 border-slate-300 text-[#1E2226] placeholder-slate-400";

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${darkMode ? "bg-[#14171A]" : "bg-slate-200/70"
        }`}
    >
      <div className={`max-w-md mx-auto min-h-screen flex flex-col shadow-2xl border-x ${shellBg}`}>
        <header
          className={`sticky top-0 z-20 backdrop-blur-md border-b px-3.5 py-3 flex items-center justify-between ${headerBg}`}
        >
          <div
            onClick={() => setStep("BROWSE")}
            className="flex items-center gap-2.5 cursor-pointer min-w-0"
          >
            <img
              src="/logo.jpg"
              alt="Nouvelle Com"
              className="h-10 w-10 rounded-xl object-cover border border-[#19B5D8]/40 shrink-0"
            />
            <div className="truncate">
              <span className="font-black tracking-wide text-base block leading-none">
                NOUVELLE <span className="text-[#19B5D8]">COM</span>
              </span>
              <span className={`text-[10px] uppercase tracking-widest ${subtleText}`}>
                Billetterie Officielle
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Basculer thème"
              className={`p-2 rounded-full border transition ${darkMode
                  ? "bg-white/5 hover:bg-white/10 border-white/15 text-[#F59E0B]"
                  : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <a
              href="/organisateur"
              className={`text-xs font-bold px-3 py-1.5 rounded-full border flex items-center gap-1 transition ${darkMode
                  ? "bg-white/5 hover:bg-white/10 text-gray-200 border-white/15"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
                }`}
            >
              <Users className="w-3.5 h-3.5 text-[#19B5D8]" />
              Organisateur
            </a>
          </div>
        </header>

        {step === "BROWSE" && (
          <main className="p-4 space-y-6 flex-1">
            <section
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={`rounded-3xl overflow-hidden border shadow-xl ${cardBg}`}
            >
              <div className="relative h-72 w-full select-none">
                <img
                  src={selectedEvent.posterUrl}
                  alt={selectedEvent.title}
                  className="w-full h-full object-cover"
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-t ${darkMode
                      ? "from-[#272C31] via-[#272C31]/35 to-transparent"
                      : "from-white via-white/30 to-transparent"
                    }`}
                />
                <span className="absolute top-3 left-3 bg-[#19B5D8] text-[#1E2226] text-xs font-extrabold px-3 py-1 rounded-full shadow">
                  {events.length > 1
                    ? `ÉVÉNEMENT ${activeIndex + 1}/${events.length}`
                    : "ÉVÉNEMENT À LA UNE"}
                </span>
                {events.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prevSlide}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/55 hover:bg-black/75 text-white"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/55 hover:bg-black/75 text-white"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {events.length > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  {events.map((ev, idx) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2 rounded-full transition-all ${idx === activeIndex
                          ? "w-6 bg-[#F59E0B]"
                          : darkMode
                            ? "w-2 bg-white/25"
                            : "w-2 bg-slate-300"
                        }`}
                    />
                  ))}
                </div>
              )}

              <div className="p-5 pt-3">
                <h1 className="text-2xl font-black leading-tight tracking-tight">
                  {selectedEvent.title}
                </h1>
                <div className={`mt-3 space-y-1.5 text-sm ${mutedText}`}>
                  <p className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    {selectedEvent.date}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#19B5D8] shrink-0" />
                    {selectedEvent.location}
                  </p>
                </div>
                <p className={`mt-3.5 text-sm leading-relaxed ${mutedText}`}>
                  {selectedEvent.description}
                </p>

                <div className="mt-5">
                  <p className={`text-xs font-bold uppercase tracking-wider mb-2.5 ${subtleText}`}>
                    Choisissez votre place
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {selectedEvent.categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setStep("CHECKOUT");
                        }}
                        className={`p-3 rounded-2xl border text-center transition hover:scale-[1.02] ${cat.id === "VIP"
                            ? "border-[#F59E0B] bg-[#F59E0B]/15"
                            : cat.id === "PREMIUM"
                              ? "border-[#19B5D8] bg-[#19B5D8]/15"
                              : darkMode
                                ? "border-white/15 bg-white/5"
                                : "border-slate-300 bg-slate-50"
                          }`}
                      >
                        <div className="text-xs font-extrabold uppercase">{cat.name}</div>
                        <div
                          className={`text-xs font-black mt-1 ${cat.id === "VIP"
                              ? "text-[#F59E0B]"
                              : cat.id === "PREMIUM"
                                ? "text-[#19B5D8]"
                                : mutedText
                            }`}
                        >
                          {cat.price.toLocaleString()} F
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep("CHECKOUT")}
                  className="mt-5 w-full py-4 rounded-2xl bg-gradient-to-r from-[#F59E0B] to-amber-500 text-[#1E2226] font-black text-base flex items-center justify-center gap-2 shadow-lg"
                >
                  <Ticket className="w-5 h-5" /> ACHETER MON TICKET
                </button>
              </div>
            </section>
          </main>
        )}

        {step === "CHECKOUT" && (
          <main className="p-4 space-y-5 flex-1">
            <button
              type="button"
              onClick={() => setStep("BROWSE")}
              className={`flex items-center gap-1.5 text-sm font-semibold ${mutedText}`}
            >
              <ArrowLeft className="w-4 h-4" /> Retour aux événements
            </button>
            <div>
              <h2 className="text-xl font-black">Sélectionnez votre place</h2>
              <p className={`text-xs mt-0.5 ${subtleText}`}>
                {selectedEvent.title} — {selectedEvent.date}
              </p>
            </div>
            <div className="space-y-3">
              {selectedEvent.categories.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition ${cardBg} ${selectedCategory === cat.id
                      ? cat.id === "VIP"
                        ? "border-[#F59E0B] bg-[#F59E0B]/15"
                        : "border-[#19B5D8] bg-[#19B5D8]/15"
                      : ""
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base flex items-center gap-2">
                      {cat.id === "VIP" && <Crown className="w-4 h-4 text-[#F59E0B]" />}
                      {cat.id === "PREMIUM" && <Star className="w-4 h-4 text-[#19B5D8]" />}
                      {cat.name.toUpperCase()}
                    </span>
                    <span className="font-black text-lg text-[#F59E0B]">
                      {cat.price.toLocaleString()} FCFA
                    </span>
                  </div>
                  <p className={`text-xs mt-1 ${mutedText}`}>{cat.description}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handlePurchase} className="space-y-4 pt-2">
              <input
                type="text"
                required
                placeholder="Nom et Prénom (inscrits sur le coupon)"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-xl border text-sm ${inputBg}`}
              />
              <input
                type="tel"
                required
                placeholder="Numéro WhatsApp / Téléphone"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className={`w-full px-3.5 py-3 rounded-xl border text-sm ${inputBg}`}
              />
              <div className="grid grid-cols-3 gap-2">
                {["Wave", "Orange Money", "MTN / Carte"].map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border ${paymentMethod === m
                        ? "border-[#19B5D8] bg-[#19B5D8]/20 text-[#19B5D8]"
                        : cardBg
                      }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#19B5D8] to-cyan-500 text-[#1E2226] font-black text-base"
              >
                {loading ? "Génération..." : `PAYER ${currentCatObj.price.toLocaleString()} FCFA`}
              </button>
            </form>
          </main>
        )}

        {step === "TICKET" && issuedTicket && (
          <main className="p-4 space-y-5 flex-1 flex flex-col items-center">
            <div className="flex items-center gap-2 text-emerald-500 text-sm font-bold">
              <CheckCircle2 className="w-5 h-5" /> Paiement validé • Coupon officiel généré
            </div>
            <div className={`w-full rounded-3xl border-2 border-[#F59E0B] p-6 text-center shadow-2xl ${cardBg}`}>
              <p className="text-[11px] font-bold tracking-[0.2em] text-[#19B5D8]">
                NOUVELLE COM — PASS OFFICIEL
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-gradient-to-r from-[#F59E0B] to-amber-400 text-[#1E2226] font-black text-sm">
                <Sparkles className="w-4 h-4" /> ACCÈS {issuedTicket.category}
              </div>
              <h2 className="mt-4 text-xl font-black">{issuedTicket.eventTitle}</h2>
              <p className={`text-xs mt-1 ${mutedText}`}>{issuedTicket.eventDate}</p>
              <p className={`text-xs ${subtleText}`}>{issuedTicket.eventLocation}</p>
              <div className="my-5 border-t border-dashed border-slate-400/30" />
              <p className="font-bold text-base">{issuedTicket.buyerName}</p>
              <p className="font-mono text-xs text-[#F59E0B] pt-1">N° {issuedTicket.ticketNumber}</p>
              <div className="mt-5 flex justify-center">
                <div className="p-3 bg-white rounded-2xl border border-slate-200">
                  <QRCodeSVG id="ticket-qr-svg" value={issuedTicket.ticketNumber} size={175} level="H" />
                </div>
              </div>
              <p className={`mt-3 text-[11px] flex items-center justify-center gap-1 ${subtleText}`}>
                <ShieldCheck className="w-4 h-4 text-[#19B5D8]" /> QR code à usage unique
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#F59E0B] to-amber-500 text-[#1E2226] font-black flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" /> TÉLÉCHARGER MON COUPON (PNG)
            </button>
            <button type="button" onClick={() => setStep("BROWSE")} className={`text-xs underline ${subtleText}`}>
              Retourner aux événements
            </button>
          </main>
        )}
      </div>
    </div>
  );
}