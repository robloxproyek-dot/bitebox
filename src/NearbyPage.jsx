import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowLeft, MapPin, Star, Locate } from "lucide-react";
import { haversineKm } from "./lib/api";

const BANDUNG = { lat: -6.9175, lng: 107.6191 };

const pinHtml = (label, active) =>
  `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center">
     <div style="background:${active ? "#1E1B18" : "#D9462F"};color:#fff;border:2px solid #fff;border-radius:999px;padding:3px 9px;font:800 11px/1.2 'Plus Jakarta Sans',sans-serif;box-shadow:0 2px 6px rgba(30,27,24,.28);white-space:nowrap">★ ${label}</div>
     <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${active ? "#1E1B18" : "#D9462F"};margin-top:-1px"></div>
   </div>`;

export default function NearbyPage({ restaurants, reviews, userPos, onRequestLocation, onClose, onOpenRestaurant }) {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const youRef = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [bounds, setBounds] = useState(null);

  // restoran bertitik yang sudah direview + review terbarunya
  const reviewed = useMemo(() => {
    const latest = {};
    reviews.forEach((r) => {
      if (!latest[r.restaurantId] || r.createdAt > latest[r.restaurantId].createdAt) latest[r.restaurantId] = r;
    });
    return restaurants
      .filter((r) => r.reviewCount > 0 && r.lat != null && r.lng != null)
      .map((r) => ({ ...r, latest: latest[r.id] || null }));
  }, [restaurants, reviews]);

  // buat peta sekali
  useEffect(() => {
    const map = L.map(mapEl.current, { zoomControl: false, attributionControl: true }).setView([BANDUNG.lat, BANDUNG.lng], 13);
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    const sync = () => setBounds(map.getBounds());
    map.on("moveend", sync);
    mapRef.current = map;
    sync();
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
    };
  }, []);

  // posisi awal: dekat user bila ada review di sekitarnya, selain itu pas ke semua review
  const framed = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || framed.current || reviewed.length === 0) return;
    const center = userPos || BANDUNG;
    const near = reviewed
      .map((r) => ({ r, d: haversineKm(center.lat, center.lng, r.lat, r.lng) }))
      .filter((x) => x.d <= 8)
      .sort((a, b) => a.d - b.d)
      .slice(0, 12)
      .map((x) => x.r);
    const pts = (near.length ? near : reviewed).map((r) => [r.lat, r.lng]);
    if (userPos && near.length) pts.push([userPos.lat, userPos.lng]);
    map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 });
    framed.current = true;
  }, [reviewed, userPos]);

  // marker restoran
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};
    reviewed.forEach((r) => {
      const m = L.marker([r.lat, r.lng], {
        icon: L.divIcon({
          className: "",
          html: pinHtml(r.rating != null ? r.rating.toFixed(1) : "–", r.id === selectedId),
          iconSize: [0, 0],
        }),
        zIndexOffset: r.id === selectedId ? 1000 : 0,
        keyboard: true,
        title: r.name,
      }).addTo(map);
      m.on("click", () => setSelectedId(r.id));
      markersRef.current[r.id] = m;
    });
  }, [reviewed, selectedId]);

  // marker posisi user
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userPos) return;
    youRef.current?.remove();
    youRef.current = L.circleMarker([userPos.lat, userPos.lng], {
      radius: 8,
      color: "#fff",
      weight: 3,
      fillColor: "#627550",
      fillOpacity: 1,
    }).addTo(map);
  }, [userPos]);

  const center = userPos || (bounds ? bounds.getCenter() : BANDUNG);
  const visible = useMemo(() => {
    const inView = bounds ? reviewed.filter((r) => bounds.contains([r.lat, r.lng])) : reviewed;
    return inView
      .map((r) => ({ ...r, dist: haversineKm(center.lat, center.lng, r.lat, r.lng) }))
      .sort((a, b) => (a.id === selectedId ? -1 : b.id === selectedId ? 1 : a.dist - b.dist))
      .slice(0, 30);
  }, [reviewed, bounds, selectedId, center.lat, center.lng]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#FAF6EE]">
      <header className="relative flex h-14 shrink-0 items-center justify-center border-b border-[#EFE7D8] bg-[#FAF6EE]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Kembali"
          className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-white"
        >
          <ArrowLeft className="h-5 w-5 text-[#1E1B18]" />
        </button>
        <h1 className="text-base font-extrabold text-[#D9462F]">Nearby</h1>
      </header>

      <div className="relative h-[46dvh] shrink-0 md:h-[56dvh]">
        <div ref={mapEl} className="h-full w-full bg-[#EFE7D8]" />
        <button
          type="button"
          onClick={onRequestLocation}
          aria-label="Pakai lokasiku"
          className="absolute right-3 top-3 z-[500] flex h-11 w-11 items-center justify-center rounded-full border border-[#EFE7D8] bg-white text-[#D9462F] shadow"
        >
          <Locate className="h-5 w-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-t-3xl border-t border-[#EFE7D8] bg-[#FAF6EE] px-4 pb-8 pt-4">
        <h2 className="text-sm font-extrabold text-[#1E1B18]">
          Sudah direview di sekitar sini{" "}
          <span className="font-bold text-[#78716C]">({visible.length})</span>
        </h2>
        {visible.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#EFE7D8] bg-white px-4 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EFE7D8] text-[#78716C]">
              <MapPin className="h-7 w-7" />
            </div>
            <h3 className="mt-3 text-sm font-extrabold text-[#1E1B18]">Belum ada review di area ini</h3>
            <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[#78716C]">
              Geser atau perbesar peta untuk melihat tempat lain yang sudah direview.
            </p>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {visible.map((r) => (
              <article
                key={r.id}
                onClick={() => {
                  setSelectedId(r.id);
                  mapRef.current?.panTo([r.lat, r.lng]);
                }}
                className={`rounded-2xl border bg-white p-3.5 shadow-[0_1px_3px_rgba(30,27,24,0.04)] transition-colors ${
                  r.id === selectedId ? "border-[#D9462F]" : "border-[#EFE7D8] hover:border-[#DFD3BF]"
                }`}
              >
                <div className="flex gap-3">
                  <img
                    src={r.latest?.image || r.image}
                    alt={r.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = r.image;
                    }}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-sm font-extrabold text-[#1E1B18]">{r.name}</h3>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FDF3D7] px-2 py-0.5 text-[10px] font-extrabold text-[#8A5A00]">
                        <Star className="h-3 w-3 fill-[#E8B849] text-[#E8B849]" /> {r.rating != null ? r.rating.toFixed(1) : "–"}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#78716C]">
                      {r.category} · {r.dist < 1 ? `${Math.round(r.dist * 1000)} m` : `${r.dist} km`} · {r.reviewCount} review
                    </p>
                    {r.latest && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#44403C]">
                        <span className="font-bold text-[#1E1B18]">@{r.latest.authorUsername}</span> · {r.latest.dishName}: {r.latest.text}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenRestaurant(r);
                  }}
                  className="mt-3 h-10 w-full rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-extrabold text-[#D9462F]"
                >
                  Lihat detail tempat
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
