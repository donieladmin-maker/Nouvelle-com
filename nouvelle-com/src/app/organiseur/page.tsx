"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ArrowLeft, PlusCircle, ShieldCheck, LogOut } from "lucide-react";
import { EventItem } from "@/lib/store";

export default function OrganisateurPage() {
    const [mode, setMode] = useState<"login" | "register">("login");
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [organizer, setOrganizer] = useState<{ id: string; name: string; email: string } | null>(null);
    const [myEvents, setMyEvents] = useState<EventItem[]>([]);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [authError, setAuthError] = useState<string | null>(null);

    const [title, setTitle] = useState("");
    const [date, setDate] = useState("");
    const [location, setLocation] = useState("");
    const [posterUrl, setPosterUrl] = useState("");
    const [description, setDescription] = useState("");
    const [priceStandard, setPriceStandard] = useState(10000);
    const [pricePremium, setPricePremium] = useState(25000);
    const [priceVip, setPriceVip] = useState(50000);
    const [submittingEvent, setSubmittingEvent] = useState(false);

    const [scanInput, setScanInput] = useState("");
    const [scanResult, setScanResult] = useState<{ valid: boolean; message: string } | null>(null);

    const loadOrganizerData = useCallback(async () => {
        setLoadingAuth(true);
        try {
            const res = await fetch("/api/events?scope=organizer", { cache: "no-store" });
            if (res.ok) {
                const data = await res.json();
                setOrganizer(data.organizer || null);
                setMyEvents(data.events || []);
            } else {
                setOrganizer(null);
            }
        } finally {
            setLoadingAuth(false);
        }
    }, []);

    useEffect(() => {
        loadOrganizerData();
    }, [loadOrganizerData]);

    const handleAuthSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setAuthError(null);
        const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
        const payload =
            mode === "register"
                ? { name, phone, email, password, role: "organizer" }
                : { email, password, role: "organizer" };
        const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok) {
            await loadOrganizerData();
        } else {
            setAuthError(data.error || "Erreur d'authentification.");
        }
    };

    const handleLogout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        setOrganizer(null);
        setMyEvents([]);
    };

    const handleCreateEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmittingEvent(true);
        try {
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
            if (res.ok) {
                alert(data.message || "Événement soumis en attente de validation.");
                setTitle("");
                setDate("");
                setLocation("");
                setPosterUrl("");
                setDescription("");
                await loadOrganizerData();
            } else {
                alert(data.error || "Erreur.");
            }
        } finally {
            setSubmittingEvent(false);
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

    if (loadingAuth) {
        return (
            <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] flex items-center justify-center text-sm text-gray-400">
                Chargement...
            </div>
        );
    }

    if (!organizer) {
        return (
            <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] text-white p-4 flex flex-col justify-center">
                <a href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-4">
                    <ArrowLeft className="w-4 h-4" /> Retour au site
                </a>
                <div className="bg-[#272C31] p-6 rounded-3xl border border-white/10 space-y-5 shadow-2xl">
                    <h1 className="text-lg font-black">
                        Espace <span className="text-[#19B5D8]">Organisateur</span>
                    </h1>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#1E2226]">
                        <button
                            type="button"
                            onClick={() => setMode("login")}
                            className={`py-2 rounded-lg text-xs font-bold ${mode === "login" ? "bg-[#19B5D8] text-[#1E2226]" : "text-gray-400"
                                }`}
                        >
                            Connexion
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("register")}
                            className={`py-2 rounded-lg text-xs font-bold ${mode === "register" ? "bg-[#F59E0B] text-[#1E2226]" : "text-gray-400"
                                }`}
                        >
                            Créer un compte
                        </button>
                    </div>
                    {authError && (
                        <div className="p-3 rounded-xl bg-red-500/20 text-xs text-red-300">{authError}</div>
                    )}
                    <form onSubmit={handleAuthSubmit} className="space-y-3 text-sm">
                        {mode === "register" && (
                            <>
                                <input
                                    type="text"
                                    required
                                    placeholder="Nom de l'organisateur"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-3.5 py-3 rounded-xl bg-[#1E2226] border border-white/15"
                                />
                                <input
                                    type="tel"
                                    required
                                    placeholder="Téléphone / WhatsApp"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="w-full px-3.5 py-3 rounded-xl bg-[#1E2226] border border-white/15"
                                />
                            </>
                        )}
                        <input
                            type="email"
                            required
                            placeholder="Adresse e-mail"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3.5 py-3 rounded-xl bg-[#1E2226] border border-white/15"
                        />
                        <input
                            type="password"
                            required
                            placeholder="Mot de passe"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3.5 py-3 rounded-xl bg-[#1E2226] border border-white/15"
                        />
                        <button
                            type="submit"
                            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#19B5D8] to-[#F59E0B] text-[#1E2226] font-black"
                        >
                            {mode === "register" ? "S'INSCRIRE" : "SE CONNECTER"}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto min-h-screen bg-[#1E2226] text-white p-4 space-y-6">
            <div className="flex items-center justify-between">
                <a href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-300">
                    <ArrowLeft className="w-4 h-4" /> Voir le site
                </a>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 text-xs text-red-400"
                >
                    <LogOut className="w-3.5 h-3.5" /> Déconnexion
                </button>
            </div>
            <div className="bg-[#272C31] p-4 rounded-2xl border border-white/10">
                <p className="text-xs text-gray-400">Organisateur connecté</p>
                <p className="font-black text-base text-[#19B5D8]">{organizer.name}</p>
            </div>
            <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-4">
                <h2 className="font-black text-base text-[#F59E0B] flex items-center gap-2">
                    <PlusCircle className="w-5 h-5" /> Soumettre un événement
                </h2>
                <form onSubmit={handleCreateEvent} className="space-y-3 text-sm">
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
                        disabled={submittingEvent}
                        className="w-full py-3.5 rounded-xl bg-[#19B5D8] text-[#1E2226] font-black"
                    >
                        {submittingEvent ? "Envoi..." : "SOUMETTRE À L'ADMINISTRATION"}
                    </button>
                </form>
            </section>
            <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-3">
                <h2 className="font-black text-sm uppercase text-gray-300">
                    Mes événements ({myEvents.length})
                </h2>
                {myEvents.map((ev) => (
                    <div
                        key={ev.id}
                        className="p-3 rounded-2xl bg-[#1E2226] border border-white/10 flex items-center justify-between gap-2"
                    >
                        <span className="font-bold text-sm truncate">{ev.title}</span>
                        <span className="text-[11px] font-bold text-amber-400">{ev.status}</span>
                    </div>
                ))}
            </section>
            <section className="bg-[#272C31] p-5 rounded-3xl border border-white/10 space-y-4">
                <h2 className="font-black text-sm text-[#19B5D8] flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5" /> Contrôle des Tickets
                </h2>
                <form onSubmit={handleVerifyTicket} className="space-y-3">
                    <input
                        type="text"
                        required
                        placeholder="N° du coupon"
                        value={scanInput}
                        onChange={(e) => setScanInput(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl bg-[#1E2226] border border-white/15 font-mono text-sm uppercase"
                    />
                    <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-[#F59E0B] text-[#1E2226] font-black text-xs"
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
        </div>
    );
}