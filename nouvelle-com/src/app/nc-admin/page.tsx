"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ShieldCheck, PlusCircle, ArrowLeft, Check, X, Trash2, LogOut, Lock } from "lucide-react";
import { EventItem } from "@/lib/store";

export default function HiddenAdminPage() {
    const [pin, setPin] = useState("");
    const [authenticated, setAuthenticated] = useState(false);
    const [checking, setChecking] = useState(true);
    const [loginError, setLoginError] = useState<string | null>(null);
    const [allEvents, setAllEvents] = useState<EventItem[]>([]);
    const [scanInput, setScanInput] = useState("");
    const [scanResult, setScanResult] = useState<{ valid: boolean; message: string } | null>(null);

    const [title, setTitle] = useState("");
    const [date, setDate] = useState("");
    const [location, setLocation] = useState("");
    const [posterUrl, setPosterUrl] = useState("");
    const [description, setDescription] = useState("");
    const [priceStandard, setPriceStandard] = useState(10000);
    const [pricePremium, setPricePremium] = useState(25000);
    const [priceVip, setPriceVip] = useState(50000);

    const fetchAdminEvents = useCallback(async () => {
        const res = await fetch("/api/admin/events", { cache: "no-store" });
        if (res.ok) {
            const data = await res.json();
            setAllEvents(data.events || []);
            setAuthenticated(true);
        } else {
            setAuthenticated(false);
        }
        setChecking(false);
    }, []);

    useEffect(() => {
        fetchAdminEvents();
    }, [fetchAdminEvents]);

    const handlePinLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoginError(null);
        const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: "admin", pin }),
        });
        const data = await res.json();
        if (res.ok) {
            setPin("");
            await fetchAdminEvents();
        } else {
            setLoginError(data.error || "Code PIN incorrect.");
        }
    };

    const handleLogout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        setAuthenticated(false);
    };

    const handleDecision = async (id: string, status: "APPROVED" | "REJECTED") => {
        await fetch("/api/admin/events", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, status }),
        });
        await fetchAdminEvents();
    };

    const handleDelete = async (id: string) => {
        await fetch(`/api/admin/events?id=${encodeURIComponent(id)}`, { method: "DELETE" });
        await fetchAdminEvents();
    };

    const handleAddDirectEvent = async (e: React.FormEvent) => {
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
        if (res.ok) {
            alert("Événement publié.");
            setTitle("");
            setDate("");
            setLocation("");
            setPosterUrl("");
            setDescription("");
            await fetchAdminEvents();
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
        setScanResult(
            res.ok && data.valid
                ? { valid: true, message: data.message }
                : { valid: false, message: data.reason || "Ticket invalide" }
        );
        setScanInput("");
    };

    if (checking) {
        return (
            <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] flex items-center justify-center text-xs text-gray-400">
                Vérification...
            </div>
        );
    }

    if (!authenticated) {
        return (
            <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] text-white flex items-center justify-center p-4">
                <form
                    onSubmit={handlePinLogin}
                    className="w-full bg-[#272C31] p-6 rounded-3xl border border-white/10 space-y-4 shadow-2xl"
                >
                    <div className="flex justify-center">
                        <div className="p-3 rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B]">
                            <Lock className="w-6 h-6" />
                        </div>
                    </div>
                    <h1 className="text-xl font-black text-center">
                        Admin <span className="text-[#19B5D8]">Nouvelle Com</span>
                    </h1>
                    {loginError && (
                        <div className="p-3 rounded-xl bg-red-500/20 text-xs text-red-300 text-center">
                            {loginError}
                        </div>
                    )}
                    <input
                        type="password"
                        required
                        placeholder="Code PIN Admin"
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[#1E2226] border border-white/15 text-center tracking-widest"
                    />
                    <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-[#19B5D8] text-[#1E2226] font-black"
                    >
                        DÉVERROUILLER
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] text-white p-4 space-y-6">
            <div className="flex items-center justify-between">
                <a href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-300">
                    <ArrowLeft className="w-4 h-4" /> Site public
                </a>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 text-xs text-red-400"
                >
                    <LogOut className="w-3.5 h-3.5" /> Quitter
                </button>
            </div>

            <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-3">
                <h2 className="font-black text-base text-[#F59E0B]">
                    1. Validation des événements ({allEvents.filter((e) => e.status === "PENDING").length} en attente)
                </h2>
                {allEvents.map((ev) => (
                    <div
                        key={ev.id}
                        className="p-3.5 rounded-2xl bg-[#1E2226] border border-white/10 space-y-2"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="font-bold text-sm">{ev.title}</p>
                                <p className="text-[11px] text-gray-400">
                                    {ev.date} • {ev.organizerName || "Nouvelle Com"}
                                </p>
                            </div>
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">
                                {ev.status}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                            {ev.status !== "APPROVED" && (
                                <button
                                    type="button"
                                    onClick={() => handleDecision(ev.id, "APPROVED")}
                                    className="flex-1 py-2 rounded-xl bg-emerald-500 text-[#1E2226] text-xs font-black flex items-center justify-center gap-1"
                                >
                                    <Check className="w-3.5 h-3.5" /> Valider
                                </button>
                            )}
                            {ev.status !== "REJECTED" && (
                                <button
                                    type="button"
                                    onClick={() => handleDecision(ev.id, "REJECTED")}
                                    className="flex-1 py-2 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center justify-center gap-1"
                                >
                                    <X className="w-3.5 h-3.5" /> Refuser
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => handleDelete(ev.id)}
                                className="p-2 rounded-xl bg-red-500/20 text-red-400"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}
            </section>

            <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-4">
                <h2 className="font-black text-base text-[#19B5D8] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5" /> 2. Contrôle des Tickets
                </h2>
                <form onSubmit={handleVerifyTicket} className="space-y-3">
                    <input
                        type="text"
                        required
                        placeholder="N° (ex: NC-2026-VIP-...)"
                        value={scanInput}
                        onChange={(e) => setScanInput(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl bg-[#1E2226] border border-white/15 font-mono text-sm uppercase"
                    />
                    <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-[#F59E0B] text-[#1E2226] font-black text-sm"
                    >
                        VÉRIFIER
                    </button>
                </form>
                {scanResult && (
                    <div
                        className={`p-3 rounded-xl text-xs font-bold ${scanResult.valid
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-red-500/20 text-red-300"
                            }`}
                    >
                        {scanResult.message}
                    </div>
                )}
            </section>

            <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-4">
                <h2 className="font-black text-base text-[#19B5D8] flex items-center gap-2">
                    <PlusCircle className="w-5 h-5" /> 3. Publier un événement (Direct)
                </h2>
                <form onSubmit={handleAddDirectEvent} className="space-y-3 text-sm">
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
                        placeholder="Date & Heure"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#1E2226] border border-white/15"
                    />
                    <input
                        type="text"
                        required
                        placeholder="Lieu"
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
                        placeholder="Description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#1E2226] border border-white/15"
                    />
                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className="text-[11px] text-gray-400">Standard</label>
                            <input
                                type="number"
                                value={priceStandard}
                                onChange={(e) => setPriceStandard(Number(e.target.value))}
                                className="w-full px-2 py-2 rounded-lg bg-[#1E2226] border border-white/15"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] text-gray-400">Premium</label>
                            <input
                                type="number"
                                value={pricePremium}
                                onChange={(e) => setPricePremium(Number(e.target.value))}
                                className="w-full px-2 py-2 rounded-lg bg-[#1E2226] border border-white/15"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] text-gray-400">VIP</label>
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
                        PUBLIER MAINTENANT
                    </button>
                </form>
            </section>
        </div>
    );
}