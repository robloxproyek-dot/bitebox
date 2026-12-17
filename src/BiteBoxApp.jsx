import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import * as api from "./lib/api";
import NearbyPage from "./NearbyPage";
import PrivacyPolicy from "./PrivacyPolicy";
import { dishImage, FOOD_CREDITS } from "./lib/foodImages";
import TasteWizard, { TasteTicket, TasteMini } from "./TasteWizard";
import {
  Home,
  Compass,
  Sparkles,
  User,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MapPin,
  ArrowLeft,
  ArrowLeftRight,
  X,
  Check,
  ChevronRight,
  Utensils,
  Clock,
  Pencil,
  RotateCcw,
  AlertCircle,
  ZoomIn,
  LogOut,
  Eye,
  EyeOff,
  Camera,
  Trash2,
  Image as ImageIcon,
  Smartphone,
  KeyRound,
  ChevronLeft,
} from "lucide-react";

// ============================================================================
// KONFIGURASI ASET GAMBAR (GANTI PATH FILE INI SAAT DEPLOY)
// Letakkan file gambarmu di folder public/images/ dengan nama yang sama,
// atau ubah path-nya di sini. Selama file belum di-upload, otomatis tampil placeholder.
// ============================================================================
const ASSETS = {
  logo: "/images/bitebox-logo.png",
  logoFallback: "https://placehold.co/96x96/D9462F/FFFFFF?text=B",
  myAvatar: "/images/avatar-me.jpg",
  myAvatarFallback: "https://placehold.co/160x160/D9462F/FFFFFF?text=kY",
};

function BlendIcon({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <circle cx="9" cy="12" r="5.5" />
      <circle cx="15" cy="12" r="5.5" />
    </svg>
  );
}

function FileButton({ icon: Icon, text, capture, onFile }) {
  return (
    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] px-3.5 text-xs font-bold text-[#1E1B18]">
      <Icon className="h-4 w-4 text-[#627550]" />
      {text}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture={capture}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
    </label>
  );
}

function SectionTitle({ n, children, aside }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] font-extrabold tabular-nums text-[#D9462F]">{n}</span>
      <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#78716C]">{children}</span>
      <span className="h-px flex-1 bg-[#EFE7D8]" />
      {aside && <span className="text-[11px] font-semibold text-[#78716C]">{aside}</span>}
    </div>
  );
}

function PhotoPicker({ photos, max, onAdd, onRemove, label = "Foto makanan", index = "04" }) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const full = photos.length >= max;
  const tile =
    "flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#C9BFA9] bg-[#FBF8F1] text-[11px] font-extrabold text-[#57534E] transition-colors duration-200 hover:border-[#D9462F] hover:bg-[#FDF1EE] hover:text-[#D9462F]";
  return (
    <div>
      <SectionTitle n={index} aside={photos.length > 0 ? `${photos.length} / ${max}` : "Opsional"}>
        {label}
      </SectionTitle>
      <div className="mt-3 grid grid-cols-4 gap-2.5">
        {photos.map((ph) => (
          <div key={ph.key} className="bb-pop relative aspect-square">
            <img src={ph.preview} alt="Foto pilihan" className="h-full w-full rounded-xl object-cover" />
            <button
              type="button"
              onClick={() => onRemove(ph)}
              aria-label="Hapus foto"
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E1B18]/75 text-white hover:bg-[#1E1B18]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {!full && (
          <>
            <button type="button" onClick={() => galleryRef.current?.click()} className={tile}>
              <ImageIcon className="h-5 w-5" /> Galeri
            </button>
            <button type="button" onClick={() => cameraRef.current?.click()} className={tile}>
              <Camera className="h-5 w-5" /> Kamera
            </button>
          </>
        )}
      </div>
      <p className="mt-2 text-[11px] text-[#A8A29E]">Maks. {max} foto, JPG, PNG, atau WebP.</p>
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={max > 1}
        className="hidden"
        onChange={(e) => {
          onAdd(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          onAdd(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function BrandLogo({ sizeClass = "h-9 w-9" }) {
  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center`}
    >
      <img
        src={ASSETS.logo}
        alt="Logo BiteBox"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = ASSETS.logoFallback;
        }}
        className="h-full w-full object-contain"
      />
    </span>
  );
}

function UserAvatar({
  src,
  fallback,
  alt = "Foto profil",
  sizeClass = "h-9 w-9",
  className = "",
}) {
  const safeFallback =
    fallback || "https://placehold.co/160x160/D9462F/FFFFFF?text=U";
  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EFE7D8] ${className}`}
    >
      <img
        src={src || safeFallback}
        alt={alt}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = safeFallback;
        }}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

// ============================================================================
// KATEGORI RESTORAN (UNTUK AUTOCOMPLETE 2 TAHAP & EXPLORE)
// ============================================================================
const RESTAURANT_CATEGORIES = [
  { id: "cat-rm-padang", label: "Rumah Makan Padang", keywords: ["rumah makan", "padang", "rendang", "nasi padang", "minang"] },
  { id: "cat-rm-sunda", label: "Rumah Makan Sunda", keywords: ["rumah makan", "sunda", "nasi liwet", "lalapan", "gurame"] },
  { id: "cat-rm-jawa", label: "Rumah Makan Jawa", keywords: ["rumah makan", "jawa", "gudeg", "rawon", "ayam kremes"] },
  { id: "cat-ramen", label: "Ramen & Japanese", keywords: ["ramen", "jepang", "japanese", "sushi", "izakaya", "udon"] },
  { id: "cat-cafe", label: "Kopi & Cafe", keywords: ["kopi", "cafe", "coffee", "matcha", "bakery", "wfc"] },
  { id: "cat-italian", label: "Pasta & Italian", keywords: ["pasta", "italian", "pizza", "truffle", "date spot"] },
  { id: "cat-comfort", label: "Warkop & Comfort Food", keywords: ["warkop", "nasi goreng", "nasi campur", "warteg", "sate"] },
];

const PLACE_TYPES = ["Resto", "Cafe", "Warkop", "Warteg"];
const FILTER_CUISINES = ["Indonesian", "Japanese", "Italian", "Coffee"];
const SPICE_LEVELS = ["Tidak Pedas", "Sedang", "Pedas", "Extra Pedas"];
const VIBE_OPTIONS = ["Chill & Casual", "Date Spot", "Tenang / WFC", "Aesthetic", "Ramean", "Keluarga"];
const BUDGET_TIERS = ["$", "$$", "$$$", "$$$$"];
const TASTE_TAGS = ["Spicy", "Savory", "Umami", "Sweet", "Comfort Food", "Date Spot", "Local Gem", "Rempah"];

// ============================================================================
// KOMPONEN PENDUKUNG: MODAL OVERLAY & HIGHLIGHT TEKS
// ============================================================================
const EXPLORE_PAGE_SIZE = 10;

function ModalOverlay({ onClose, children, noPadding = false, maxWidth = "max-w-[480px]" }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="bb-fade fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E1B18]/50 p-0 sm:p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bb-sheet w-full ${maxWidth} max-h-[92dvh] sm:max-h-[90dvh] overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[#EFE7D8] bg-white shadow-2xl ${
          noPadding ? "" : "p-5 overflow-y-auto"
        }`}
      >
        {children}
      </div>
    </div>
  );
}


// Scroller horizontal: tanpa scrollbar bawaan, ada fade tepi + tombol panah (desktop).
function HScroll({ children, className = "", innerClassName = "", fade = "#FAF6EE" }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const l = el.scrollLeft > 4;
    const r = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdge((p) => (p.l === l && p.r === r ? p : { l, r }));
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (ro) ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      if (ro) ro.disconnect();
    };
  }, [update]);
  useEffect(update);
  const nudge = (d) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: d * Math.max(180, el.clientWidth * 0.8), behavior: "smooth" });
  };
  const arrow =
    "absolute top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFE7D8] bg-white text-[#1E1B18] shadow-md transition duration-200 hover:scale-105 hover:border-[#D9462F]/50 hover:text-[#D9462F] sm:flex";
  return (
    <div className={`relative ${className}`}>
      <div
        ref={ref}
        className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth ${innerClassName}`}
      >
        {children}
      </div>
      <span
        aria-hidden="true"
        style={{ background: `linear-gradient(to right, ${fade}, transparent)` }}
        className={`pointer-events-none absolute inset-y-0 left-0 w-10 transition-opacity duration-200 ${edge.l ? "opacity-100" : "opacity-0"}`}
      />
      <span
        aria-hidden="true"
        style={{ background: `linear-gradient(to left, ${fade}, transparent)` }}
        className={`pointer-events-none absolute inset-y-0 right-0 w-10 transition-opacity duration-200 ${edge.r ? "opacity-100" : "opacity-0"}`}
      />
      <button
        type="button"
        aria-label="Geser ke kiri"
        tabIndex={edge.l ? 0 : -1}
        onClick={() => nudge(-1)}
        className={`${arrow} left-1.5 ${edge.l ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Geser ke kanan"
        tabIndex={edge.r ? 0 : -1}
        onClick={() => nudge(1)}
        className={`${arrow} right-1.5 ${edge.r ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function pageWindow(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => set.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => set.add(n));
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push("gap" + n);
    out.push(n);
  });
  return out;
}

function Pager({ page, pages, total, size, onChange }) {
  if (pages <= 1) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  const nav =
    "inline-flex h-10 items-center gap-1 rounded-full border px-3.5 text-xs font-extrabold transition duration-200 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <nav aria-label="Halaman daftar" className="flex flex-col items-center gap-3 pt-3 sm:flex-row sm:justify-between">
      <p className="text-[11px] font-semibold text-[#78716C]">
        Menampilkan {from}–{to} dari {total}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className={`${nav} border-[#EFE7D8] bg-white text-[#1E1B18] enabled:hover:-translate-x-0.5 enabled:hover:border-[#D9462F]/50 enabled:hover:text-[#D9462F]`}
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <div className="hidden items-center gap-1 sm:flex">
          {pageWindow(page, pages).map((n) =>
            typeof n === "string" ? (
              <span key={n} className="px-1 text-xs text-[#A8A29E]">…</span>
            ) : (
              <button
                key={n}
                type="button"
                aria-current={n === page ? "page" : undefined}
                onClick={() => onChange(n)}
                className={`h-10 min-w-[2.5rem] rounded-full px-2 text-xs font-extrabold transition duration-200 ${
                  n === page
                    ? "bg-[#1E1B18] text-white"
                    : "text-[#57534E] hover:bg-white hover:text-[#D9462F]"
                }`}
              >
                {n}
              </button>
            )
          )}
        </div>
        <span className="px-2 text-xs font-bold text-[#57534E] sm:hidden">
          {page} / {pages}
        </span>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
          className={`${nav} border-[#D9462F] bg-[#D9462F] text-white enabled:hover:translate-x-0.5 enabled:hover:bg-[#C13A24]`}
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}

function HighlightMatch({ text, query }) {
  if (!query.trim()) return <>{text}</>;
  const safe = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${safe})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.trim().toLowerCase() ? (
          <mark key={i} className="rounded bg-[#FDF3D7] px-0.5 font-extrabold text-[#1E1B18]">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

// ============================================================================
// KOMPONEN: SEARCH AUTOCOMPLETE RESTORAN 2 TAHAP (TUGAS C)
// ============================================================================
function RestaurantAutocomplete({
  restaurants,
  selectedRestaurant,
  onSelect,
  onAddNewRestaurant,
  placeholder = "Ketik jenis atau nama tempat (misal: rumah makan)",
}) {
  const [query, setQuery] = useState(selectedRestaurant ? selectedRestaurant.name : "");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRestoArea, setNewRestoArea] = useState("Bandung");
  const [newRestoCategory, setNewRestoCategory] = useState("Rumah Makan Padang");
  const containerRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setActiveIndex(0);
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const suggestions = useMemo(() => {
    if (!debouncedQuery) return [];
    const q = debouncedQuery.toLowerCase();

    // Tahap 1: Saran kategori jika query masih umum (misal "rumah makan")
    const matchingCategories = RESTAURANT_CATEGORIES.filter((cat) => {
      const labelMatch = cat.label.toLowerCase().includes(q);
      const keywordMatch = cat.keywords.some((kw) => kw.includes(q) || q.includes(kw));
      const isExactCategory = cat.label.toLowerCase() === q;
      return (labelMatch || keywordMatch) && !isExactCategory;
    });

    // Tahap 2: Restoran spesifik
    const matchingRestaurants = restaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q)
    );

    const items = [];
    // Jika query masih pendek/umum dan cocok banyak kategori, tampilkan kategori dulu
    const showCategoriesFirst =
      matchingCategories.length > 0 &&
      (q.length <= 13 || matchingCategories.length >= 2);

    if (showCategoriesFirst) {
      matchingCategories.slice(0, 4).forEach((cat) => {
        const count = restaurants.filter((r) => r.category === cat.label).length;
        items.push({ type: "category", id: cat.id, label: cat.label, count });
      });
    }

    matchingRestaurants.slice(0, 6).forEach((r) => {
      items.push({ type: "restaurant", id: r.id, restaurant: r });
    });

    return items;
  }, [debouncedQuery, restaurants]);

  const handleSelectItem = (item) => {
    if (item.type === "category") {
      // Pilih kategori -> persempit otomatis ke restoran spesifik di kategori tersebut
      setQuery(item.label);
      setDebouncedQuery(item.label);
      setIsOpen(true);
      setActiveIndex(0);
    } else if (item.type === "restaurant") {
      setQuery(item.restaurant.name);
      onSelect(item.restaurant);
      setIsOpen(false);
      setShowAddForm(false);
    }
  };

  const handleKeyDown = (e) => {
    if (!isOpen || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const current = suggestions[activeIndex];
      if (current) handleSelectItem(current);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const handleCreateNew = async () => {
    if (!query.trim()) return;
    const created = await onAddNewRestaurant({
      name: query.trim(),
      area: newRestoArea.trim() || "Bandung",
      category: newRestoCategory,
    });
    if (!created) return;
    onSelect(created);
    setQuery(created.name);
    setShowAddForm(false);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex h-11 items-center gap-2 rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 focus-within:border-[#D9462F] focus-within:bg-white transition">
        <Search className="h-4 w-4 shrink-0 text-[#A8A29E]" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            if (selectedRestaurant && e.target.value !== selectedRestaurant.name) {
              onSelect(null);
            }
          }}
          onFocus={() => {
            if (query.trim().length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#1E1B18] outline-none placeholder:text-[#A8A29E]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDebouncedQuery("");
              onSelect(null);
              setIsOpen(false);
              setShowAddForm(false);
            }}
            aria-label="Hapus pencarian restoran"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#78716C] hover:bg-[#EFE7D8]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown saran hanya muncul setelah user mulai mengetik */}
      {isOpen && debouncedQuery.length > 0 && (
        <div className="absolute left-0 right-0 top-[48px] z-30 max-h-64 overflow-y-auto rounded-2xl border border-[#EFE7D8] bg-white p-1.5 shadow-lg">
          {suggestions.length > 0 ? (
            <div className="space-y-0.5">
              {suggestions.map((item, idx) => {
                const isActive = idx === activeIndex;
                if (item.type === "category") {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                        isActive ? "bg-[#FAF6EE]" : "hover:bg-[#FAF6EE]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FDF3D7] text-[#8A5A00]">
                          <Search className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#1E1B18]">
                            <HighlightMatch text={item.label} query={debouncedQuery} />
                          </p>
                          <p className="text-[10px] text-[#78716C]">
                            Kategori · {item.count} tempat tersedia
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#A8A29E]" />
                    </button>
                  );
                }

                const r = item.restaurant;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectItem(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                      isActive ? "bg-[#FDEEEB]" : "hover:bg-[#FAF6EE]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FAF6EE] text-[#D9462F]">
                        <MapPin className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#1E1B18]">
                          <HighlightMatch text={r.name} query={debouncedQuery} />
                        </p>
                        <p className="truncate text-[10px] text-[#78716C]">
                          {r.category} · {r.area}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#FDF3D7] px-2 py-0.5 text-[10px] font-bold text-[#8A5A00]">
                      ★ {r.rating ?? "–"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-3 text-center">
              <p className="text-xs font-bold text-[#1E1B18]">
                "{debouncedQuery}" belum ditemukan
              </p>
              <p className="mt-0.5 text-[11px] text-[#78716C]">
                Kamu bisa tambahkan tempat ini langsung ke BiteBox.
              </p>
              {!showAddForm ? (
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#D9462F] px-4 text-xs font-bold text-white hover:bg-[#C13A24]"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah restoran baru
                </button>
              ) : (
                <div className="mt-3 space-y-2 rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] p-3 text-left">
                  <p className="text-[11px] font-bold text-[#1E1B18]">
                    Tambah "{query.trim()}"
                  </p>
                  <input
                    type="text"
                    value={newRestoArea}
                    onChange={(e) => setNewRestoArea(e.target.value)}
                    placeholder="Area / Lokasi (misal: Dago)"
                    className="h-10 w-full rounded-lg border border-[#EFE7D8] bg-white px-3 text-xs outline-none focus:border-[#D9462F]"
                  />
                  <select
                    value={newRestoCategory}
                    onChange={(e) => setNewRestoCategory(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#EFE7D8] bg-white px-3 text-xs outline-none focus:border-[#D9462F]"
                  >
                    {RESTAURANT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.label}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateNew}
                    className="h-10 w-full rounded-full bg-[#D9462F] text-xs font-bold text-white hover:bg-[#C13A24]"
                  >
                    Simpan & Pilih Tempat Ini
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// APLIKASI UTAMA: BITEBOX MVP
// ============================================================================
export default function App() {
  // --- SCREEN & NAVIGASI ---
  const [screen, setScreen] = useState("boot"); // "boot" | "auth" | "taste" | "app"
  const [activeTab, setActiveTab] = useState("Feed"); // "Feed" | "Explore" | "Blend" | "Profil"

  // --- PROFIL PENGGUNA SENDIRI (dari Supabase) ---
  const [meBase, setMe] = useState({
    id: "me",
    uid: null,
    displayName: "",
    username: "",
    initials: "",
    avatar: "",
    avatarFallback: ASSETS.myAvatarFallback,
    bio: "",
    location: "",
    coverImage: api.DEFAULT_COVER,
    tasteLevels: { ...api.DEFAULT_TASTE },
    tasteExtra: {},
    hasTaste: false,
  });

  // --- DATA DINAMIS (dari Supabase) ---
  const [restaurants, setRestaurants] = useState([]);
  const [profilesRaw, setProfilesRaw] = useState([]);
  const [tasteByUid, setTasteByUid] = useState({});
  const [followingUserIds, setFollowingUserIds] = useState([]);
  const [followerUserIds, setFollowerUserIds] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [diaries, setDiaries] = useState([]);
  const [repliesByPost, setRepliesByPost] = useState({});
  const [wantToEatList, setWantToEatList] = useState([]);
  const [dataState, setDataState] = useState("idle"); // "idle" | "loading" | "error"
  const [busy, setBusy] = useState(false);
  const [userPos, setUserPos] = useState(null);
  const [explorePage, setExplorePage] = useState(1);
  const [logHoverStar, setLogHoverStar] = useState(0);
  const [tasteCardOpen, setTasteCardOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const ctxRef = useRef(null);

  // --- FORM AUTH ---
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authCode, setAuthCode] = useState("");
  const [recoveryModal, setRecoveryModal] = useState(null); // { code, mandatory }
  const [recoverySaved, setRecoverySaved] = useState(false);
  const [recoveryConfirm, setRecoveryConfirm] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "" });
  const [installEvent, setInstallEvent] = useState(null);
  const [installHelp, setInstallHelp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [nearbyOpen, setNearbyOpen] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [authConsent, setAuthConsent] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  // --- STATE FEED ---
  const [feedAuthorFilter, setFeedAuthorFilter] = useState("all");
  const [feedTypeFilter, setFeedTypeFilter] = useState("all"); // "all" | "diary" | "review"
  const [showLatestBanner, setShowLatestBanner] = useState(true);
  const [openReplyPostId, setOpenReplyPostId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");

  // --- STATE EXPLORE ---
  const [exploreQuery, setExploreQuery] = useState("");
    const [quickNearest, setQuickNearest] = useState(false);
  const [quickTopRated, setQuickTopRated] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState({
    placeTypes: [],
    cuisines: [],
    spiceLevel: null,
    vibes: [],
    budget: null,
  });
  const [draftFilters, setDraftFilters] = useState({
    placeTypes: [],
    cuisines: [],
    spiceLevel: null,
    vibes: [],
    budget: null,
  });

  // --- STATE BLEND (GROUP BLEND + FOOD TWIN) ---
  const [blendMode, setBlendMode] = useState("group"); // "group" | "twin"
  const [groupStep, setGroupStep] = useState("hub"); // "hub" | "create" | "vote" | "result"
  const [groupPlans, setGroupPlans] = useState([]);
  const [activePlanId, setActivePlanId] = useState(null);
  const [newPlanTitle, setNewPlanTitle] = useState("Makan bareng akhir pekan");
  const [newPlanTime, setNewPlanTime] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
    const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const mons = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    return `${days[d.getDay()]}, ${d.getDate()} ${mons[d.getMonth()]} · 19.00`;
  });
  const [newPlanArea, setNewPlanArea] = useState("Bandung");
  const [newPlanMembers, setNewPlanMembers] = useState([]);
  const [newPlanShareTaste, setNewPlanShareTaste] = useState(true);
  const [selectedTwinId, setSelectedTwinId] = useState(null);
  const [suggestRestoOpen, setSuggestRestoOpen] = useState(false);

  // --- STATE PROFIL & SOSIAL ---
  const [profileSubTab, setProfileSubTab] = useState("Reviews"); // "Reviews" | "Diary" | "Lists"
  const [viewingUserId, setViewingUserId] = useState(null); // null = profil sendiri, id = profil orang lain
  const [otherProfileTab, setOtherProfileTab] = useState("Reviews");
  const [activeDiaryThread, setActiveDiaryThread] = useState(null);
  const [connectionsModalOpen, setConnectionsModalOpen] = useState(false);
  const [connectionsTab, setConnectionsTab] = useState("followers"); // "followers" | "following" | "mutuals"
  const [connectionsSearch, setConnectionsSearch] = useState("");

  // --- STATE MODAL LOG A DISH (2 MODE: REVIEW VS DIARY) ---
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logMode, setLogMode] = useState("review"); // "review" | "diary"
  const [logSelectedResto, setLogSelectedResto] = useState(null);
  const [logDishInput, setLogDishInput] = useState("");
  const [logOrderedDishes, setLogOrderedDishes] = useState([]);
  const [logRating, setLogRating] = useState(4.5);
  const [logText, setLogText] = useState("");
  const [logTags, setLogTags] = useState(["Savory"]);
  const [logPhotos, setLogPhotos] = useState([]); // { key, preview, file?, path? }
  const [editing, setEditing] = useState(null); // { kind, id } saat mengedit
  const [confirmDelete, setConfirmDelete] = useState(null); // { kind, id }
  const [editAvatar, setEditAvatar] = useState(null); // { file, preview }
  const [editCover, setEditCover] = useState(null); // { file, preview }
  // Khusus mode Diary
  const [diaryTitle, setDiaryTitle] = useState("");
  const [diaryTaggedPlaces, setDiaryTaggedPlaces] = useState([]);
  const [diaryVisibility, setDiaryVisibility] = useState("friends_only"); // "public" | "friends_only" | "private"

  // --- MODAL LAINNYA ---
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    displayName: meBase.displayName,
    username: meBase.username,
    bio: meBase.bio,
    location: meBase.location,
  });
  const [lightboxImage, setLightboxImage] = useState(null); // { src, caption }
  const [toast, setToast] = useState(null);

  // --- HELPER TOAST ---
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  const failToast = (e, fallback) => showToast(api.friendlyError(e, fallback));

  // --- DERIVED: PROFIL SENDIRI & PENGGUNA LAIN ---
  const me = useMemo(() => {
    const mine = reviews
      .filter((r) => r.authorId === "me")
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);
    return {
      ...meBase,
      archetype: api.archetypeOf(meBase.tasteLevels),
      topPicks: mine.map((r) => ({ id: r.id, dish: r.dishName, place: r.restaurantName, image: r.image })),
    };
  }, [meBase, reviews]);

  const tasteAllLevels = useMemo(
    () => ({ ...meBase.tasteLevels, sour: meBase.tasteExtra?.sour, spice: meBase.tasteExtra?.spice }),
    [meBase.tasteLevels, meBase.tasteExtra]
  );

  const restaurantsById = useMemo(() => Object.fromEntries(restaurants.map((r) => [r.id, r])), [restaurants]);

  const allUsers = useMemo(() => {
    const meLv = meBase.hasTaste ? meBase.tasteLevels : null;
    const myR = reviews
      .filter((r) => r.authorId === "me")
      .map((r) => ({ restaurant_id: r.restaurantId, rating: r.rating }));
    return profilesRaw.map((u) => {
      const sc = tasteByUid[u.id]?.scores;
      const lv =
        sc && (sc.spicy != null || sc.sweet != null || sc.savory != null)
          ? {
              spicy: Number(sc.spicy ?? 3),
              sweet: Number(sc.sweet ?? 3),
              savory: Number(sc.savory ?? 3),
            }
          : null;
      const theirs = reviews.filter((r) => r.authorId === u.id);
      const base = {
        ...u,
        followsMe: followerUserIds.includes(u.id),
        tasteLevels: lv,
        tasteBadge: api.tasteBadgeOf(lv),
        tasteChips: lv ? [`Spicy ${lv.spicy}/5`, `Sweet ${lv.sweet}/5`, `Savory ${lv.savory}/5`] : [],
        topPicks: [...theirs]
          .sort((a, b) => b.rating - a.rating)
          .slice(0, 4)
          .map((r) => ({ id: r.id, dish: r.dishName, place: r.restaurantName, image: r.image })),
        lists: [],
      };
      return {
        ...base,
        ...api.buildTwinData(
          base,
          meLv,
          myR,
          theirs.map((r) => ({ restaurant_id: r.restaurantId, rating: r.rating })),
          restaurantsById
        ),
      };
    });
  }, [profilesRaw, tasteByUid, followerUserIds, reviews, meBase, restaurantsById]);

  // teman/koneksi = orang yang kuikuti atau yang mengikutiku
  const users = useMemo(
    () => allUsers.filter((u) => followingUserIds.includes(u.id) || u.followsMe),
    [allUsers, followingUserIds]
  );
  const mutualUsers = useMemo(
    () => allUsers.filter((u) => u.followsMe && followingUserIds.includes(u.id)),
    [allUsers, followingUserIds]
  );
  const twinUsers = useMemo(
    () => users.filter((u) => u.matchScore != null).sort((a, b) => b.matchScore - a.matchScore),
    [users]
  );
  const tasteCircleUsers = useMemo(
    () =>
      [...mutualUsers].sort((a, b) => {
        if (a.matchScore != null && b.matchScore != null) return b.matchScore - a.matchScore;
        if (a.matchScore != null) return -1;
        if (b.matchScore != null) return 1;
        return a.displayName.localeCompare(b.displayName);
      }),
    [mutualUsers]
  );

  useEffect(() => {
    if (ctxRef.current) ctxRef.current.restaurantsById = restaurantsById;
  }, [restaurantsById]);

  const applySocialData = useCallback((uid, social) => {
    const baseList = social.profiles.map((p) => api.mapProfileBase(p, social.statsByUid[p.id], uid));
    const profilesByUid = Object.fromEntries(social.profiles.map((p, i) => [p.id, baseList[i]]));
    if (ctxRef.current) ctxRef.current.profilesByUid = profilesByUid;
    const selfBase = profilesByUid[uid];
    const sc = social.tasteByUid[uid]?.scores;
    const hasTaste = !!(sc && (sc.spicy != null || sc.sweet != null || sc.savory != null));

    setProfilesRaw(baseList.filter((p) => p.uid !== uid));
    setTasteByUid(social.tasteByUid);
    setFollowingUserIds(social.following);
    setFollowerUserIds(social.followers);
    if (selfBase) {
      setMe((prev) => ({
        ...prev,
        ...selfBase,
        coverImage: selfBase.coverImage,
        tasteLevels: hasTaste
          ? {
              spicy: Number(sc.spicy ?? 3),
              sweet: Number(sc.sweet ?? 3),
              savory: Number(sc.savory ?? 3),
            }
          : { ...api.DEFAULT_TASTE },
        tasteExtra: hasTaste
          ? {
              sour: sc.sour,
              spice: sc.spice,
              cuisines: Array.isArray(sc.cuisines) ? sc.cuisines : [],
              diet: Array.isArray(sc.diet) ? sc.diet : [],
              allergies: Array.isArray(sc.allergies) ? sc.allergies : [],
              budget: sc.budget,
            }
          : {},
        hasTaste,
      }));
    }
    return { profilesByUid, hasTaste };
  }, []);

  const refreshSocialAndPlans = useCallback(
    async (uid, { withPlans = true } = {}) => {
      if (!uid) return;
      const [social, planEntries] = await Promise.all([
        api.loadSocial(uid),
        withPlans ? api.loadPlans() : Promise.resolve(null),
      ]);
      if (!ctxRef.current || ctxRef.current.selfId !== uid) return;
      applySocialData(uid, social);
      if (planEntries) {
        const plans = planEntries.map((e) => api.mapPlan(e, uid));
        setGroupPlans(plans);
        setActivePlanId((cur) => (cur && plans.some((p) => p.id === cur) ? cur : plans[0]?.id || null));
      }
    },
    [applySocialData]
  );

  // --- LOAD DATA ---
  const loadAll = useCallback(async (uid, { initial = false } = {}) => {
    setDataState("loading");
    try {
      const [restos, social, content, planEntries, wish] = await Promise.all([
        api.loadRestaurants(),
        api.loadSocial(uid),
        api.loadContent(),
        api.loadPlans(),
        api.loadWishlist(uid),
      ]);
      const byId = Object.fromEntries(restos.map((r) => [r.id, r]));
      const ctx = {
        selfId: uid,
        profilesByUid: {},
        restaurantsById: byId,
        reviewLikes: content.reviewLikes,
        diaryLikes: content.diaryLikes,
      };
      ctxRef.current = ctx;
      const { profilesByUid, hasTaste } = applySocialData(uid, social);
      ctx.profilesByUid = profilesByUid;

      setRestaurants(restos);
      setReviews(content.reviews.map((r) => api.mapReview(r, ctx)));
      setDiaries(content.diaries.map((d) => api.mapDiary(d, ctx, content.imgResolver)));
      const grouped = {};
      content.replies.forEach((rp) => {
        const m = api.mapReply(rp, ctx);
        (grouped[m.postId] ||= []).push(m);
      });
      Object.values(grouped).forEach((arr) => arr.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
      setRepliesByPost(grouped);
      const plans = planEntries.map((e) => api.mapPlan(e, uid));
      setGroupPlans(plans);
      setActivePlanId((cur) => (cur && plans.some((p) => p.id === cur) ? cur : plans[0]?.id || null));
      setWantToEatList(
        wish.items.map((it) => ({
          id: it.restaurant_id,
          dish: it.dish || byId[it.restaurant_id]?.signatureDishes?.[0]?.name || "Menu Pilihan",
          restaurant: byId[it.restaurant_id]?.name || "Tempat",
          area: byId[it.restaurant_id]?.area || "",
          note: it.note || "",
        }))
      );
      setDataState("idle");
      if (initial) setScreen(hasTaste ? "app" : "taste");
    } catch (e) {
      setDataState("error");
      failToast(e, "Gagal memuat data.");
      if (initial) setScreen("app");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applySocialData]);

  // --- SESI LOGIN ---
  useEffect(() => {
    let alive = true;
    api.getSession().then((session) => {
      if (!alive) return;
      if (session) {
        setMe((prev) => ({ ...prev, uid: session.user.id }));
        loadAll(session.user.id, { initial: true });
      } else {
        setScreen("auth");
      }
    });
    return () => {
      alive = false;
    };
  }, [loadAll]);

  // --- SINKRONISASI SOSIAL & RENCANA SAAT MASUK BLEND / KONEKSI / PROFIL ---
  useEffect(() => {
    const uid = meBase.uid;
    if (!uid || activeTab !== "Blend") return undefined;
    refreshSocialAndPlans(uid, { withPlans: true }).catch(() => {});
    return undefined;
  }, [activeTab, blendMode, meBase.uid, refreshSocialAndPlans]);

  useEffect(() => {
    const uid = meBase.uid;
    if (!uid || (!connectionsModalOpen && !viewingUserId)) return undefined;
    refreshSocialAndPlans(uid, { withPlans: false }).catch(() => {});
    return undefined;
  }, [connectionsModalOpen, viewingUserId, meBase.uid, refreshSocialAndPlans]);

  // --- REALTIME: vote grup & balasan ---
  useEffect(() => {
    const uid = meBase.uid;
    if (!uid) return undefined;
    return api.subscribeRealtime({
      onVote: async () => {
        try {
          const entries = await api.loadPlans();
          setGroupPlans(entries.map((e) => api.mapPlan(e, uid)));
        } catch {
          /* abaikan, akan menyegarkan pada event berikutnya */
        }
      },
      onReply: async () => {
        try {
          const ctx = ctxRef.current;
          if (!ctx) return;
          const ids = [...new Set([...reviewsRef.current, ...diariesRef.current])];
          const rows = await api.loadReplies(ids);
          const grouped = {};
          rows.forEach((rp) => {
            const m = api.mapReply(rp, ctx);
            (grouped[m.postId] ||= []).push(m);
          });
          setRepliesByPost(grouped);
        } catch {
          /* abaikan */
        }
      },
    });
  }, [meBase.uid]);

  const reviewsRef = useRef([]);
  const diariesRef = useRef([]);
  useEffect(() => {
    reviewsRef.current = reviews.map((r) => r.id);
    diariesRef.current = diaries.map((d) => d.id);
  }, [reviews, diaries]);

  // --- JARAK: hanya setelah user menekan "Terdekat" dan mengizinkan lokasi ---
  useEffect(() => {
    if (!userPos) return;
    setRestaurants((prev) =>
      prev.map((r) =>
        r.lat != null && r.lng != null
          ? { ...r, distanceKm: api.haversineKm(userPos.lat, userPos.lng, r.lat, r.lng) }
          : r
      )
    );
  }, [userPos]);

  useEffect(() => {
    if (!quickNearest || userPos) return;
    if (!navigator.geolocation) {
      setQuickNearest(false);
      showToast("Lokasi tidak tersedia di perangkat ini");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        setQuickNearest(false);
        showToast("Izin lokasi ditolak, urutan terdekat tidak bisa dipakai");
      },
      { timeout: 10000 }
    );
  }, [quickNearest, userPos]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      showToast("Lokasi tidak tersedia di perangkat ini");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => showToast("Izin lokasi ditolak, peta menampilkan pusat kota"),
      { timeout: 10000 }
    );
  };

  const openNearby = () => {
    setNearbyOpen(true);
    if (!userPos) requestLocation();
  };

  // --- PENCARIAN TEMAN (server) ---
  useEffect(() => {
    const q = connectionsSearch.trim();
    if (!connectionsModalOpen || q.length < 2) return undefined;
    let alive = true;
    const t = setTimeout(async () => {
      setSearchBusy(true);
      try {
        const rows = await api.searchUsers(q);
        if (!alive) return;
        setProfilesRaw((prev) => {
          const known = new Set(prev.map((u) => u.uid));
          const fresh = rows
            .filter((r) => r.id !== meBase.uid && !known.has(r.id))
            .map((r) => api.mapProfileBase(r, null, meBase.uid));
          return fresh.length ? [...prev, ...fresh] : prev;
        });
      } catch (e) {
        if (alive) failToast(e, "Pencarian gagal.");
      } finally {
        if (alive) setSearchBusy(false);
      }
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectionsSearch, connectionsModalOpen]);

  // --- PWA: pasang ke layar utama ---
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      showToast("BiteBox terpasang di layar utama");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
  const isIOS =
    typeof navigator !== "undefined" &&
    (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

  const handleInstall = async () => {
    if (installEvent) {
      installEvent.prompt();
      try {
        await installEvent.userChoice;
      } catch {
        /* diabaikan */
      }
      setInstallEvent(null);
    } else {
      setInstallHelp(true);
    }
  };

  // --- KODE PEMULIHAN & PASSWORD ---
  const showRecoveryCode = async (mandatory) => {
    try {
      const code = await api.generateRecoveryCode();
      setRecoverySaved(false);
      setRecoveryModal({ code, mandatory });
    } catch (e) {
      if (!mandatory) failToast(e, "Gagal membuat kode pemulihan.");
    }
  };

  const copyText = async (text, okMsg) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
    } catch {
      showToast("Tidak bisa menyalin, salin manual");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (pwForm.next.length < 8 || pwForm.next.length > 72) {
      showToast("Password baru harus 8–72 karakter");
      return;
    }
    setBusy(true);
    try {
      await api.changePassword(meBase.username, pwForm.current, pwForm.next);
      setPwOpen(false);
      setPwForm({ current: "", next: "" });
      showToast("Password diperbarui");
    } catch (err) {
      failToast(err, "Gagal mengganti password.");
    } finally {
      setBusy(false);
    }
  };

  // --- AUTH HANDLERS ---
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (authBusy) return;
    if (authMode === "reset") {
      setAuthBusy(true);
      try {
        const done = await api.resetPasswordWithCode(authUsername, authCode, authPassword);
        if (done) {
          setAuthMode("login");
          setAuthPassword("");
          setAuthCode("");
          showToast("Password diperbarui. Silakan masuk.");
        } else {
          showToast("Username atau kode salah, atau dikunci sementara (coba lagi 15 menit)");
        }
      } catch (err) {
        failToast(err, "Reset password gagal.");
      } finally {
        setAuthBusy(false);
      }
      return;
    }
    if (authMode === "register" && !authConsent) {
      showToast("Setujui Kebijakan Privasi untuk mendaftar");
      return;
    }
    setAuthBusy(true);
    try {
      const session =
        authMode === "register"
          ? await api.registerAccount(authUsername, authPassword)
          : await api.signIn(authUsername, authPassword);
      setAuthPassword("");
      setMe((prev) => ({ ...prev, uid: session.user.id }));
      setScreen("boot");
      await loadAll(session.user.id, { initial: true });
      if (authMode === "register") {
        setScreen("taste");
        showRecoveryCode(true);
      }
    } catch (err) {
      failToast(err, authMode === "register" ? "Pendaftaran gagal." : "Gagal masuk.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (busy || deleteConfirm.trim().toLowerCase() !== meBase.username.toLowerCase()) return;
    setBusy(true);
    try {
      await api.deleteAccount();
      setDeleteOpen(false);
      setEditProfileOpen(false);
      setDeleteConfirm("");
      await handleLogout();
      showToast("Akunmu sudah dihapus");
    } catch (e) {
      failToast(e, "Gagal menghapus akun. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await api.signOut();
    ctxRef.current = null;
    setRestaurants([]);
    setProfilesRaw([]);
    setTasteByUid({});
    setFollowingUserIds([]);
    setFollowerUserIds([]);
    setReviews([]);
    setDiaries([]);
    setRepliesByPost({});
    setWantToEatList([]);
    setGroupPlans([]);
    setActivePlanId(null);
    setSelectedTwinId(null);
    setSelectedRestaurant(null);
    setViewingUserId(null);
    setActiveTab("Feed");
    setMe((prev) => ({ ...prev, uid: null, displayName: "", username: "", hasTaste: false }));
    setAuthUsername("");
    setAuthPassword("");
    setAuthMode("login");
    setScreen("auth");
  };

  // --- HELPER RESOLVE AVATAR PENGGUNA ---
  const getAvatarMedia = (authorId, initials = "U") => {
    if (!authorId || authorId === "me") {
      return { src: me.avatar, fallback: me.avatarFallback };
    }
    const found = allUsers.find((u) => u.id === authorId);
    if (found) {
      return { src: found.avatar, fallback: found.avatarFallback };
    }
    return {
      src: "",
      fallback: `https://placehold.co/160x160/D9462F/FFFFFF?text=${encodeURIComponent(initials)}`,
    };
  };

  // --- LIST KONEKSI ---
  const myFollowersList = useMemo(() => allUsers.filter((u) => u.followsMe), [allUsers]);
  const myFollowingList = useMemo(
    () => allUsers.filter((u) => followingUserIds.includes(u.id)),
    [allUsers, followingUserIds]
  );
  const myMutualsList = mutualUsers;

  const filteredConnectionsList = useMemo(() => {
    const searching = connectionsSearch.trim().length > 0;
    const base = searching
      ? allUsers
      : connectionsTab === "followers"
        ? myFollowersList
        : connectionsTab === "following"
          ? myFollowingList
          : myMutualsList;
    if (!searching) return base;
    const q = connectionsSearch.trim().toLowerCase();
    return base.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
    );
  }, [connectionsTab, connectionsSearch, allUsers, myFollowersList, myFollowingList, myMutualsList]);

  // --- HANDLER SOSIAL & PROFIL ---
  const toggleFollowUser = async (userObj) => {
    const uid = meBase.uid;
    const isFollowing = followingUserIds.includes(userObj.id);
    try {
      if (isFollowing) {
        await api.unfollow(uid, userObj.id);
        setFollowingUserIds((prev) => prev.filter((id) => id !== userObj.id));
        setProfilesRaw((prev) =>
          prev.map((u) => (u.id === userObj.id ? { ...u, followersCount: Math.max(0, u.followersCount - 1) } : u))
        );
        showToast(`Berhenti mengikuti ${userObj.displayName}`);
      } else {
        await api.follow(uid, userObj.id);
        setFollowingUserIds((prev) => [...prev, userObj.id]);
        setProfilesRaw((prev) =>
          prev.map((u) => (u.id === userObj.id ? { ...u, followersCount: u.followersCount + 1 } : u))
        );
        showToast(`Sekarang mengikuti ${userObj.displayName}`);
      }
      await refreshSocialAndPlans(uid, { withPlans: false }).catch(() => {});
    } catch (e) {
      failToast(e, "Gagal memperbarui follow.");
    }
  };

  const openConnectionsModal = (tab = "followers") => {
    setConnectionsTab(tab);
    setConnectionsSearch("");
    setConnectionsModalOpen(true);
  };

  const openUserProfile = (userOrId) => {
    const targetId = typeof userOrId === "string" ? userOrId : userOrId?.id;
    setConnectionsModalOpen(false);
    setSelectedRestaurant(null);
    setActiveDiaryThread(null);
    if (!targetId || targetId === "me") {
      setViewingUserId(null);
      setActiveTab("Profil");
      return;
    }
    setViewingUserId(targetId);
    setOtherProfileTab("Reviews");
    setActiveTab("Profil");
  };

  const handleAddNewRestaurant = async ({ name, area, category }) => {
    try {
      const newResto = await api.createRestaurant(meBase.uid, { name, area, category });
      setRestaurants((prev) => [newResto, ...prev]);
      showToast(`${name} ditambahkan ke daftar tempat`);
      return newResto;
    } catch (e) {
      failToast(e, "Gagal menambahkan tempat.");
      return null;
    }
  };

  // --- HANDLER LOG A DISH (REVIEW & DIARY) ---
  const openLogDishModal = (mode = "review", prefillResto = null, prefillDish = "") => {
    setLogMode(mode);
    setLogSelectedResto(prefillResto);
    setLogDishInput(prefillDish);
    setLogOrderedDishes(prefillDish ? [prefillDish] : []);
    setLogRating(4.5);
    setLogText("");
    setLogTags(["Savory"]);
    setLogPhotos([]);
    setEditing(null);
    setDiaryTitle("");
    setDiaryTaggedPlaces(prefillResto ? [prefillResto.name] : []);
    setDiaryVisibility("friends_only");
    setLogModalOpen(true);
  };

  const addOrderedDishTag = () => {
    const clean = logDishInput.trim();
    if (!clean) return;
    if (!logOrderedDishes.includes(clean)) {
      setLogOrderedDishes((prev) => [...prev, clean]);
    }
    setLogDishInput("");
  };

  const addPhotos = (fileList) => {
    const max = 5;
    let count = logPhotos.length;
    const added = [];
    for (const file of Array.from(fileList || [])) {
      if (count >= max) {
        showToast(`Maksimal ${max} foto`);
        break;
      }
      if (!api.IMAGE_TYPES.includes(file.type)) {
        showToast("Format foto harus JPG, PNG, atau WebP");
        continue;
      }
      added.push({ key: `${Date.now()}-${Math.random()}`, preview: URL.createObjectURL(file), file });
      count += 1;
    }
    if (added.length) setLogPhotos((prev) => [...prev, ...added]);
  };

  const removePhoto = (ph) => {
    if (ph.file) URL.revokeObjectURL(ph.preview);
    setLogPhotos((prev) => prev.filter((x) => x.key !== ph.key));
  };

  // Unggah foto baru, pertahankan yang lama. Mengembalikan { paths, uploaded }.
  const uploadPhotos = async (bucket) => {
    const uploaded = [];
    const paths = [];
    try {
      for (const ph of logPhotos) {
        if (ph.file) {
          const path = await api.uploadImage(bucket, meBase.uid, ph.file);
          uploaded.push(path);
          paths.push(path);
        } else {
          paths.push(ph.path);
        }
      }
    } catch (err) {
      await api.removeFiles(bucket, uploaded);
      throw err;
    }
    return { paths, uploaded };
  };

  const openEditReview = (rev) => {
    setLogMode("review");
    setLogSelectedResto(restaurantsById[rev.restaurantId] || null);
    setLogDishInput("");
    setLogOrderedDishes(rev.orderedDishes || []);
    setLogRating(rev.rating);
    setLogText(rev.text);
    setLogTags(rev.tags || []);
    setLogPhotos((rev.imagePaths || []).map((pth, i) => ({ key: `existing-${i}`, preview: rev.images[i], path: pth })));
    setEditing({ kind: "review", id: rev.id });
    setLogModalOpen(true);
  };

  const openEditDiary = (dia) => {
    setLogMode("diary");
    setDiaryTitle(dia.title || "");
    setLogText(dia.text || "");
    setDiaryTaggedPlaces(dia.taggedPlaces || []);
    setDiaryVisibility(dia.visibility || "friends_only");
    setLogPhotos((dia.imageItems || []).map((it, i) => ({ key: `existing-${i}`, preview: it.url, path: it.path })));
    setEditing({ kind: "diary", id: dia.id });
    setLogModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete || busy) return;
    const { kind, id } = confirmDelete;
    setBusy(true);
    try {
      if (kind === "review") {
        const old = reviews.find((r) => r.id === id);
        await api.deleteReview(id);
        setReviews((prev) => prev.filter((r) => r.id !== id));
        await api.removeFiles("review-photos", old?.imagePaths || []);
      } else {
        const old = diaries.find((d) => d.id === id);
        await api.deleteDiary(id);
        setDiaries((prev) => prev.filter((d) => d.id !== id));
        await api.removeFiles("diary-photos", (old?.imageItems || []).map((x) => x.path));
      }
      setConfirmDelete(null);
      showToast(kind === "review" ? "Review dihapus" : "Diary dihapus");
    } catch (e) {
      failToast(e, "Gagal menghapus.");
    } finally {
      setBusy(false);
    }
  };

  const shareText = async (title, text) => {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      showToast("Teks tersalin ke clipboard");
    } catch (e) {
      if (e && e.name === "AbortError") return;
      showToast("Tidak bisa membagikan di perangkat ini");
    }
  };

  const pickProfileImage = (file, setter) => {
    if (!api.IMAGE_TYPES.includes(file.type)) {
      showToast("Format foto harus JPG, PNG, atau WebP");
      return;
    }
    setter({ file, preview: URL.createObjectURL(file) });
  };

  const handleSubmitPost = async (e) => {
    e.preventDefault();
    if (busy) return;
    const uid = meBase.uid;
    if (logMode === "review") {
      if (!logSelectedResto) {
        showToast("Pilih restoran terlebih dahulu");
        return;
      }
      if (!logText.trim()) {
        showToast("Tulis ulasan singkatmu dulu");
        return;
      }
      const dishes =
        logOrderedDishes.length > 0
          ? logOrderedDishes
          : logDishInput.trim()
            ? [logDishInput.trim()]
            : [logSelectedResto.signatureDishes?.[0]?.name || "Menu Pilihan"];
      setBusy(true);
      let uploaded = [];
      try {
        const up = await uploadPhotos("review-photos");
        uploaded = up.uploaded;
        const ctx = ctxRef.current;
        if (editing?.kind === "review") {
          const old = reviews.find((r) => r.id === editing.id);
          const row = await api.updateReview(editing.id, {
            rating: logRating,
            dishName: dishes[0],
            orderedDishes: dishes,
            text: logText.trim(),
            tags: logTags.length ? logTags : ["Savory"],
            imagePaths: up.paths,
          });
          if (!row.image_paths && up.paths.length > 1) await api.removeFiles("review-photos", up.paths.slice(1)); // 0012 belum dijalankan
          const m = api.mapReview(row, ctx);
          setReviews((prev) =>
            prev.map((r) =>
              r.id === editing.id
                ? { ...r, dishName: m.dishName, orderedDishes: m.orderedDishes, rating: m.rating, text: m.text, tags: m.tags, image: m.image, images: m.images, imagePath: m.imagePath, imagePaths: m.imagePaths }
                : r
            )
          );
          await api.removeFiles("review-photos", (old?.imagePaths || []).filter((pth) => !up.paths.includes(pth)));
          showToast("Review diperbarui");
        } else {
          const row = await api.createReview(uid, {
            restaurantId: logSelectedResto.id,
            rating: logRating,
            dishName: dishes[0],
            orderedDishes: dishes,
            text: logText.trim(),
            tags: logTags.length ? logTags : ["Savory"],
            imagePaths: up.paths,
          });
          if (!row.image_paths && up.paths.length > 1) await api.removeFiles("review-photos", up.paths.slice(1)); // 0012 belum dijalankan
          setReviews((prev) => [api.mapReview(row, ctx), ...prev]);
          showToast("Review berhasil dipublikasikan");
        }
        setLogModalOpen(false);
        setEditing(null);
      } catch (err) {
        await api.removeFiles("review-photos", uploaded);
        failToast(err, "Gagal menyimpan review.");
      } finally {
        setBusy(false);
      }
    } else {
      if (!logText.trim()) {
        showToast("Tulis catatan diary dulu");
        return;
      }
      const taggedIds = diaryTaggedPlaces
        .map((name) => restaurants.find((r) => r.name === name)?.id)
        .filter(Boolean);
      setBusy(true);
      let uploaded = [];
      try {
        const up = await uploadPhotos("diary-photos");
        uploaded = up.uploaded;
        const fields = {
          title: diaryTitle.trim(),
          text: logText.trim(),
          taggedIds,
          images: up.paths,
          visibility: diaryVisibility,
        };
        if (editing?.kind === "diary") {
          const old = diaries.find((d) => d.id === editing.id);
          const row = await api.updateDiary(editing.id, fields);
          const resolve = await api.resolveDiaryImages([row]);
          const m = api.mapDiary(row, ctxRef.current, resolve);
          setDiaries((prev) =>
            prev.map((d) =>
              d.id === editing.id
                ? { ...d, title: m.title, text: m.text, taggedPlaces: m.taggedPlaces, images: m.images, imageItems: m.imageItems, visibility: m.visibility }
                : d
            )
          );
          const gone = (old?.imageItems || []).map((x) => x.path).filter((pth) => !up.paths.includes(pth));
          await api.removeFiles("diary-photos", gone);
          showToast("Diary diperbarui");
        } else {
          const row = await api.createDiary(meBase.uid, fields);
          const resolve = await api.resolveDiaryImages([row]);
          setDiaries((prev) => [api.mapDiary(row, ctxRef.current, resolve), ...prev]);
          showToast("Diary berhasil diposting");
        }
        setLogModalOpen(false);
        setEditing(null);
      } catch (err) {
        await api.removeFiles("diary-photos", uploaded);
        failToast(err, "Gagal menyimpan diary.");
      } finally {
        setBusy(false);
      }
    }
  };

  // --- HANDLER FEED INTERACTIONS ---
  const toggleLikeReview = async (id) => {
    const cur = reviews.find((r) => r.id === id);
    if (!cur) return;
    const next = !cur.liked;
    const apply = (liked) =>
      setReviews((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, liked, likes: Math.max(0, r.likes + (liked ? 1 : -1)) } : r
        )
      );
    apply(next); // optimistis, dibatalkan bila gagal
    try {
      await api.setLike("review", id, meBase.uid, next);
    } catch (e) {
      apply(!next);
      failToast(e, "Gagal memperbarui like.");
    }
  };

  const toggleLikeDiary = async (id) => {
    const cur = diaries.find((d) => d.id === id);
    if (!cur) return;
    const next = !cur.liked;
    const apply = (liked) =>
      setDiaries((prev) =>
        prev.map((d) =>
          d.id === id ? { ...d, liked, likes: Math.max(0, d.likes + (liked ? 1 : -1)) } : d
        )
      );
    apply(next);
    try {
      await api.setLike("diary", id, meBase.uid, next);
    } catch (e) {
      apply(!next);
      failToast(e, "Gagal memperbarui like.");
    }
  };

  const handleSendReply = async (postId) => {
    const text = replyDraft.trim();
    if (!text) return;
    const kind = reviews.some((r) => r.id === postId) ? "review" : "diary";
    try {
      const row = await api.createReply(meBase.uid, kind, postId, text);
      const mapped = api.mapReply(row, ctxRef.current);
      setRepliesByPost((prev) => {
        const list = prev[postId] || [];
        if (list.some((x) => x.id === mapped.id)) return prev; // sudah masuk lewat realtime
        return { ...prev, [postId]: [...list, mapped] };
      });
      setReplyDraft("");
      showToast("Balasan terkirim");
    } catch (e) {
      failToast(e, "Gagal mengirim balasan.");
    }
  };

  const saveToWishlist = async (dish, restaurant, area) => {
    const resto = restaurants.find((r) => r.name === restaurant);
    if (!resto) {
      showToast("Tempat tidak ditemukan");
      return;
    }
    if (wantToEatList.some((item) => item.id === resto.id)) {
      showToast("Sudah ada di Lists kamu");
      return;
    }
    try {
      await api.addToWishlist(meBase.uid, resto.id, dish, "Disimpan dari Feed");
      setWantToEatList((prev) => [
        { id: resto.id, dish, restaurant, area: area || resto.area, note: "Disimpan dari Feed" },
        ...prev,
      ]);
      showToast("Disimpan ke Lists (Want-to-eat)");
    } catch (e) {
      failToast(e, "Gagal menyimpan ke Lists.");
    }
  };

  const removeFromWishlist = async (item) => {
    try {
      await api.removeFromWishlist(meBase.uid, item.id);
      setWantToEatList((prev) => prev.filter((w) => w.id !== item.id));
      showToast("Dihapus dari Lists");
    } catch (e) {
      failToast(e, "Gagal menghapus dari Lists.");
    }
  };

  // --- FEED GABUNGAN (DIARY + REVIEW) ---
  const feedItems = useMemo(() => {
    const mappedReviews = reviews.map((r) => ({ ...r, kind: "review" }));
    const mappedDiaries = diaries.map((d) => ({ ...d, kind: "diary" }));
    const combined = [];
    const maxLen = Math.max(mappedDiaries.length, mappedReviews.length);
    for (let i = 0; i < maxLen; i++) {
      if (mappedDiaries[i]) combined.push(mappedDiaries[i]);
      if (mappedReviews[i]) combined.push(mappedReviews[i]);
    }
    return combined.filter((item) => {
      if (feedAuthorFilter !== "all" && item.authorId !== feedAuthorFilter) return false;
      if (feedTypeFilter !== "all" && item.kind !== feedTypeFilter) return false;
      return true;
    });
  }, [reviews, diaries, feedAuthorFilter, feedTypeFilter]);

  // --- EXPLORE FILTERING ---
  useEffect(() => {
    setExplorePage(1);
  }, [exploreQuery, activeFilters, quickTopRated, quickNearest]);

  const resetAllFilters = () => {
    const empty = { placeTypes: [], cuisines: [], spiceLevel: null, vibes: [], budget: null };
    setActiveFilters(empty);
    setDraftFilters(empty);
    setQuickNearest(false);
    setQuickTopRated(false);
    setExploreQuery("");
  };

  const activeFilterChips = useMemo(() => {
    const chips = [];
    activeFilters.placeTypes.forEach((v) => chips.push({ key: "placeTypes", value: v }));
    activeFilters.cuisines.forEach((v) => chips.push({ key: "cuisines", value: v }));
    if (activeFilters.spiceLevel) chips.push({ key: "spiceLevel", value: activeFilters.spiceLevel });
    activeFilters.vibes.forEach((v) => chips.push({ key: "vibes", value: v }));
    if (activeFilters.budget) chips.push({ key: "budget", value: activeFilters.budget });
    return chips;
  }, [activeFilters]);

  const removeFilterChip = (chip) => {
    setActiveFilters((prev) => {
      if (Array.isArray(prev[chip.key])) {
        return { ...prev, [chip.key]: prev[chip.key].filter((x) => x !== chip.value) };
      }
      return { ...prev, [chip.key]: null };
    });
  };

  const filteredRestaurants = useMemo(() => {
    const q = exploreQuery.trim().toLowerCase();
    let list = restaurants.filter((r) => {
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.category.toLowerCase().includes(q) &&
        !r.area.toLowerCase().includes(q) &&
        !r.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (activeFilters.placeTypes.length && !activeFilters.placeTypes.includes(r.placeType)) return false;
      if (activeFilters.cuisines.length && !activeFilters.cuisines.includes(r.cuisine)) return false;
      if (activeFilters.spiceLevel && r.spiceLevel !== activeFilters.spiceLevel) return false;
      if (activeFilters.vibes.length && !activeFilters.vibes.some((v) => r.vibes.includes(v))) return false;
      if (activeFilters.budget && r.priceTier !== activeFilters.budget) return false;
      if (quickTopRated && r.rating < 4.7) return false;
      return true;
    });
    if (quickNearest && userPos) {
      list = [...list].sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
    }
    return list;
  }, [restaurants, exploreQuery, activeFilters, quickNearest, quickTopRated, userPos]);

  const explorePages = Math.max(1, Math.ceil(filteredRestaurants.length / EXPLORE_PAGE_SIZE));
  const explorePageSafe = Math.min(explorePage, explorePages);

  const recommendedRestaurants = useMemo(() => {
    const likes = new Set(
      (meBase.tasteExtra?.cuisines || []).map((c) => (c === "Dessert & Kopi" ? "Coffee" : c))
    );
    const score = (r) =>
      r.reviewCount * 10 +
      (r.rating || 0) +
      (r.hours !== "Jam buka belum ada" ? 2 : 0) +
      (r.category !== "Restoran" ? 1 : 0) +
      (r.cuisine && likes.has(r.cuisine) ? 25 : 0);
    return [...restaurants].sort((a, b) => score(b) - score(a)).slice(0, 5);
  }, [restaurants, meBase.tasteExtra]);

  // --- BLEND HELPERS ---
  const activePlan = groupPlans.find((p) => p.id === activePlanId) || groupPlans[0];
  const requestedTwin = selectedTwinId ? allUsers.find((u) => u.id === selectedTwinId) || null : null;
  const requestedTwinReady = requestedTwin ? twinUsers.find((u) => u.id === requestedTwin.id) || null : null;
  const selectedTwin = requestedTwin ? requestedTwinReady : twinUsers[0] || null;
  const twinMismatchReason =
    requestedTwin && !requestedTwinReady
      ? !meBase.hasTaste
        ? "need_my_taste"
        : !(followingUserIds.includes(requestedTwin.id) && requestedTwin.followsMe)
          ? "not_mutual"
          : "need_their_taste"
      : null;

  const handleVoteRestaurant = async (restaurantId) => {
    if (!activePlan) return;
    const planId = activePlan.id;
    const before = groupPlans;
    setGroupPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== planId) return plan;
        const nextOptions = plan.options.map((opt) => {
          const withoutMe = opt.votes.filter((v) => v !== "me");
          return opt.restaurantId === restaurantId
            ? { ...opt, votes: [...withoutMe, "me"] }
            : { ...opt, votes: withoutMe };
        });
        return { ...plan, options: nextOptions, myVote: restaurantId };
      })
    );
    try {
      await api.castVote(planId, restaurantId, meBase.uid);
      showToast("Vote kamu tersimpan");
    } catch (e) {
      setGroupPlans(before);
      failToast(e, "Vote gagal disimpan.");
    }
  };

  const handleAddPlanOption = async (r) => {
    if (!activePlan || activePlan.options.some((o) => o.restaurantId === r.id)) return;
    try {
      await api.addPlanOption(activePlan.id, r.id);
      await api.castVote(activePlan.id, r.id, meBase.uid);
      const entries = await api.loadPlans();
      setGroupPlans(entries.map((e) => api.mapPlan(e, meBase.uid)));
      setSuggestRestoOpen(false);
      showToast(`${r.name} ditambahkan ke voting`);
    } catch (e) {
      failToast(e, "Hanya pembuat rencana yang bisa menambah pilihan.");
    }
  };

  const handleCreateGroupPlan = async (e) => {
    e.preventDefault();
    if (busy) return;
    const memberUids = newPlanMembers.filter((id) => mutualUsers.some((u) => u.id === id));
    if (!memberUids.length) {
      showToast("Pilih minimal satu teman (saling follow)");
      return;
    }
    const area = newPlanArea.trim() || "Bandung";
    const areaKey = area.toLowerCase();
    const pool = restaurants.filter((r) => r.area.toLowerCase().includes(areaKey));
    const pickFrom = (pool.length >= 3 ? pool : restaurants).slice();
    pickFrom.sort(
      (a, b) =>
        b.reviewCount * 10 + (b.rating || 0) + (b.hours !== "Jam buka belum ada" ? 2 : 0) -
        (a.reviewCount * 10 + (a.rating || 0) + (a.hours !== "Jam buka belum ada" ? 2 : 0))
    );
    const options = pickFrom.slice(0, 3).map((r) => r.id);
    // titik temu selera: hanya dari taste yang boleh dibaca & dibagikan
    let commonGround = "Gurih, pedas sedang, dan tempat santai buat ngobrol";
    if (newPlanShareTaste) {
      const lvls = [
        ...(meBase.hasTaste ? [meBase.tasteLevels] : []),
        ...memberUids.map((id) => allUsers.find((u) => u.id === id)?.tasteLevels).filter(Boolean),
      ];
      if (lvls.length) {
        const avg = (k) => lvls.reduce((sum, l) => sum + l[k], 0) / lvls.length;
        const parts = [];
        if (avg("savory") >= 3.5) parts.push("gurih");
        if (avg("spicy") >= 3.5) parts.push("pedas");
        else if (avg("spicy") <= 2) parts.push("tidak terlalu pedas");
        if (avg("sweet") >= 3.5) parts.push("manis");
        commonGround = parts.length ? `Selera grup: ${parts.join(", ")}` : "Selera grup beragam, pilih tempat yang santai";
      } else {
        commonGround = "Selera grup beragam, pilih tempat yang santai";
      }
    }
    setBusy(true);
    try {
      const planId = await api.createPlan(meBase.uid, {
        title: newPlanTitle.trim() || "Makan bareng",
        scheduledAt: api.parsePlanDate(newPlanTime),
        area,
        shareTaste: newPlanShareTaste,
        commonGround,
        memberUids,
        restaurantIds: options,
      });
      const entries = await api.loadPlans();
      setGroupPlans(entries.map((en) => api.mapPlan(en, meBase.uid)));
      setActivePlanId(planId);
      setSuggestRestoOpen(false);
      setGroupStep("vote");
      showToast("Grup makan bareng dibuat");
    } catch (err) {
      failToast(err, "Gagal membuat rencana.");
    } finally {
      setBusy(false);
    }
  };

  // --- PROFIL AKTIF (SENDIRI VS ORANG LAIN) ---
  const viewedUser = viewingUserId ? allUsers.find((u) => u.id === viewingUserId) : null;
  const isOwnProfile = !viewedUser;

  const activeProfileReviews = useMemo(() => {
    const targetId = isOwnProfile ? "me" : viewedUser.id;
    return reviews.filter((r) => r.authorId === targetId);
  }, [reviews, isOwnProfile, viewedUser]);

  const activeProfileDiaries = useMemo(() => {
    const targetId = isOwnProfile ? "me" : viewedUser.id;
    return diaries.filter((d) => d.authorId === targetId);
  }, [diaries, isOwnProfile, viewedUser]);

  // ==========================================================================
  // LAYAR OPSIONAL: AUTH & TASTE PROFILE ONBOARDING
  // ==========================================================================
  const toastEl = toast ? (
    <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6">
      <div className="rounded-full bg-[#1E1B18] px-4 py-2.5 text-xs font-bold text-white shadow-lg">
        {toast}
      </div>
    </div>
  ) : null;

  const recoveryEl = recoveryModal ? (
    <ModalOverlay onClose={() => !recoveryModal.mandatory && setRecoveryModal(null)}>
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF3D7] text-[#8A5A00]">
        <KeyRound className="h-6 w-6" />
      </div>
      <h2 className="mt-3 text-base font-extrabold text-[#1E1B18]">Simpan kode pemulihanmu</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
        Kode ini satu-satunya cara mereset password kalau kamu lupa. Kode hanya tampil sekali, jadi simpan di tempat
        aman (catatan, pengelola password, atau screenshot yang tidak dibagikan).
      </p>
      <div className="mt-3 select-all break-all rounded-2xl border border-[#EFE7D8] bg-[#FAF6EE] p-4 text-center font-mono text-sm font-bold tracking-wider text-[#1E1B18]">
        {recoveryModal.code}
      </div>
      <button
        type="button"
        onClick={() => copyText(recoveryModal.code, "Kode pemulihan tersalin")}
        className="mt-2.5 h-11 w-full rounded-full border border-[#EFE7D8] bg-white text-xs font-extrabold text-[#1E1B18]"
      >
        Salin kode
      </button>
      <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[11px] leading-snug text-[#1E1B18]">
        <input
          type="checkbox"
          checked={recoverySaved}
          onChange={(e) => setRecoverySaved(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#D9462F]"
        />
        <span>Aku sudah menyimpan kode ini.</span>
      </label>
      <button
        type="button"
        disabled={!recoverySaved}
        onClick={() => setRecoveryModal(null)}
        className="mt-3 h-11 w-full rounded-full bg-[#D9462F] text-xs font-extrabold text-white disabled:opacity-40"
      >
        Lanjut
      </button>
    </ModalOverlay>
  ) : null;

  const privacyEl = privacyOpen ? (
    <ModalOverlay onClose={() => setPrivacyOpen(false)} noPadding>
      <div className="flex max-h-[88dvh] flex-col bg-white">
        <div className="relative flex h-14 shrink-0 items-center justify-center border-b border-[#EFE7D8]">
          <button
            type="button"
            onClick={() => setPrivacyOpen(false)}
            aria-label="Tutup"
            className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#FAF6EE]"
          >
            <ArrowLeft className="h-5 w-5 text-[#1E1B18]" />
          </button>
          <h2 className="text-base font-extrabold text-[#D9462F]">Kebijakan Privasi</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          <PrivacyPolicy />
        </div>
      </div>
    </ModalOverlay>
  ) : null;

  if (screen === "boot") {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center">
        <div
          role="status"
          aria-label="Memuat"
          className="h-9 w-9 animate-spin rounded-full border-4 border-[#EFE7D8] border-t-[#D9462F]"
        />
      </div>
    );
  }

  if (screen === "auth") {
    const isRegister = authMode === "register";
    const isReset = authMode === "reset";
    const inputCls =
      "mt-1 h-11 w-full rounded-xl border border-[#1E1B18] bg-white px-3.5 text-[13px] font-medium text-[#1E1B18] outline-none placeholder:text-[#A8A29E] focus:border-[#D9462F]";
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex flex-col items-center justify-center px-5 py-8">
        <img
          src="/images/bitebox-lockup.png"
          alt="bitebox"
          className="mb-5 h-auto w-[230px] select-none"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="w-full max-w-[342px] rounded-[28px] border border-[#EFE7D8] bg-white px-6 pb-5 pt-6 shadow-[0_2px_10px_rgba(30,27,24,0.06)]">
          <h1 className="text-center text-2xl font-extrabold text-[#1E1B18]">
            {isReset ? "Reset Password" : isRegister ? "Register" : "Log In"}
          </h1>
          <p className="mt-1.5 text-center text-xs font-medium text-[#1E1B18]">
            {isReset
              ? "Masukkan username, kode pemulihan yang kamu simpan saat mendaftar, dan password baru."
              : isRegister
                ? "Create your account to start sharing your food journey."
                : "Welcome Back! Please enter your details."}
          </p>
          <form onSubmit={handleAuthSubmit} className="mt-5">
            <label className="text-xs font-bold text-[#1E1B18]">Username</label>
            <input
              type="text"
              value={authUsername}
              onChange={(e) => setAuthUsername(e.target.value.toLowerCase())}
              placeholder="Enter your username"
              autoComplete="username"
              autoCapitalize="none"
              maxLength={20}
              required
              className={inputCls}
            />
            {isRegister && (
              <p className="mt-1 text-[10px] text-[#78716C]">3–20 characters: lowercase letters, numbers, underscore.</p>
            )}
            {isReset && (
              <>
                <label className="mt-3.5 block text-xs font-bold text-[#1E1B18]">Kode pemulihan</label>
                <input
                  type="text"
                  value={authCode}
                  onChange={(e) => setAuthCode(e.target.value.toUpperCase())}
                  placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  required
                  className={`${inputCls} font-mono text-xs tracking-wide`}
                />
              </>
            )}
            <label className="mt-3.5 block text-xs font-bold text-[#1E1B18]">
              {isReset ? "Password baru" : "Password"}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete={isRegister || isReset ? "new-password" : "current-password"}
                minLength={isRegister || isReset ? 8 : undefined}
                maxLength={72}
                required
                className={`${inputCls} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center text-[#1E1B18]"
              >
                {showPassword ? <Eye className="h-[18px] w-[18px]" /> : <EyeOff className="h-[18px] w-[18px]" />}
              </button>
            </div>
            {(isRegister || isReset) && <p className="mt-1 text-[10px] text-[#78716C]">Minimum 8 characters.</p>}
            {!isRegister && !isReset && (
              <div className="mt-1.5 text-right">
                <button
                  type="button"
                  onClick={() => setAuthMode("reset")}
                  className="text-[11px] font-semibold text-[#D9462F]"
                >
                  Forgot Password?
                </button>
              </div>
            )}
            {isRegister && (
              <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-[11px] leading-snug text-[#1E1B18]">
                <input
                  type="checkbox"
                  checked={authConsent}
                  onChange={(e) => setAuthConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#D9462F]"
                />
                <span>
                  Saya menyetujui{" "}
                  <button
                    type="button"
                    onClick={() => setPrivacyOpen(true)}
                    className="font-bold text-[#D9462F] underline"
                  >
                    Kebijakan Privasi
                  </button>{" "}
                  BiteBox.
                </span>
              </label>
            )}
            <button
              type="submit"
              disabled={authBusy}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-[#B73E28] text-base font-extrabold text-white transition hover:bg-[#A33523] disabled:opacity-70"
            >
              {authBusy ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : isReset ? (
                "Reset Password"
              ) : isRegister ? (
                "Register"
              ) : (
                "Login"
              )}
            </button>
          </form>
          <p className="mt-3.5 text-center text-xs font-medium text-[#1E1B18]">
            {isReset ? (
              <button type="button" onClick={() => setAuthMode("login")} className="font-semibold text-[#D9462F]">
                Back to Log In
              </button>
            ) : (
              <>
                {isRegister ? "Already have an account? " : "Don’t have account? "}
                <button
                  type="button"
                  onClick={() => setAuthMode(isRegister ? "login" : "register")}
                  className="font-semibold text-[#D9462F]"
                >
                  {isRegister ? "Log In" : "Register"}
                </button>
              </>
            )}
          </p>
        </div>
        {privacyEl}
        {toastEl}
      </div>
    );
  }

  if (screen === "taste") {
    return (
      <>
        <TasteWizard
          initial={{ levels: meBase.tasteLevels, extra: meBase.tasteExtra || {} }}
          isFirstRun={!meBase.hasTaste}
          username={meBase.username}
          saving={busy}
          onSkip={() => setScreen("app")}
          onClose={() => setScreen("app")}
          onShare={(text) => shareText("Taste Card BiteBox", text)}
          onSave={async ({ levels, extra }) => {
            if (busy) return;
            setBusy(true);
            try {
              await api.saveTaste(meBase.uid, levels, extra);
              setTasteByUid((prev) => ({
                ...prev,
                [meBase.uid]: { user_id: meBase.uid, scores: { ...extra, ...levels } },
              }));
              setMe((prev) => ({ ...prev, tasteLevels: levels, tasteExtra: extra, hasTaste: true }));
              setScreen("app");
              showToast("Taste Profile disimpan");
            } catch (e) {
              failToast(e, "Gagal menyimpan Taste Profile.");
            } finally {
              setBusy(false);
            }
          }}
        />
        {recoveryEl}
        {toastEl}
      </>
    );
  }

  // ==========================================================================
  // RENDER KARTU REVIEW (GAMBAR DIPERKECIL + KLIK LIGHTBOX — TUGAS E)
  // ==========================================================================
  const renderReviewCard = (rev, showAuthor = true) => {
    const postReplies = repliesByPost[rev.id] || [];
    const isReplyOpen = openReplyPostId === rev.id;
    const authorAvatar = getAvatarMedia(rev.authorId, rev.authorInitials);
    return (
      <article
        key={rev.id}
        className="rounded-2xl border border-[#EFE7D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,27,24,0.04)] transition-colors duration-150 hover:border-[#DFD3BF]"
      >
        {showAuthor && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => openUserProfile(rev.authorId)}
              className="flex min-w-0 items-center gap-2.5 text-left group"
            >
              <UserAvatar
                src={authorAvatar.src}
                fallback={authorAvatar.fallback}
                alt={rev.authorName}
                sizeClass="h-9 w-9"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-extrabold text-[#1E1B18] group-hover:text-[#D9462F]">
                    {rev.authorName}
                  </span>
                  <span className="rounded-full bg-[#FDEEEB] px-2 py-0.5 text-[10px] font-bold text-[#D9462F]">
                    Review
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#78716C]">
                  @{rev.authorUsername} · {rev.timeAgo}
                </p>
              </div>
            </button>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FDF3D7] px-2.5 py-1 text-xs font-extrabold text-[#8A5A00]">
              <Star className="h-3 w-3 fill-[#E8B849] text-[#E8B849]" /> {rev.rating.toFixed(1)}
            </span>
          </div>
        )}

        {/* Lokasi & Tanggal */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#78716C]">
          <button
            type="button"
            onClick={() => {
              const found = restaurants.find((r) => r.id === rev.restaurantId);
              if (found) setSelectedRestaurant(found);
            }}
            className="inline-flex min-w-0 items-center gap-1 font-semibold hover:text-[#D9462F]"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D9462F]" />
            <span className="truncate">
              {rev.restaurantName} · {rev.area}
            </span>
          </button>
          <span className="shrink-0">{rev.date}</span>
        </div>

        {/* Judul Menu & Teks Review sebagai fokus utama */}
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#1E1B18]">{rev.dishName}</h3>
          {!showAuthor && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FDF3D7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#8A5A00]">
              ★ {rev.rating.toFixed(1)}/5
            </span>
          )}
        </div>

        <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#44403C]">
          {rev.text}
        </p>

        {/* Tag menu yang dipesan */}
        {rev.orderedDishes && rev.orderedDishes.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {rev.orderedDishes.map((dish) => (
              <span
                key={dish}
                className="inline-flex items-center gap-1 rounded-lg bg-[#FAF6EE] px-2 py-1 text-[10px] font-bold text-[#57534E]"
              >
                <Utensils className="h-2.5 w-2.5 text-[#D9462F]" /> {dish}
              </span>
            ))}
          </div>
        )}

        {/* Foto review: satu atau lebih (geser), klik untuk Lightbox */}
        {rev.image && !rev.photoless && (
          <div className="relative mt-3">
            <div
              className={`flex gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar ${
                (rev.images || []).length > 1 ? "" : "block"
              }`}
            >
              {((rev.images || []).length ? rev.images : [rev.image]).map((src, i, arr) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      src,
                      caption: `${rev.dishName} di ${rev.restaurantName} (${rev.rating.toFixed(1)}/5)`,
                    })
                  }
                  className={`group relative block shrink-0 snap-center overflow-hidden rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] text-left ${
                    arr.length > 1 ? "w-[86%]" : "w-full"
                  }`}
                >
                  <img
                    src={src}
                    alt={rev.dishName}
                    className="h-40 sm:h-44 w-full object-cover transition duration-200 group-hover:scale-[1.02]"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#1E1B18]/70 px-2.5 py-1 text-[10px] font-bold text-white">
                    <ZoomIn className="h-3 w-3" /> {arr.length > 1 ? `${i + 1}/${arr.length}` : "Perbesar"}
                  </span>
                </button>
              ))}
            </div>
            {rev.authorId === "me" && (
              <button
                type="button"
                onClick={() => openEditReview(rev)}
                className="absolute right-2.5 top-2.5 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-extrabold text-[#D9462F] shadow"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit review
              </button>
            )}
          </div>
        )}

        {/* Tag Rasa */}
        {rev.tags && rev.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {rev.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#627550] px-2.5 py-0.5 text-[10px] font-bold text-white"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Bar Aksi (target sentuh >= 44px) */}
        <div className="mt-3 flex items-center justify-between border-t border-[#F4EFE4] pt-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleLikeReview(rev.id)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
                rev.liked ? "text-[#D9462F]" : "text-[#78716C] hover:bg-[#FAF6EE]"
              }`}
            >
              <Heart className={`h-4 w-4 ${rev.liked ? "fill-[#D9462F]" : ""}`} />
              {rev.likes}
            </button>
            <button
              type="button"
              onClick={() => setOpenReplyPostId(isReplyOpen ? null : rev.id)}
              className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#78716C] hover:bg-[#FAF6EE]"
            >
              <MessageCircle className="h-4 w-4" />
              {postReplies.length}
            </button>
            <button
              type="button"
              onClick={() =>
                shareText("Review BiteBox", `${rev.dishName} di ${rev.restaurantName} — ${rev.rating.toFixed(1)}/5\n"${rev.text}"`)
              }
              aria-label="Bagikan review"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE]"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
          {rev.authorId === "me" && (
            <button
              type="button"
              onClick={() => setConfirmDelete({ kind: "review", id: rev.id })}
              aria-label="Hapus review"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE] hover:text-[#D9462F]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => saveToWishlist(rev.dishName, rev.restaurantName, rev.area)}
            aria-label="Simpan ke Lists"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE] hover:text-[#D9462F]"
          >
            <Bookmark className="h-4 w-4" />
          </button>
        </div>

        {/* Laci Balasan Inline */}
        {isReplyOpen && (
          <div className="mt-2 space-y-2.5 border-t border-[#F4EFE4] pt-3">
            {postReplies.map((rep) => {
              const repAvatar = getAvatarMedia(rep.authorId, rep.authorInitials);
              return (
                <div key={rep.id} className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => openUserProfile(rep.authorId)}
                    className="shrink-0"
                  >
                    <UserAvatar
                      src={repAvatar.src}
                      fallback={repAvatar.fallback}
                      alt={rep.authorName}
                      sizeClass="h-7 w-7"
                    />
                  </button>
                  <div className="min-w-0 flex-1 rounded-xl bg-[#FAF6EE] px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openUserProfile(rep.authorId)}
                        className="text-[11px] font-extrabold text-[#1E1B18] hover:text-[#D9462F]"
                      >
                        {rep.authorName}
                      </button>
                      <span className="text-[10px] text-[#78716C]">{rep.timeAgo}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#44403C]">{rep.text}</p>
                  </div>
                </div>
              );
            })}
            <div className="flex gap-2">
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendReply(rev.id);
                }}
                placeholder={`Balas ${rev.authorName}...`}
                className="h-11 min-w-0 flex-1 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] px-4 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => handleSendReply(rev.id)}
                className="h-11 shrink-0 rounded-full bg-[#D9462F] px-4 text-xs font-bold text-white hover:bg-[#C13A24]"
              >
                Kirim
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  // ==========================================================================
  // RENDER KARTU DIARY (GAYA THREAD / SUBSTACK — BEDA DARI REVIEW)
  // ==========================================================================
  const renderDiaryCard = (dia) => {
    const postReplies = repliesByPost[dia.id] || [];
    const isReplyOpen = openReplyPostId === dia.id;
    const authorAvatar = getAvatarMedia(dia.authorId, dia.authorInitials);
    return (
      <article
        key={dia.id}
        className="rounded-2xl border border-[#EFE7D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,27,24,0.04)] transition-colors duration-150 hover:border-[#DFD3BF]"
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => openUserProfile(dia.authorId)}
            className="flex min-w-0 items-center gap-2.5 text-left group"
          >
            <UserAvatar
              src={authorAvatar.src}
              fallback={authorAvatar.fallback}
              alt={dia.authorName}
              sizeClass="h-9 w-9"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-extrabold text-[#1E1B18] group-hover:text-[#D9462F]">
                  {dia.authorName}
                </span>
                <span className="rounded-full bg-[#FDF3D7] px-2 py-0.5 text-[10px] font-bold text-[#8A5A00]">
                  Diary
                </span>
              </div>
              <p className="truncate text-[11px] text-[#78716C]">
                @{dia.authorUsername} · {dia.timeAgo}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setActiveDiaryThread(dia)}
            className="h-9 rounded-full px-3 text-[11px] font-bold text-[#78716C] hover:bg-[#FAF6EE] hover:text-[#1E1B18]"
          >
            Buka thread
          </button>
        </div>

        {dia.title && (
          <h3 className="mt-2.5 text-sm font-extrabold text-[#1E1B18]">{dia.title}</h3>
        )}
        <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#44403C]">
          {dia.text}
        </p>

        {/* Tag tempat opsional */}
        {dia.taggedPlaces && dia.taggedPlaces.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {dia.taggedPlaces.map((place) => (
              <span
                key={place}
                className="inline-flex items-center gap-1 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] px-2.5 py-1 text-[10px] font-bold text-[#57534E]"
              >
                <MapPin className="h-3 w-3 text-[#D9462F]" /> {place}
              </span>
            ))}
          </div>
        )}

        {/* Kartu Kurasi Horizontal (ala Substack) jika ada */}
        {dia.curatedCards && dia.curatedCards.length > 0 ? (
          <HScroll className="mt-3" fade="#FFFFFF" innerClassName="gap-3 pb-1">
            {dia.curatedCards.map((card, i) => (
              <div
                key={i}
                onClick={() => {
                  const found = restaurants.find((r) => r.id === card.restaurantId);
                  if (found) setSelectedRestaurant(found);
                }}
                className="w-[240px] shrink-0 snap-start cursor-pointer overflow-hidden rounded-xl border border-[#EFE7D8] bg-[#FAF6EE]"
              >
                <img src={card.image} alt={card.title} className="h-28 w-full object-cover" />
                <div className="p-3">
                  <p className="truncate text-xs font-extrabold text-[#1E1B18]">{card.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#78716C]">{card.subtitle}</p>
                </div>
              </div>
            ))}
          </HScroll>
        ) : dia.images && dia.images.length > 0 ? (
          <div
            className={`mt-3 grid gap-2 ${
              dia.images.length === 2 ? "grid-cols-2" : "grid-cols-1"
            }`}
          >
            {dia.images.map((src, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setLightboxImage({ src, caption: dia.title || dia.text })}
                className="overflow-hidden rounded-xl border border-[#EFE7D8]"
              >
                <img
                  src={src}
                  alt="Foto diary"
                  className="h-40 w-full object-cover hover:scale-[1.02] transition duration-200"
                />
              </button>
            ))}
          </div>
        ) : null}

        {/* Aksi Diary */}
        <div className="mt-3 flex items-center justify-between border-t border-[#F4EFE4] pt-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleLikeDiary(dia.id)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
                dia.liked ? "text-[#D9462F]" : "text-[#78716C] hover:bg-[#FAF6EE]"
              }`}
            >
              <Heart className={`h-4 w-4 ${dia.liked ? "fill-[#D9462F]" : ""}`} />
              {dia.likes}
            </button>
            <button
              type="button"
              onClick={() => setOpenReplyPostId(isReplyOpen ? null : dia.id)}
              className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#78716C] hover:bg-[#FAF6EE]"
            >
              <MessageCircle className="h-4 w-4" />
              {postReplies.length}
            </button>
            {dia.authorId === "me" && (
              <>
                <button
                  type="button"
                  onClick={() => openEditDiary(dia)}
                  aria-label="Edit diary"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE] hover:text-[#D9462F]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete({ kind: "diary", id: dia.id })}
                  aria-label="Hapus diary"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE] hover:text-[#D9462F]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => shareText(dia.title || "Diary BiteBox", `${dia.title ? dia.title + "\n" : ""}${dia.text.slice(0, 200)}`)}
            aria-label="Bagikan"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE]"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        {/* Balasan Inline */}
        {isReplyOpen && (
          <div className="mt-2 space-y-2.5 border-t border-[#F4EFE4] pt-3">
            {postReplies.map((rep) => {
              const repAvatar = getAvatarMedia(rep.authorId, rep.authorInitials);
              return (
                <div key={rep.id} className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => openUserProfile(rep.authorId)}
                    className="shrink-0"
                  >
                    <UserAvatar
                      src={repAvatar.src}
                      fallback={repAvatar.fallback}
                      alt={rep.authorName}
                      sizeClass="h-7 w-7"
                    />
                  </button>
                  <div className="min-w-0 flex-1 rounded-xl bg-[#FAF6EE] px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openUserProfile(rep.authorId)}
                        className="text-[11px] font-extrabold text-[#1E1B18] hover:text-[#D9462F]"
                      >
                        {rep.authorName}
                      </button>
                      <span className="text-[10px] text-[#78716C]">{rep.timeAgo}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#44403C]">{rep.text}</p>
                  </div>
                </div>
              );
            })}
            <div className="flex gap-2">
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendReply(dia.id);
                }}
                placeholder={`Balas ${dia.authorName}...`}
                className="h-11 min-w-0 flex-1 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] px-4 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => handleSendReply(dia.id)}
                className="h-11 shrink-0 rounded-full bg-[#D9462F] px-4 text-xs font-bold text-white hover:bg-[#C13A24]"
              >
                Kirim
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  // ==========================================================================
  // RENDER HALAMAN PROFIL (IDENTIK UNTUK PROFIL SENDIRI & ORANG LAIN)
  // ==========================================================================
  const renderProfileView = () => {
    const profileObj = isOwnProfile ? me : viewedUser;
    const currentTab = isOwnProfile ? profileSubTab : otherProfileTab;
    const setCurrentTab = isOwnProfile ? setProfileSubTab : setOtherProfileTab;

    const reviewsCount = activeProfileReviews.length;
    const followersCount = isOwnProfile ? myFollowersList.length : profileObj.followersCount;
    const followingCount = isOwnProfile ? myFollowingList.length : profileObj.followingCount;

    const isFollowingViewed = !isOwnProfile && followingUserIds.includes(profileObj.id);
    const isMutualViewed = !isOwnProfile && profileObj.followsMe && isFollowingViewed;

    const tasteBadges = isOwnProfile
      ? [
          { label: `Spicy ${me.tasteLevels.spicy}/5`, bg: "bg-[#D9462F] text-white" },
          { label: `Sweet ${me.tasteLevels.sweet}/5`, bg: "bg-[#E8B849] text-[#1E1B18]" },
          { label: `Savory ${me.tasteLevels.savory}/5`, bg: "bg-[#627550] text-white" },
        ]
      : [
          { label: profileObj.tasteChips[0] || "Spicy", bg: "bg-[#D9462F] text-white" },
          { label: profileObj.tasteChips[1] || "Sweet", bg: "bg-[#E8B849] text-[#1E1B18]" },
          { label: profileObj.tasteChips[2] || "Savory", bg: "bg-[#627550] text-white" },
        ];

    const profileLists = isOwnProfile ? wantToEatList : profileObj.lists || [];

    return (
      <div className="space-y-4">
        {/* Bar Kembali khusus saat melihat profil orang lain */}
        {!isOwnProfile && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewingUserId(null)}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#EFE7D8] bg-white px-4 text-xs font-extrabold text-[#1E1B18] hover:bg-[#FAF6EE]"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali ke Profil Saya
            </button>
            {profileObj.matchScore != null && (
              <span className="rounded-full bg-[#EEF6F0] px-3 py-1 text-xs font-extrabold text-[#3D7A5E]">
                {profileObj.matchScore}% Taste Match
              </span>
            )}
          </div>
        )}

        {/* Kartu Header Profil (Avatar z-20 di depan cover, statistik aman di area putih) */}
        <section className="overflow-hidden rounded-3xl border border-[#EFE7D8] bg-white shadow-[0_1px_3px_rgba(30,27,24,0.04)]">
          {/* Cover Banner */}
          <div className="relative z-0 h-32 sm:h-40 w-full overflow-hidden bg-[#1E1B18]">
            <img
              src={profileObj.coverImage}
              alt="Cover makanan"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="px-4 pb-5 sm:px-6">
            {/* Baris Avatar + Statistik (Reviews | Followers | Following) */}
            <div className="flex items-start justify-between gap-3">
              <UserAvatar
                src={profileObj.avatar}
                fallback={profileObj.avatarFallback}
                alt={profileObj.displayName}
                sizeClass="h-20 w-20 sm:h-24 sm:w-24"
                className="relative z-20 -mt-10 sm:-mt-12 border-4 border-white shadow-sm"
              />

              <div className="flex flex-1 items-center justify-end gap-1 sm:gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentTab("Reviews")}
                  className="min-h-[44px] min-w-[60px] rounded-xl px-2 py-1 text-center hover:bg-[#FAF6EE] transition"
                >
                  <p className="text-sm sm:text-base font-extrabold text-[#1E1B18]">
                    {reviewsCount}
                  </p>
                  <p className="text-[11px] font-medium text-[#78716C]">Reviews</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isOwnProfile) {
                      openConnectionsModal("followers");
                    } else {
                      showToast(`${profileObj.displayName} punya ${followersCount} followers`);
                    }
                  }}
                  className="min-h-[44px] min-w-[64px] rounded-xl px-2 py-1 text-center hover:bg-[#FAF6EE] transition"
                >
                  <p className="text-sm sm:text-base font-extrabold text-[#1E1B18]">
                    {followersCount}
                  </p>
                  <p className="text-[11px] font-medium text-[#78716C]">Followers</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isOwnProfile) {
                      openConnectionsModal("following");
                    } else {
                      showToast(`${profileObj.displayName} mengikuti ${followingCount} akun`);
                    }
                  }}
                  className="min-h-[44px] min-w-[64px] rounded-xl px-2 py-1 text-center hover:bg-[#FAF6EE] transition"
                >
                  <p className="text-sm sm:text-base font-extrabold text-[#1E1B18]">
                    {followingCount}
                  </p>
                  <p className="text-[11px] font-medium text-[#78716C]">Following</p>
                </button>
              </div>
            </div>

            {/* Identitas, Bio, Taste Profile, Lokasi */}
            <div className="mt-3">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold text-[#1E1B18]">{profileObj.displayName}</h1>
                {isMutualViewed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF6F0] px-2 py-0.5 text-[10px] font-extrabold text-[#3D7A5E]">
                    <ArrowLeftRight className="h-3 w-3" /> Mutual
                  </span>
                )}
              </div>
              <p className="text-xs text-[#78716C]">@{profileObj.username}</p>
              <p className="mt-2 text-xs sm:text-sm text-[#1E1B18]">{profileObj.bio}</p>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[#78716C]">Taste Profile:</span>
                {tasteBadges.map((b) => (
                  <span
                    key={b.label}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${b.bg}`}
                  >
                    {b.label}
                  </span>
                ))}
                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => (me.hasTaste ? setTasteCardOpen(true) : setScreen("taste"))}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-[#D9462F]/40 bg-white px-2.5 text-[10px] font-extrabold text-[#D9462F] hover:bg-[#FDEEEB]"
                  >
                    <Sparkles className="h-3 w-3" /> {me.hasTaste ? "Lihat Taste Card" : "Buat Taste Card"}
                  </button>
                )}
              </div>

              <p className="mt-2 inline-flex items-center gap-1 text-xs text-[#78716C]">
                <MapPin className="h-3.5 w-3.5 text-[#D9462F]" />
                {profileObj.location}
              </p>
            </div>

            {/* Tombol Aksi Profil (Sendiri vs Orang Lain) */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditForm({
                        displayName: me.displayName,
                        username: me.username,
                        bio: me.bio,
                        location: me.location,
                      });
                      setEditProfileOpen(true);
                    }}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24] transition"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => shareText("Profil BiteBox", `Ikuti @${me.username} di BiteBox`)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#D9462F] bg-white text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB] transition"
                  >
                    <Share2 className="h-3.5 w-3.5" /> Share Profile
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => toggleFollowUser(profileObj)}
                    className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full text-xs font-extrabold transition ${
                      isMutualViewed
                        ? "border border-[#CFE3D5] bg-[#EEF6F0] text-[#3D7A5E]"
                        : isFollowingViewed
                          ? "border border-[#D6CFC2] bg-white text-[#57534E]"
                          : "bg-[#D9462F] text-white hover:bg-[#C13A24]"
                    }`}
                  >
                    {isMutualViewed ? (
                      <>
                        <ArrowLeftRight className="h-3.5 w-3.5" /> Mutual
                      </>
                    ) : isFollowingViewed ? (
                      "Following"
                    ) : profileObj.followsMe ? (
                      "Follow Back"
                    ) : (
                      "Follow"
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTwinId(profileObj.id);
                      setBlendMode("twin");
                      setActiveTab("Blend");
                    }}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#D9462F] bg-white text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB] transition"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Lihat Taste Match
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Top 4 Signature */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold text-[#1E1B18]">Top 4 Signature</h2>
            <span className="text-[11px] font-medium text-[#78716C]">Favorit Sepanjang Masa</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {profileObj.topPicks.map((pick) => (
              <div
                key={pick.id}
                className="overflow-hidden rounded-2xl border border-[#EFE7D8] bg-white"
              >
                <img src={pick.image} alt={pick.dish} className="h-24 w-full object-cover" />
                <div className="p-2.5">
                  <p className="truncate text-xs font-extrabold text-[#1E1B18]">{pick.dish}</p>
                  <p className="truncate text-[10px] text-[#78716C]">{pick.place}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3 Tab Profil: Reviews | Diary | Lists */}
        <div className="grid grid-cols-3 border-b border-[#EFE7D8] bg-[#FAF6EE]">
          {[
            { id: "Reviews", count: activeProfileReviews.length },
            { id: "Diary", count: activeProfileDiaries.length },
            { id: "Lists", count: profileLists.length },
          ].map((tab) => {
            const active = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`flex h-11 items-center justify-center gap-1.5 border-b-2 text-xs font-extrabold transition ${
                  active
                    ? "border-[#D9462F] text-[#1E1B18]"
                    : "border-transparent text-[#78716C] hover:text-[#1E1B18]"
                }`}
              >
                {tab.id}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-[#FDEEEB] text-[#D9462F]" : "bg-[#EFE7D8] text-[#78716C]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Isi Tab Profil */}
        {currentTab === "Reviews" && (
          <div className="space-y-4">
            {activeProfileReviews.length === 0 ? (
              <div className="rounded-2xl border border-[#EFE7D8] bg-white p-6 text-center">
                <p className="text-sm font-extrabold text-[#1E1B18]">Belum ada review</p>
                <p className="mt-1 text-xs text-[#78716C]">
                  {isOwnProfile
                    ? "Mulai catat restoran yang baru kamu coba."
                    : `${profileObj.displayName} belum memposting review.`}
                </p>
              </div>
            ) : (
              activeProfileReviews.map((rev) => renderReviewCard(rev, false))
            )}
          </div>
        )}

        {currentTab === "Diary" && (
          <div className="space-y-4">
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => openLogDishModal("diary")}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D9462F] bg-[#FDEEEB]/50 text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB]"
              >
                <Plus className="h-4 w-4" /> Tulis Diary Baru
              </button>
            )}
            {activeProfileDiaries.length === 0 ? (
              <div className="rounded-2xl border border-[#EFE7D8] bg-white p-6 text-center">
                <p className="text-sm font-extrabold text-[#1E1B18]">Belum ada diary</p>
                <p className="mt-1 text-xs text-[#78716C]">
                  Catatan bebas atau daftar rekomendasi akan muncul di sini.
                </p>
              </div>
            ) : (
              activeProfileDiaries.map((dia) => renderDiaryCard(dia))
            )}
          </div>
        )}

        {currentTab === "Lists" && (
          <div className="space-y-3">
            {profileLists.length === 0 ? (
              <div className="rounded-2xl border border-[#EFE7D8] bg-white p-6 text-center">
                <p className="text-sm font-extrabold text-[#1E1B18]">Wishlist masih kosong</p>
                <p className="mt-1 text-xs text-[#78716C]">
                  Simpan makanan dari Feed atau Explore supaya tidak lupa dicoba.
                </p>
              </div>
            ) : (
              profileLists.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#EFE7D8] bg-white p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#1E1B18]">{item.dish}</p>
                    <p className="text-xs text-[#78716C]">
                      {item.restaurant} · {item.area}
                    </p>
                    {item.note && (
                      <p className="mt-1 text-[11px] text-[#57534E]">{item.note}</p>
                    )}
                  </div>
                  {isOwnProfile && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const found = restaurants.find((r) => r.name === item.restaurant) || null;
                          openLogDishModal("review", found, item.dish);
                        }}
                        className="h-10 rounded-full bg-[#D9462F] px-4 text-xs font-bold text-white hover:bg-[#C13A24]"
                      >
                        Sudah Dicoba · Review
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeFromWishlist(item);
                        }}
                        aria-label="Hapus dari wishlist"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EFE7D8] text-[#78716C] hover:bg-[#FAF6EE]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // RENDER SHELL UTAMA (DESKTOP SIDEBAR + MOBILE BOTTOM NAV)
  // ==========================================================================
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF6EE] text-[#1E1B18] font-sans">
      <div className="mx-auto flex max-w-6xl">
        {/* LEFT SIDEBAR (DESKTOP >= 768px) */}
        <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col justify-between border-r border-[#EFE7D8] bg-white px-4 py-6 sticky top-0 h-screen">
          <div>
            <button
              type="button"
              onClick={() => {
                setViewingUserId(null);
                setActiveTab("Feed");
              }}
              className="flex items-center gap-2.5 px-2"
            >
              <BrandLogo sizeClass="h-11 w-11" />
              <span className="text-xl font-extrabold tracking-tight text-[#D9462F]">bitebox</span>
            </button>

            <nav className="mt-6 space-y-1">
              {[
                { id: "Feed", label: "Feed", icon: Home },
                { id: "Explore", label: "Explore", icon: Compass },
                { id: "Blend", label: "Match & Blend", icon: Sparkles },
                { id: "Profil", label: "Profil", icon: User },
              ].map((nav) => {
                const Icon = nav.icon;
                const active = activeTab === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => {
                      if (nav.id === "Profil") setViewingUserId(null);
                      if (nav.id === "Blend" && activeTab !== "Blend") setSelectedTwinId(null);
                      setActiveTab(nav.id);
                    }}
                    className={`flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold transition ${
                      active
                        ? "bg-[#FDEEEB] text-[#D9462F]"
                        : "text-[#57534E] hover:bg-[#FAF6EE] hover:text-[#1E1B18]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {nav.label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => openLogDishModal("review")}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#D9462F] text-sm font-bold text-white shadow-sm transition hover:bg-[#C13A24] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              Log a Dish
            </button>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => openUserProfile("me")}
              className="flex w-full items-center gap-3 rounded-2xl border border-[#EFE7D8] bg-[#FAF6EE] p-3 text-left hover:border-[#D9462F]/40 transition"
            >
              <UserAvatar
                src={me.avatar}
                fallback={me.avatarFallback}
                alt={me.displayName}
                sizeClass="h-10 w-10"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#1E1B18]">{me.displayName}</p>
                <p className="truncate text-[10px] text-[#78716C]">{me.archetype}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-[#78716C] hover:bg-[#FAF6EE]"
            >
              <LogOut className="h-3.5 w-3.5" /> Ganti Akun
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 px-4 py-4 pb-28 sm:px-6 sm:py-6 md:pb-10">
          {/* Mobile Top Header */}
          <header className="mb-4 flex items-center justify-between md:hidden">
            <button
              type="button"
              onClick={() => {
                setViewingUserId(null);
                setActiveTab("Feed");
              }}
              className="flex items-center gap-2"
            >
              <BrandLogo sizeClass="h-10 w-10" />
              <span className="text-lg font-extrabold tracking-tight text-[#D9462F]">bitebox</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewingUserId(null);
                setActiveTab("Profil");
              }}
              aria-label="Buka Profil Saya"
              className="rounded-full"
            >
              <UserAvatar
                src={me.avatar}
                fallback={me.avatarFallback}
                alt={me.displayName}
                sizeClass="h-10 w-10"
              />
            </button>
          </header>

          {/* ============================================================== */}
          {/* TAB 1: FEED (GAYA SUBSTACK + DIARY & REVIEW)                   */}
          {/* ============================================================== */}
          {activeTab === "Feed" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-4 min-w-0">
                {/* Bar Profil Mutual di Atas (Lingkaran, klik langsung buka profil mutual) */}
                <HScroll className="-mx-2" innerClassName="gap-3 px-2 pb-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setFeedAuthorFilter("all")}
                    className="flex w-16 shrink-0 flex-col items-center gap-1.5"
                  >
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-full text-xs font-extrabold transition ${
                        feedAuthorFilter === "all"
                          ? "bg-[#D9462F] text-white ring-2 ring-[#D9462F] ring-offset-2"
                          : "bg-white border border-[#EFE7D8] text-[#D9462F]"
                      }`}
                    >
                      All
                    </span>
                    <span className="truncate w-full text-center text-[11px] font-bold text-[#1E1B18]">
                      Semua
                    </span>
                  </button>

                  {users.slice(0, 4).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => openUserProfile(u)}
                      className="flex w-16 shrink-0 flex-col items-center gap-1.5 group"
                    >
                      <UserAvatar
                        src={u.avatar}
                        fallback={u.avatarFallback}
                        alt={u.displayName}
                        sizeClass="h-14 w-14"
                        className="ring-2 ring-transparent group-hover:ring-[#D9462F] ring-offset-2 transition"
                      />
                      <span className="truncate w-full text-center text-[11px] font-semibold text-[#57534E] group-hover:text-[#D9462F]">
                        {u.displayName.split(" ")[0]}
                      </span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => openConnectionsModal("mutuals")}
                    className="flex w-16 shrink-0 flex-col items-center gap-1.5"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#D6CFC2] bg-white text-[#78716C] hover:border-[#D9462F] hover:text-[#D9462F]">
                      <Plus className="h-5 w-5" />
                    </span>
                    <span className="truncate w-full text-center text-[11px] font-semibold text-[#78716C]">
                      Teman
                    </span>
                  </button>
                </HScroll>

                {/* Pintasan buka profil mutual saat filter aktif */}
                {feedAuthorFilter !== "all" && (
                  <div className="flex items-center justify-between rounded-2xl border border-[#EFE7D8] bg-white px-4 py-2.5">
                    <span className="text-xs font-bold text-[#57534E]">
                      Menampilkan postingan{" "}
                      <strong className="text-[#1E1B18]">
                        {allUsers.find((u) => u.id === feedAuthorFilter)?.displayName}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => openUserProfile(feedAuthorFilter)}
                      className="text-xs font-extrabold text-[#D9462F] hover:underline"
                    >
                      Lihat Profil →
                    </button>
                  </div>
                )}

                {/* Banner Latest Diary */}
                {showLatestBanner && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EFE7D8] bg-white p-3.5">
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#78716C]">
                        Catatan Terakhir
                      </p>
                      <p className="truncate text-xs font-extrabold text-[#1E1B18]">
                        {diaries[0]?.title || "Bagikan cerita atau rekomendasi makanmu hari ini"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openLogDishModal("diary")}
                        className="h-9 rounded-full bg-[#D9462F] px-3.5 text-xs font-bold text-white hover:bg-[#C13A24]"
                      >
                        Tulis
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLatestBanner(false)}
                        aria-label="Tutup banner"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Filter Jenis Postingan */}
                <div className="flex items-center gap-2">
                  {[
                    { id: "all", label: "Semua" },
                    { id: "diary", label: "Diary" },
                    { id: "review", label: "Reviews" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFeedTypeFilter(f.id)}
                      className={`h-10 rounded-full px-4 text-xs font-extrabold transition ${
                        feedTypeFilter === f.id
                          ? "bg-[#1E1B18] text-white"
                          : "border border-[#EFE7D8] bg-white text-[#57534E] hover:bg-[#FAF6EE]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Daftar Postingan Feed */}
                <div className="space-y-4">
                  {feedItems.length === 0 ? (
                    <div className="rounded-2xl border border-[#EFE7D8] bg-white p-8 text-center">
                      <p className="text-sm font-extrabold text-[#1E1B18]">Belum ada postingan</p>
                      <p className="mt-1 text-xs text-[#78716C]">
                        Coba ganti filter atau tulis diary pertamamu.
                      </p>
                    </div>
                  ) : (
                    feedItems.map((item) =>
                      item.kind === "diary" ? renderDiaryCard(item) : renderReviewCard(item, true)
                    )
                  )}
                </div>
              </div>

              {/* Right Sidebar Desktop */}
              <div className="hidden lg:block lg:col-span-4 space-y-4">
                {me.hasTaste ? (
                  <TasteMini archetype={me.archetype} levels={tasteAllLevels} onOpen={() => setTasteCardOpen(true)} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setScreen("taste")}
                    className="block w-full rounded-2xl border border-dashed border-[#CFC6B2] bg-white p-4 text-left transition hover:border-[#D9462F]/50"
                  >
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#78716C]">Taste Card</span>
                    <span className="mt-2 block text-sm font-extrabold text-[#1E1B18]">Kamu belum punya Taste Card</span>
                    <span className="mt-1 block text-xs text-[#78716C]">Jawab beberapa pertanyaan, sekitar 1 menit.</span>
                    <span className="mt-3 inline-flex text-xs font-extrabold text-[#D9462F]">Buat sekarang →</span>
                  </button>
                )}

                <div className="rounded-2xl border border-[#EFE7D8] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#78716C]">
                      Food Twin Terdekat
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTwinId(null);
                        setBlendMode("twin");
                        setActiveTab("Blend");
                      }}
                      className="text-xs font-bold text-[#D9462F]"
                    >
                      Lihat
                    </button>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {twinUsers.length === 0 ? (
                      <p className="text-xs leading-relaxed text-[#78716C]">
                        {!meBase.hasTaste
                          ? "Atur Taste Profile dulu untuk melihat skor kecocokan."
                          : "Saling follow teman yang punya Taste Profile untuk lihat Food Twin."}
                      </p>
                    ) : (
                      twinUsers.slice(0, 3).map((u) => (
                        <div key={u.id} className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openUserProfile(u)}
                            className="flex min-w-0 items-center gap-2.5 text-left group"
                          >
                            <UserAvatar
                              src={u.avatar}
                              fallback={u.avatarFallback}
                              alt={u.displayName}
                              sizeClass="h-9 w-9"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-[#1E1B18] group-hover:text-[#D9462F]">
                                {u.displayName}
                              </p>
                              <p className="truncate text-[10px] text-[#78716C]">{u.tasteBadge}</p>
                            </div>
                          </button>
                          <span className="rounded-full bg-[#EEF6F0] px-2 py-0.5 text-[11px] font-extrabold text-[#3D7A5E]">
                            {u.matchScore}%
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: EXPLORE (SEARCH, FILTER SELERA, REKOMENDASI, 3 STATE)   */}
          {/* ============================================================== */}
          {activeTab === "Explore" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-extrabold text-[#1E1B18]">Explore</h1>
                  <p className="text-xs text-[#78716C]">Cari tempat makan sesuai seleramu.</p>
                </div>
              </div>

              {/* Search Bar + Tombol Filter Selera */}
              <div className="flex gap-2">
                <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#EFE7D8] bg-white px-3.5 focus-within:border-[#D9462F]">
                  <Search className="h-4 w-4 shrink-0 text-[#A8A29E]" />
                  <input
                    type="text"
                    value={exploreQuery}
                    onChange={(e) => setExploreQuery(e.target.value)}
                    placeholder="Cari restoran, masakan, atau area..."
                    className="min-w-0 flex-1 bg-transparent text-xs text-[#1E1B18] outline-none placeholder:text-[#A8A29E]"
                  />
                  {exploreQuery && (
                    <button
                      type="button"
                      onClick={() => setExploreQuery("")}
                      aria-label="Hapus pencarian"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraftFilters(activeFilters);
                    setFilterOpen(true);
                  }}
                  className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[#EFE7D8] bg-white px-4 text-xs font-extrabold text-[#1E1B18] hover:border-[#D9462F]"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#D9462F]" />
                  Filter
                  {activeFilterChips.length > 0 && (
                    <span className="rounded-full bg-[#D9462F] px-1.5 py-0.5 text-[10px] text-white">
                      {activeFilterChips.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Quick Toggles & Active Filter Chips */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuickNearest((v) => !v)}
                  className={`h-10 rounded-full px-3.5 text-xs font-bold transition ${
                    quickNearest
                      ? "bg-[#D9462F] text-white"
                      : "border border-[#EFE7D8] bg-white text-[#57534E]"
                  }`}
                >
                  Jarak Terdekat
                </button>
                <button
                  type="button"
                  onClick={openNearby}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#EFE7D8] bg-white px-3.5 text-xs font-bold text-[#57534E] transition hover:border-[#D9462F]/40"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#D9462F]" /> Nearby
                </button>
                <button
                  type="button"
                  onClick={() => setQuickTopRated((v) => !v)}
                  className={`h-10 rounded-full px-3.5 text-xs font-bold transition ${
                    quickTopRated
                      ? "bg-[#D9462F] text-white"
                      : "border border-[#EFE7D8] bg-white text-[#57534E]"
                  }`}
                >
                  Rating 4.7+
                </button>
                {activeFilterChips.map((chip) => (
                  <button
                    key={`${chip.key}-${chip.value}`}
                    type="button"
                    onClick={() => removeFilterChip(chip)}
                    className="inline-flex h-10 items-center gap-1 rounded-full bg-[#FDEEEB] px-3 text-xs font-bold text-[#D9462F]"
                  >
                    {chip.value} <X className="h-3 w-3" />
                  </button>
                ))}
              </div>

              {/* STATE LOADING */}
              {dataState === "loading" && restaurants.length === 0 && (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-28 animate-pulse rounded-2xl border border-[#EFE7D8] bg-white p-4"
                    />
                  ))}
                </div>
              )}

              {/* STATE ERROR */}
              {dataState === "error" && restaurants.length === 0 && (
                <div className="rounded-2xl border border-[#EFE7D8] bg-white p-8 text-center">
                  <AlertCircle className="mx-auto h-10 w-10 text-[#D9462F]" />
                  <h3 className="mt-3 text-sm font-extrabold text-[#1E1B18]">
                    Gagal memuat daftar restoran
                  </h3>
                  <p className="mt-1 text-xs text-[#78716C]">
                    Periksa koneksi internetmu lalu coba muat ulang.
                  </p>
                  <button
                    type="button"
                    onClick={() => loadAll(meBase.uid)}
                    className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-[#D9462F] px-5 text-xs font-extrabold text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Coba Lagi
                  </button>
                </div>
              )}

              {/* STATE NORMAL */}
              {(dataState === "idle" || restaurants.length > 0) && (
                <>
                  {/* Banner Rekomendasi Horizontal */}
                  {!exploreQuery && activeFilterChips.length === 0 && (
                    <section className="space-y-2.5">
                      <h2 className="text-sm font-extrabold text-[#1E1B18]">
                        Rekomendasi untuk seleramu
                      </h2>
                      <HScroll innerClassName="gap-3 pb-2">
                        {recommendedRestaurants.map((resto) => (
                          <article
                            key={resto.id}
                            onClick={() => setSelectedRestaurant(resto)}
                            className="w-[290px] sm:w-[320px] shrink-0 snap-start cursor-pointer rounded-2xl border border-[#EFE7D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,27,24,0.04)] transition-colors duration-150 hover:border-[#D9462F]/45"
                          >
                            <div className="flex gap-3">
                              <img
                                src={resto.image}
                                alt={resto.name}
                                className="h-20 w-20 shrink-0 rounded-xl object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-extrabold text-[#1E1B18]">
                                  {resto.name}
                                </p>
                                <p className="truncate text-[11px] text-[#78716C]">{resto.area}</p>
                                <div className="mt-1.5 flex items-center gap-2 text-[11px] font-bold">
                                  <span className="text-[#8A5A00]">★ {resto.rating ?? "–"}</span>
                                  <span className="text-[#78716C]">{resto.priceTier}</span>
                                  <span className="text-[#78716C]">{resto.distanceKm != null ? `${resto.distanceKm} km` : "–"}</span>
                                </div>
                              </div>
                            </div>
                            <p className="mt-2.5 rounded-xl bg-[#FAF6EE] px-3 py-2 text-[11px] text-[#57534E]">
                              {resto.matchReason}
                            </p>
                          </article>
                        ))}
                      </HScroll>
                    </section>
                  )}

                  {/* Daftar Restoran */}
                  <section id="explore-list" className="scroll-mt-4 space-y-3">
                    <h2 className="text-sm font-extrabold text-[#1E1B18]">
                      Semua Tempat ({filteredRestaurants.length})
                    </h2>
                    {filteredRestaurants.length === 0 ? (
                      <div className="rounded-2xl border border-[#EFE7D8] bg-white p-8 text-center">
                        <Utensils className="mx-auto h-9 w-9 text-[#A8A29E]" />
                        <h3 className="mt-3 text-sm font-extrabold text-[#1E1B18]">
                          Tempat tidak ditemukan
                        </h3>
                        <p className="mt-1 text-xs text-[#78716C]">
                          Coba kata kunci lain atau hapus sebagian filter.
                        </p>
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="mt-4 h-11 rounded-full bg-[#D9462F] px-5 text-xs font-extrabold text-white"
                        >
                          Reset Filter
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {filteredRestaurants.slice((explorePageSafe - 1) * EXPLORE_PAGE_SIZE, explorePageSafe * EXPLORE_PAGE_SIZE).map((resto) => (
                          <article
                            key={resto.id}
                            onClick={() => setSelectedRestaurant(resto)}
                            className="flex cursor-pointer gap-3.5 rounded-2xl border border-[#EFE7D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,27,24,0.04)] transition-colors duration-150 hover:border-[#D9462F]/45"
                          >
                            <img
                              src={resto.image}
                              alt={resto.name}
                              className="h-24 w-24 shrink-0 rounded-xl object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="truncate text-sm font-extrabold text-[#1E1B18]">
                                  {resto.name}
                                </h3>
                                <span className="shrink-0 rounded-full bg-[#FDF3D7] px-2 py-0.5 text-[10px] font-extrabold text-[#8A5A00]">
                                  ★ {resto.rating ?? "–"}
                                </span>
                              </div>
                              <p className="truncate text-[11px] text-[#78716C]">
                                {resto.category} · {resto.area}
                              </p>
                              <p className="mt-1 text-[11px] font-semibold text-[#57534E]">
                                {resto.priceRange}{resto.distanceKm != null ? ` · ${resto.distanceKm} km` : ""}
                              </p>
                              <div className="mt-2 flex flex-wrap gap-1">
                                {resto.tags.slice(0, 3).map((t) => (
                                  <span
                                    key={t}
                                    className="rounded-full bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-bold text-[#627550]"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                    <Pager
                      page={explorePageSafe}
                      pages={explorePages}
                      total={filteredRestaurants.length}
                      size={EXPLORE_PAGE_SIZE}
                      onChange={(n) => {
                        setExplorePage(n);
                        document.getElementById("explore-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    />
                  </section>
                </>
              )}
              <p className="pb-2 text-center text-[10px] text-[#78716C]">
                © OpenStreetMap contributors ·{" "}
                <button type="button" onClick={() => setCreditsOpen(true)} className="font-bold underline hover:text-[#D9462F]">
                  Kredit foto
                </button>
              </p>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: MATCH & BLEND (GROUP BLEND + FOOD TWIN 1-ON-1)          */}
          {/* ============================================================== */}
          {activeTab === "Blend" && (
            <div className="space-y-4">
              {/* Switcher Mode */}
              <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[#EFE7D8] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setBlendMode("group")}
                  className={`h-11 rounded-xl text-xs font-extrabold transition ${
                    blendMode === "group"
                      ? "bg-[#D9462F] text-white"
                      : "text-[#78716C] hover:text-[#1E1B18]"
                  }`}
                >
                  Makan Bareng (Group)
                </button>
                <button
                  type="button"
                  onClick={() => setBlendMode("twin")}
                  className={`h-11 rounded-xl text-xs font-extrabold transition ${
                    blendMode === "twin"
                      ? "bg-[#D9462F] text-white"
                      : "text-[#78716C] hover:text-[#1E1B18]"
                  }`}
                >
                  Food Twin (1-on-1)
                </button>
              </div>

              {/* MODE 1: GROUP BLEND */}
              {blendMode === "group" && (
                <div className="space-y-4">
                  {groupStep === "hub" && (
                    <>
                      {/* Hero Gradient Hangat Bersih (tanpa elemen lingkaran transparan) */}
                      <div className="rounded-[28px] bg-gradient-to-br from-[#D9462F] via-[#D85531] to-[#E2A544] p-6 text-white shadow-sm">
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/85">
                          SELERA BEDA, TETAP SEMEJA
                        </p>
                        <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold leading-tight">
                          Makan bareng tanpa debat panjang.
                        </h2>
                        <p className="mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-white/90">
                          Ajak teman, bandingkan selera, lalu pilih satu tempat makan bareng.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-white/95">
                          <span className="rounded-full bg-white/15 px-3 py-1">01 Ajak</span>
                          <span className="rounded-full bg-white/15 px-3 py-1">02 Titik Temu</span>
                          <span className="rounded-full bg-white/15 px-3 py-1">03 Vote</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setNewPlanMembers([]);
                          setGroupStep("create");
                        }}
                        className="flex h-12 w-full items-center justify-between rounded-2xl border border-[#EFE7D8] bg-white px-4 text-xs font-extrabold text-[#1E1B18] hover:border-[#D9462F]"
                      >
                        <span>Buat rencana baru bareng teman</span>
                        <Plus className="h-5 w-5 text-[#D9462F]" />
                      </button>

                      {/* Rencana Makan Aktif */}
                      <section className="space-y-3">
                        <h3 className="text-sm font-extrabold text-[#1E1B18]">Rencana makanmu</h3>
                        {groupPlans.length === 0 ? (
                          <div className="rounded-2xl border border-[#EFE7D8] bg-white p-4 text-xs leading-relaxed text-[#78716C]">
                            Belum ada rencana makan bareng. Buat rencana baru lalu pilih teman mutualmu untuk voting tempat.
                          </div>
                        ) : (
                          groupPlans.map((plan) => {
                            const totalVotes = plan.options.reduce((acc, o) => acc + o.votes.length, 0);
                            const totalMembers = plan.memberIds.length + 1;
                            const pct = Math.min(100, Math.round((totalVotes / totalMembers) * 100));
                            return (
                              <div
                                key={plan.id}
                                className="rounded-2xl border border-[#EFE7D8] bg-white p-4 space-y-3"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <span className="rounded-full bg-[#FDEEEB] px-2.5 py-0.5 text-[10px] font-extrabold text-[#D9462F]">
                                      VOTING AKTIF
                                    </span>
                                    <h4 className="mt-1.5 text-base font-extrabold text-[#1E1B18]">
                                      {plan.title}
                                    </h4>
                                    <p className="text-xs text-[#78716C]">
                                      {plan.dateTime} · {plan.area}
                                    </p>
                                  </div>
                                  <span className="text-xs font-extrabold text-[#D9462F]">{pct}%</span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-[#FAF6EE]">
                                  <div
                                    className="h-full rounded-full bg-[#D9462F]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActivePlanId(plan.id);
                                      setSuggestRestoOpen(false);
                                      setGroupStep("vote");
                                    }}
                                    className="h-11 rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24]"
                                  >
                                    Lanjutkan voting
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActivePlanId(plan.id);
                                      setGroupStep("result");
                                    }}
                                    className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-extrabold text-[#1E1B18]"
                                  >
                                    Lihat hasil
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </section>

                      {/* Taste Circle */}
                      <section className="space-y-2.5">
                        <h3 className="text-sm font-extrabold text-[#1E1B18]">Taste circle kamu</h3>
                        {tasteCircleUsers.length === 0 ? (
                          <div className="rounded-2xl border border-[#EFE7D8] bg-white p-4 text-center space-y-2.5">
                            <p className="text-xs leading-relaxed text-[#78716C]">
                              {users.length > 0
                                ? "Kamu baru terhubung satu arah. Ajak temanmu saling follow (mutual) agar bisa makan bareng."
                                : "Belum ada teman mutual. Cari dan saling follow temanmu dulu untuk mulai makan bareng."}
                            </p>
                            <button
                              type="button"
                              onClick={() => openConnectionsModal(users.length > 0 ? "followers" : "mutuals")}
                              className="inline-flex h-9 items-center justify-center rounded-full border border-[#D9462F] px-4 text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB]"
                            >
                              {users.length > 0 ? "Lihat koneksi" : "Cari teman"}
                            </button>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#EFE7D8] rounded-2xl border border-[#EFE7D8] bg-white px-4">
                            {tasteCircleUsers.slice(0, 3).map((u) => (
                              <div key={u.id} className="flex items-center justify-between py-3">
                                <button
                                  type="button"
                                  onClick={() => openUserProfile(u)}
                                  className="flex items-center gap-3 text-left"
                                >
                                  <UserAvatar
                                    src={u.avatar}
                                    fallback={u.avatarFallback}
                                    alt={u.displayName}
                                    sizeClass="h-10 w-10"
                                  />
                                  <div>
                                    <p className="text-xs font-extrabold text-[#1E1B18]">
                                      {u.displayName}
                                    </p>
                                    <p className="text-[11px] text-[#78716C]">
                                      {u.matchScore != null ? `${u.matchScore}% cocok · ${u.tasteBadge}` : u.tasteBadge}
                                    </p>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNewPlanMembers([u.id]);
                                    setGroupStep("create");
                                  }}
                                  className="h-9 rounded-full px-3 text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB]"
                                >
                                  Ajak
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </>
                  )}

                  {groupStep === "create" && (
                    <form
                      onSubmit={handleCreateGroupPlan}
                      className="rounded-3xl border border-[#EFE7D8] bg-white p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setGroupStep("hub")}
                          className="inline-flex h-10 items-center gap-1.5 text-xs font-extrabold text-[#57534E]"
                        >
                          <ArrowLeft className="h-4 w-4" /> Kembali
                        </button>
                        <span className="text-xs font-bold text-[#78716C]">01 / 03</span>
                      </div>
                      <h2 className="text-xl font-extrabold text-[#1E1B18]">Siapa yang ikut semeja?</h2>

                      <div className="space-y-3">
                        <input
                          type="text"
                          value={newPlanTitle}
                          onChange={(e) => setNewPlanTitle(e.target.value)}
                          placeholder="Nama rencana"
                          className="h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3.5 text-xs font-bold outline-none focus:border-[#D9462F] focus:bg-white"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={newPlanTime}
                            onChange={(e) => setNewPlanTime(e.target.value)}
                            placeholder="Tanggal & waktu"
                            className="h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3.5 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
                          />
                          <input
                            type="text"
                            value={newPlanArea}
                            onChange={(e) => setNewPlanArea(e.target.value)}
                            placeholder="Area ketemuan"
                            className="h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3.5 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-extrabold text-[#1E1B18]">Pilih teman</p>
                          <span className="text-[11px] font-bold text-[#78716C]">
                            {newPlanMembers.filter((id) => mutualUsers.some((u) => u.id === id)).length} dipilih
                          </span>
                        </div>
                        {tasteCircleUsers.length === 0 ? (
                          <div className="rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] p-4 text-center space-y-2.5">
                            <p className="text-xs leading-relaxed text-[#78716C]">
                              {users.length > 0
                                ? "Hanya teman yang saling follow (mutual) yang bisa diajak makan bareng."
                                : "Kamu belum punya teman mutual. Saling follow dulu dengan temanmu untuk membuat grup."}
                            </p>
                            <button
                              type="button"
                              onClick={() => openConnectionsModal("followers")}
                              className="inline-flex h-9 items-center justify-center rounded-full border border-[#D9462F] bg-white px-4 text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB]"
                            >
                              Buka daftar teman
                            </button>
                          </div>
                        ) : (
                          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                            {tasteCircleUsers.map((u) => {
                              const selected = newPlanMembers.includes(u.id);
                              return (
                                <button
                                  key={u.id}
                                  type="button"
                                  onClick={() =>
                                    setNewPlanMembers((prev) =>
                                      selected ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                                    )
                                  }
                                  className={`flex min-h-[52px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                                    selected
                                      ? "border-[#D9462F] bg-[#FDEEEB]/50"
                                      : "border-[#EFE7D8] bg-white"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <UserAvatar
                                      src={u.avatar}
                                      fallback={u.avatarFallback}
                                      alt={u.displayName}
                                      sizeClass="h-9 w-9"
                                    />
                                    <div>
                                      <p className="text-xs font-extrabold text-[#1E1B18]">
                                        {u.displayName}
                                      </p>
                                      <p className="text-[11px] text-[#78716C]">
                                        {u.matchScore != null ? `${u.matchScore}% cocok · ${u.tasteBadge}` : u.tasteBadge}
                                      </p>
                                    </div>
                                  </div>
                                  <span
                                    className={`flex h-6 w-6 items-center justify-center rounded-md ${
                                      selected ? "bg-[#D9462F] text-white" : "border border-[#D6CFC2]"
                                    }`}
                                  >
                                    {selected && <Check className="h-3.5 w-3.5" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="h-11 w-full rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24]"
                      >
                        Buat grup & lihat titik temu
                      </button>
                    </form>
                  )}

                  {groupStep === "vote" && activePlan && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setGroupStep("hub")}
                          className="inline-flex h-10 items-center gap-1.5 text-xs font-extrabold text-[#57534E]"
                        >
                          <ArrowLeft className="h-4 w-4" /> Kembali
                        </button>
                        <span className="text-xs font-bold text-[#78716C]">02 / 03</span>
                      </div>

                      <div className="rounded-2xl border border-[#EFE7D8] bg-white p-4 space-y-3">
                        <div>
                          <h2 className="text-lg font-extrabold text-[#1E1B18]">{activePlan.title}</h2>
                          <p className="text-xs text-[#78716C]">
                            {activePlan.dateTime} · {activePlan.area}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#FAF6EE] p-3">
                          <p className="text-[11px] font-extrabold text-[#1E1B18]">
                            Titik temu selera grup:
                          </p>
                          <p className="mt-0.5 text-xs text-[#57534E]">{activePlan.commonGround}</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {activePlan.options.map((opt) => {
                          const r = restaurants.find((item) => item.id === opt.restaurantId);
                          if (!r) return null;
                          const voted = activePlan.myVote === r.id;
                          return (
                            <div
                              key={r.id}
                              className={`flex items-center justify-between gap-3 rounded-2xl border p-4 bg-white ${
                                voted ? "border-[#D9462F]" : "border-[#EFE7D8]"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <img
                                  src={r.image}
                                  alt={r.name}
                                  className="h-14 w-14 shrink-0 rounded-xl object-cover"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-extrabold text-[#1E1B18]">
                                    {r.name}
                                  </p>
                                  <p className="text-[11px] text-[#78716C]">
                                    {[r.cuisine, r.priceRange].filter(Boolean).join(" · ")}
                                  </p>
                                  <p className="mt-0.5 text-[11px] font-bold text-[#D9462F]">
                                    {opt.votes.length} vote
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleVoteRestaurant(r.id)}
                                className={`h-10 shrink-0 rounded-full px-4 text-xs font-extrabold transition ${
                                  voted
                                    ? "bg-[#627550] text-white"
                                    : "bg-[#D9462F] text-white hover:bg-[#C13A24]"
                                }`}
                              >
                                {voted ? "Dipilih" : "+ Vote"}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {activePlan.creatorUid === meBase.uid ? (
                        suggestRestoOpen ? (
                          <div className="rounded-2xl border border-[#EFE7D8] bg-white p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-extrabold text-[#1E1B18]">Usulkan restoran lain</p>
                              <button
                                type="button"
                                onClick={() => setSuggestRestoOpen(false)}
                                className="text-[11px] font-bold text-[#78716C] hover:text-[#1E1B18]"
                              >
                                Tutup
                              </button>
                            </div>
                            <RestaurantAutocomplete
                              restaurants={restaurants}
                              selectedRestaurant={null}
                              onAddNewRestaurant={handleAddNewRestaurant}
                              onSelect={(r) => {
                                if (!r) return;
                                handleAddPlanOption(r);
                              }}
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSuggestRestoOpen(true)}
                            className="h-11 w-full rounded-full border border-[#EFE7D8] bg-white text-xs font-extrabold text-[#D9462F]"
                          >
                            + Usulkan restoran lain
                          </button>
                        )
                      ) : (
                        <p className="rounded-xl border border-[#EFE7D8] bg-white px-4 py-2.5 text-center text-[11px] text-[#78716C]">
                          Opsi restoran diatur oleh pembuat rencana. Pilih tempat favoritmu di atas.
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => setGroupStep("result")}
                        className="h-11 w-full rounded-full bg-[#1E1B18] text-xs font-extrabold text-white"
                      >
                        Lihat hasil pilihan bersama
                      </button>
                    </div>
                  )}

                  {groupStep === "result" && activePlan && (() => {
                    const sorted = [...activePlan.options].sort(
                      (a, b) => b.votes.length - a.votes.length
                    );
                    const winnerResto =
                      restaurants.find((r) => r.id === sorted[0]?.restaurantId) || restaurants[0];
                    const totalVotes = Math.max(
                      1,
                      sorted.reduce((sum, o) => sum + o.votes.length, 0)
                    );
                    return (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setGroupStep("vote")}
                            className="inline-flex h-10 items-center gap-1.5 text-xs font-extrabold text-[#57534E]"
                          >
                            <ArrowLeft className="h-4 w-4" /> Kembali ke voting
                          </button>
                          <span className="text-xs font-bold text-[#78716C]">03 / 03</span>
                        </div>

                        {!winnerResto ? (
                          <div className="rounded-2xl border border-[#EFE7D8] bg-white p-5 text-center text-xs text-[#78716C]">
                            Belum ada pilihan restoran di rencana ini.
                          </div>
                        ) : (
                          <>
                            <div className="rounded-2xl bg-[#EEF6F0] p-5 border border-[#CFE3D5]">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#3D7A5E]">
                                PILIHAN BERSAMA
                              </p>
                              <h2 className="mt-1 text-xl font-extrabold text-[#1E1B18]">
                                Satu meja, pilihan bersama.
                              </h2>
                              <p className="mt-1 text-xs text-[#57534E]">
                                {winnerResto.name} mendapat suara terbanyak untuk {activePlan.title}.
                              </p>
                            </div>

                            <div className="overflow-hidden rounded-2xl border border-[#EFE7D8] bg-white">
                              <img
                                src={winnerResto.image}
                                alt={winnerResto.name}
                                className="h-44 w-full object-cover"
                              />
                              <div className="p-4">
                                <h3 className="text-lg font-extrabold text-[#1E1B18]">
                                  {winnerResto.name}
                                </h3>
                                <p className="text-xs text-[#78716C]">
                                  {[winnerResto.cuisine, winnerResto.priceRange].filter(Boolean).join(" · ")} · ★ {winnerResto.rating ?? "–"}
                                </p>
                                <div className="mt-4 space-y-2">
                                  {sorted.map((o) => {
                                    const r = restaurants.find((item) => item.id === o.restaurantId);
                                    if (!r) return null;
                                    const widthPct = Math.round((o.votes.length / totalVotes) * 100);
                                    return (
                                      <div key={r.id}>
                                        <div className="flex justify-between text-xs font-bold">
                                          <span>{r.name}</span>
                                          <span className="text-[#D9462F]">{o.votes.length} vote</span>
                                        </div>
                                        <div className="mt-1 h-2 rounded-full bg-[#FAF6EE] overflow-hidden">
                                          <div
                                            className="h-full rounded-full bg-[#D9462F]"
                                            style={{ width: `${widthPct}%` }}
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="mt-4 grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => shareText(activePlan.title, `${activePlan.title} — ${activePlan.dateTime}, ${activePlan.area}\nPilihan sementara: ${winnerResto.name}`)}
                                    className="h-11 rounded-full bg-[#D9462F] text-xs font-extrabold text-white"
                                  >
                                    Bagikan ke grup
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedRestaurant(winnerResto)}
                                    className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-extrabold text-[#1E1B18]"
                                  >
                                    Detail restoran
                                  </button>
                                </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* MODE 2: FOOD TWIN 1-ON-1 (TANPA LINGKARAN TRANSPARAN) */}
              {blendMode === "twin" && (
                <div className="space-y-4">
                  {/* Pilih Partner */}
                  {twinUsers.length > 0 && (
                    <HScroll innerClassName="gap-2 pb-1">
                      {twinUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setSelectedTwinId(u.id)}
                          className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-xs font-bold transition ${
                            selectedTwin?.id === u.id
                              ? "bg-[#1E1B18] text-white"
                              : "border border-[#EFE7D8] bg-white text-[#57534E]"
                          }`}
                        >
                          <span>{u.displayName}</span>
                          <span className="text-[10px] opacity-80">{u.matchScore}%</span>
                        </button>
                      ))}
                    </HScroll>
                  )}

                  {!selectedTwin && (
                    <div className="rounded-2xl border border-[#EFE7D8] bg-white p-5 text-center space-y-3">
                      <p className="text-xs leading-relaxed text-[#78716C]">
                        {twinMismatchReason === "need_my_taste" && requestedTwin
                          ? `Atur Taste Profile-mu dulu supaya skor kecocokan dengan ${requestedTwin.displayName} bisa dihitung.`
                          : twinMismatchReason === "not_mutual" && requestedTwin
                            ? `Taste Match dengan ${requestedTwin.displayName} terbuka setelah kalian saling follow (mutual).`
                            : twinMismatchReason === "need_their_taste" && requestedTwin
                              ? `${requestedTwin.displayName} belum mengatur Taste Profile-nya.`
                              : !meBase.hasTaste
                                ? "Kamu belum mengatur Taste Profile. Atur dulu supaya Food Twin dengan temanmu bisa dihitung."
                                : mutualUsers.length === 0
                                  ? users.length > 0
                                    ? "Kamu baru terhubung satu arah. Food Twin muncul setelah kalian saling follow (mutual) dan sama-sama mengatur Taste Profile."
                                    : "Food Twin muncul setelah kamu saling follow (mutual) dengan teman yang sudah mengatur Taste Profile."
                                  : "Teman mutualmu belum mengatur Taste Profile mereka."}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {(!meBase.hasTaste || twinMismatchReason === "need_my_taste") && (
                          <button
                            type="button"
                            onClick={() => setScreen("taste")}
                            className="h-10 rounded-full bg-[#D9462F] px-5 text-xs font-extrabold text-white hover:bg-[#C13A24]"
                          >
                            Atur Taste Profile
                          </button>
                        )}
                        {twinMismatchReason === "not_mutual" && requestedTwin && !followingUserIds.includes(requestedTwin.id) && (
                          <button
                            type="button"
                            onClick={() => toggleFollowUser(requestedTwin)}
                            className="h-10 rounded-full bg-[#D9462F] px-5 text-xs font-extrabold text-white hover:bg-[#C13A24]"
                          >
                            {requestedTwin.followsMe ? `Follow Back ${requestedTwin.displayName}` : `Ikuti ${requestedTwin.displayName}`}
                          </button>
                        )}
                        {!twinMismatchReason && meBase.hasTaste && mutualUsers.length === 0 && (
                          <button
                            type="button"
                            onClick={() => openConnectionsModal(users.length > 0 ? "followers" : "mutuals")}
                            className="h-10 rounded-full border border-[#D9462F] px-5 text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB]"
                          >
                            {users.length > 0 ? "Lihat koneksi" : "Cari teman"}
                          </button>
                        )}
                        {twinMismatchReason && twinUsers.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedTwinId(twinUsers[0].id)}
                            className="h-10 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] px-4 text-xs font-extrabold text-[#1E1B18]"
                          >
                            Lihat Food Twin lainnya
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {selectedTwin && (<>
                  {/* Hero Gradient Bersih */}
                  <div className="overflow-hidden rounded-[28px] border border-[#EFE7D8] bg-white shadow-sm">
                    <div className="bg-gradient-to-b from-[#D9462F] via-[#DB6A38] to-[#E5A946] px-5 pt-6 pb-8 text-center text-white">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/85">
                        FOOD TWIN
                      </p>
                      <div className="mt-4 flex items-center justify-center">
                        <UserAvatar
                          src={me.avatar}
                          fallback={me.avatarFallback}
                          alt={me.displayName}
                          sizeClass="h-16 w-16"
                          className="border-2 border-white"
                        />
                        <button
                          type="button"
                          onClick={() => openUserProfile(selectedTwin)}
                          className="-ml-3 rounded-full"
                        >
                          <UserAvatar
                            src={selectedTwin.avatar}
                            fallback={selectedTwin.avatarFallback}
                            alt={selectedTwin.displayName}
                            sizeClass="h-16 w-16"
                            className="border-2 border-white"
                          />
                        </button>
                      </div>
                      <p className="mt-4 text-5xl font-extrabold tracking-tight">
                        {selectedTwin.matchScore}%
                      </p>
                      <p className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/90">
                        KECOCOKAN SELERA
                      </p>
                      <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-white/90">
                        {selectedTwin.summaryLine}
                      </p>
                    </div>

                    <div className="bg-[#FAF6EE] p-5 space-y-4">
                      <div>
                        <h3 className="text-base font-extrabold text-[#1E1B18]">
                          Kenapa kalian cocok
                        </h3>
                        <p className="text-xs text-[#78716C]">
                          Dihitung dari taste profile dan review kalian berdua.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {selectedTwin.matchReasons.map((reason, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-[#EFE7D8] bg-white p-3.5"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDEEEB] text-base">
                                {reason.icon}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-[#1E1B18]">
                                  {reason.title}
                                </p>
                                <p className="truncate text-[11px] text-[#78716C]">{reason.desc}</p>
                              </div>
                            </div>
                            <span className="shrink-0 text-xs font-extrabold text-[#D9462F]">
                              {reason.stat}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#78716C]">
                          Resto yang sama-sama kalian suka
                        </p>
                        {selectedTwin.sharedPlaces.length === 0 ? (
                          <p className="mt-2 rounded-2xl border border-[#EFE7D8] bg-white p-3.5 text-xs text-[#78716C]">
                            Belum ada restoran yang sama-sama kalian review.
                          </p>
                        ) : (
                          <div className="mt-2 grid grid-cols-3 gap-2">
                            {selectedTwin.sharedPlaces.map((sp) => (
                              <div
                                key={sp.name}
                                className="rounded-2xl border border-[#EFE7D8] bg-white p-3 text-center"
                              >
                                <span className="text-xl">{sp.emoji}</span>
                                <p className="mt-1 line-clamp-2 text-[11px] font-extrabold text-[#1E1B18]">
                                  {sp.name}
                                </p>
                                <p className="mt-0.5 text-[10px] text-[#78716C]">{sp.score}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl bg-[#F2EBE0] p-3.5 text-xs text-[#57534E]">
                        {selectedTwin.differenceNote}
                      </div>

                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => toggleFollowUser(selectedTwin)}
                          className="h-11 w-full rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24]"
                        >
                          {followingUserIds.includes(selectedTwin.id)
                            ? `Mengikuti ${selectedTwin.displayName}`
                            : `Ikuti ${selectedTwin.displayName}`}
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!mutualUsers.some((u) => u.id === selectedTwin.id)) {
                                showToast("Ajak makan bareng tersedia setelah saling follow (mutual)");
                                return;
                              }
                              setNewPlanMembers([selectedTwin.id]);
                              setBlendMode("group");
                              setGroupStep("create");
                            }}
                            className="h-10 rounded-full border border-[#EFE7D8] bg-white text-xs font-bold text-[#1E1B18]"
                          >
                            Ajak makan bareng
                          </button>
                          <button
                            type="button"
                            onClick={() => shareText("Food Twin BiteBox", `${me.displayName} & ${selectedTwin.displayName}: ${selectedTwin.matchScore}% cocok selera di BiteBox`)}
                            className="h-10 rounded-full text-xs font-bold text-[#D9462F]"
                          >
                            Bagikan hasil match
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  </>)}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: PROFIL (SENDIRI & ORANG LAIN)                           */}
          {/* ============================================================== */}
          {activeTab === "Profil" && renderProfileView()}
        </main>
      </div>

      {/* ================================================================== */}
      {/* MOBILE BOTTOM NAVIGATION (5 SLOT, TARGET SENTUH >= 44PX)           */}
      {/* ================================================================== */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 rounded-t-[28px] border border-b-0 border-[#EFE7D8] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-3 pb-2 pt-2">
          {[
            { id: "Feed", label: "Home", icon: Home },
            { id: "Explore", label: "Explore", icon: Compass },
            { id: "__review", label: "Review", icon: Plus },
            { id: "Blend", label: "Taste blend", icon: BlendIcon },
            { id: "Profil", label: "Profile", icon: User },
          ].map((item) => {
            const Icon = item.icon;
            if (item.id === "__review") {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openLogDishModal("review")}
                  aria-label="Log a Dish"
                  className="flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-[#D9462F] active:scale-95"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D9462F] text-white shadow-sm">
                    <Plus className="h-6 w-6" strokeWidth={2.5} />
                  </span>
                  {item.label}
                </button>
              );
            }
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "Profil") setViewingUserId(null);
                  if (item.id === "Blend" && activeTab !== "Blend") setSelectedTwinId(null);
                  setActiveTab(item.id);
                }}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                  active ? "text-[#D9462F]" : "text-[#78716C]"
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    active ? "bg-[#FBEAE6]" : ""
                  }`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================================================================== */}
      {/* MODAL: LOG A DISH (2 MODE: REVIEW RESTO VS DIARY BEBAS + AUTOCOMPLETE) */}
      {/* ================================================================== */}
      {logModalOpen && (
        <ModalOverlay onClose={() => setLogModalOpen(false)} noPadding maxWidth="max-w-[480px] sm:max-w-[700px] lg:max-w-[860px]">
          <form onSubmit={handleSubmitPost} className="flex max-h-[92dvh] flex-col bg-white sm:max-h-[90dvh]">
            <div className="px-5 pt-5 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#D9462F]">
                    {editing ? "Ubah catatan" : "Catat makananmu"}
                  </p>
                  <h2 className="mt-1 text-[22px] font-extrabold leading-tight tracking-tight text-[#1E1B18]">
                    {editing ? (editing.kind === "review" ? "Edit Review" : "Edit Diary") : "Log a Dish"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setLogModalOpen(false)}
                  aria-label="Tutup modal"
                  className="-mr-2 -mt-1 flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE] hover:text-[#1E1B18]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {editing ? (
                <div className="mt-4 border-b border-[#EFE7D8]" />
              ) : (
                <div className="mt-4 flex gap-7 border-b border-[#EFE7D8]" role="tablist">
                  {[
                    { id: "review", label: "Review Resto" },
                    { id: "diary", label: "Diary Bebas" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={logMode === t.id}
                      onClick={() => setLogMode(t.id)}
                      className={`relative -mb-px pb-3 text-sm font-extrabold transition-colors duration-200 ${
                        logMode === t.id ? "text-[#1E1B18]" : "text-[#A8A29E] hover:text-[#57534E]"
                      }`}
                    >
                      {t.label}
                      <span
                        className={`absolute inset-x-0 bottom-0 h-0.5 origin-left rounded-full bg-[#D9462F] transition-transform duration-300 ${
                          logMode === t.id ? "scale-x-100" : "scale-x-0"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid flex-1 content-start gap-x-9 gap-y-6 overflow-y-auto px-5 py-5 sm:px-7 lg:grid-cols-2">
              {logMode === "review" ? (
                <>
                  <div className="space-y-6">
                    <div>
                      <SectionTitle n="01">Tempat & pesanan</SectionTitle>
                      <label className="mt-3 block text-xs font-extrabold text-[#1E1B18]">
                        Pilih restoran <span className="text-[#D9462F]">*</span>
                      </label>
                      <p className="mb-2 mt-0.5 text-[11px] text-[#78716C]">
                        Ketik "rumah makan" lalu pilih kategori atau tempat spesifik.
                      </p>
                      {!editing && (
                        <RestaurantAutocomplete
                          restaurants={restaurants}
                          selectedRestaurant={logSelectedResto}
                          onSelect={setLogSelectedResto}
                          onAddNewRestaurant={handleAddNewRestaurant}
                        />
                      )}
                      {logSelectedResto && (
                        <div className="mt-2.5 flex items-center gap-3 border-l-[3px] border-[#D9462F] bg-[#FAF6EE] py-2 pl-3 pr-3">
                          <MapPin className="h-4 w-4 shrink-0 text-[#D9462F]" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-extrabold text-[#1E1B18]">
                              {logSelectedResto.name}
                            </span>
                            <span className="block truncate text-[11px] text-[#78716C]">{logSelectedResto.area}</span>
                          </span>
                        </div>
                      )}

                      <label className="mt-4 block text-xs font-extrabold text-[#1E1B18]">Menu yang dipesan</label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          type="text"
                          value={logDishInput}
                          onChange={(e) => setLogDishInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addOrderedDishTag();
                            }
                          }}
                          placeholder="Contoh: Rendang Daging, Es Teh"
                          className="h-11 min-w-0 flex-1 rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={addOrderedDishTag}
                          className="h-11 shrink-0 rounded-xl bg-[#1E1B18] px-4 text-xs font-bold text-white hover:bg-[#3B3733]"
                        >
                          Tambah
                        </button>
                      </div>
                      {logOrderedDishes.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {logOrderedDishes.map((d) => (
                            <span
                              key={d}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FDEEEB] py-1 pl-2.5 pr-1.5 text-[11px] font-bold text-[#D9462F]"
                            >
                              {d}
                              <button
                                type="button"
                                aria-label={`Hapus ${d}`}
                                onClick={() => setLogOrderedDishes((prev) => prev.filter((x) => x !== d))}
                                className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-[#D9462F]/15"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <SectionTitle n="02">Rating</SectionTitle>
                      <div
                        className="mt-3 flex items-center gap-0.5"
                        onMouseLeave={() => setLogHoverStar(0)}
                        role="radiogroup"
                        aria-label="Rating"
                      >
                        {[1, 2, 3, 4, 5].map((n) => {
                          const lit = n <= (logHoverStar || Math.round(logRating));
                          return (
                            <button
                              key={n}
                              type="button"
                              role="radio"
                              aria-checked={Math.round(logRating) === n}
                              aria-label={`${n} bintang`}
                              onMouseEnter={() => setLogHoverStar(n)}
                              onClick={() => setLogRating(n)}
                              className="rounded-md p-1 transition-transform duration-150 hover:scale-110"
                            >
                              <Star
                                className={`h-8 w-8 transition-colors duration-150 ${
                                  lit ? "fill-[#E8B849] text-[#E8B849]" : "fill-transparent text-[#D6CFC2]"
                                }`}
                              />
                            </button>
                          );
                        })}
                        <span className="ml-3 text-sm font-extrabold text-[#1E1B18]">
                          {["", "Kurang", "Biasa", "Lumayan", "Enak", "Juara"][logHoverStar || Math.round(logRating)]}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <SectionTitle n="03">Ceritamu</SectionTitle>
                      <label className="mt-3 block text-xs font-extrabold text-[#1E1B18]">
                        Ceritakan pengalamanmu <span className="text-[#D9462F]">*</span>
                      </label>
                      <textarea
                        rows={4}
                        value={logText}
                        onChange={(e) => setLogText(e.target.value)}
                        placeholder="Rasa makanannya gimana, porsinya pas atau kurang, cocok buat acara apa?"
                        className="mt-1.5 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] p-3 text-xs leading-relaxed outline-none focus:border-[#D9462F] focus:bg-white"
                      />
                      <label className="mt-4 block text-xs font-extrabold text-[#1E1B18]">Tag rasa</label>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {TASTE_TAGS.map((tag) => {
                          const active = logTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                setLogTags((prev) => (active ? prev.filter((x) => x !== tag) : [...prev, tag]))
                              }
                              className={`h-9 rounded-full border px-3.5 text-[11px] font-bold transition-colors duration-200 ${
                                active
                                  ? "border-[#627550] bg-[#627550] text-white"
                                  : "border-[#E4DBC8] bg-white text-[#57534E] hover:border-[#627550]"
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <PhotoPicker photos={logPhotos} max={5} onAdd={addPhotos} onRemove={removePhoto} index="04" />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <SectionTitle n="01">Tulisanmu</SectionTitle>
                    <label className="mt-3 block text-xs font-extrabold text-[#1E1B18]">Judul singkat (opsional)</label>
                    <input
                      type="text"
                      value={diaryTitle}
                      onChange={(e) => setDiaryTitle(e.target.value)}
                      placeholder="Misal: Top 5 makanan favoritku di Bandung"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
                    />
                    <label className="mt-4 block text-xs font-extrabold text-[#1E1B18]">
                      Catatan / cerita kuliner <span className="text-[#D9462F]">*</span>
                    </label>
                    <textarea
                      rows={8}
                      value={logText}
                      onChange={(e) => setLogText(e.target.value)}
                      placeholder="Tulis rekomendasi, cerita makan hari ini, atau list hidden gem versimu..."
                      className="mt-1.5 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] p-3 text-xs leading-relaxed outline-none focus:border-[#D9462F] focus:bg-white"
                    />
                  </div>

                  <div className="space-y-6">
                    <div>
                      <SectionTitle n="02" aside="Opsional">Tag tempat</SectionTitle>
                      <div className="mt-3">
                        <RestaurantAutocomplete
                          restaurants={restaurants}
                          selectedRestaurant={null}
                          onAddNewRestaurant={handleAddNewRestaurant}
                          placeholder="Cari & tag tempat makan..."
                          onSelect={(r) => {
                            if (!r) return;
                            if (!diaryTaggedPlaces.includes(r.name)) {
                              setDiaryTaggedPlaces((prev) => [...prev, r.name]);
                            }
                          }}
                        />
                      </div>
                      {diaryTaggedPlaces.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {diaryTaggedPlaces.map((place) => (
                            <span
                              key={place}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FDF3D7] py-1 pl-2.5 pr-1.5 text-[11px] font-bold text-[#8A5A00]"
                            >
                              <MapPin className="h-3 w-3" /> {place}
                              <button
                                type="button"
                                aria-label={`Hapus ${place}`}
                                onClick={() => setDiaryTaggedPlaces((prev) => prev.filter((x) => x !== place))}
                                className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-[#8A5A00]/15"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <SectionTitle n="03">Siapa yang bisa melihat</SectionTitle>
                      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Visibilitas diary">
                        {[
                          { id: "friends_only", label: "Teman", sub: "Saling follow" },
                          { id: "public", label: "Publik", sub: "Semua orang" },
                          { id: "private", label: "Hanya Saya", sub: "Privat" },
                        ].map((opt) => {
                          const active = diaryVisibility === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setDiaryVisibility(opt.id)}
                              className={`rounded-xl border px-3 py-2.5 text-left transition-colors duration-200 ${
                                active
                                  ? "border-[#D9462F] bg-[#FDF1EE]"
                                  : "border-[#E4DBC8] bg-white hover:border-[#1E1B18]"
                              }`}
                            >
                              <span className={`block text-xs font-extrabold ${active ? "text-[#D9462F]" : "text-[#1E1B18]"}`}>
                                {opt.label}
                              </span>
                              <span className="mt-0.5 block text-[10px] text-[#78716C]">{opt.sub}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <PhotoPicker photos={logPhotos} max={5} onAdd={addPhotos} onRemove={removePhoto} label="Foto" index="04" />
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#EFE7D8] bg-white px-5 py-4 sm:px-7">
              <p className="hidden min-w-0 flex-1 truncate text-xs text-[#78716C] sm:block">
                {logMode === "review"
                  ? logSelectedResto
                    ? `Review untuk ${logSelectedResto.name}`
                    : "Pilih restoran dulu"
                  : `Terlihat oleh: ${
                      { friends_only: "teman", public: "semua orang", private: "hanya kamu" }[diaryVisibility] || "teman"
                    }`}
              </p>
              <button
                type="submit"
                disabled={busy}
                className="flex h-12 w-full items-center justify-center rounded-full bg-[#D9462F] px-8 text-sm font-extrabold text-white hover:bg-[#C13A24] disabled:opacity-70 sm:h-11 sm:w-auto"
              >
                {busy ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : editing ? (
                  "Simpan Perubahan"
                ) : logMode === "review" ? (
                  "Publikasikan Review"
                ) : (
                  "Posting Diary"
                )}
              </button>
            </div>
          </form>
        </ModalOverlay>
      )}

      {tasteCardOpen && (
        <ModalOverlay onClose={() => setTasteCardOpen(false)} noPadding maxWidth="max-w-[480px] sm:max-w-[460px]">
          <div className="flex max-h-[92dvh] flex-col bg-[#FAF6EE]">
            <div className="flex items-center justify-between px-5 pt-4">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#D9462F]">Taste Card kamu</span>
              <button
                type="button"
                onClick={() => setTasteCardOpen(false)}
                aria-label="Tutup"
                className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-[#78716C] hover:bg-[#EFE7D8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-2 pt-3">
              <TasteTicket
                archetype={me.archetype}
                username={me.username}
                levels={tasteAllLevels}
                cuisines={meBase.tasteExtra?.cuisines || []}
                diet={meBase.tasteExtra?.diet || []}
                budget={meBase.tasteExtra?.budget}
                dateText={new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5 px-5 pb-5 pt-4">
              <button
                type="button"
                onClick={() => {
                  setTasteCardOpen(false);
                  setScreen("taste");
                }}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24]"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Taste Card
              </button>
              <button
                type="button"
                onClick={() =>
                  shareText(
                    "Taste Card BiteBox",
                    `Taste Card-ku di BiteBox: ${me.archetype}. Pedas ${me.tasteLevels.spicy}/5, manis ${me.tasteLevels.sweet}/5, gurih ${me.tasteLevels.savory}/5.`
                  )
                }
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#D9462F] bg-white text-xs font-extrabold text-[#D9462F] hover:bg-[#FDEEEB]"
              >
                <Share2 className="h-3.5 w-3.5" /> Bagikan
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {creditsOpen && (
        <ModalOverlay onClose={() => setCreditsOpen(false)} noPadding maxWidth="max-w-[480px] sm:max-w-[600px]">
          <div className="flex max-h-[88dvh] flex-col bg-white">
            <div className="flex items-start justify-between gap-4 border-b border-[#EFE7D8] px-5 py-4 sm:px-6">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#D9462F]">Kredit</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#1E1B18]">Foto makanan</h2>
                <p className="mt-1 text-xs text-[#78716C]">
                  Foto contoh dari Wikimedia Commons. Setiap foto memakai lisensi terbuka yang tertera di bawah.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreditsOpen(false)}
                aria-label="Tutup"
                className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="flex-1 divide-y divide-[#EFE7D8] overflow-y-auto px-5 sm:px-6">
              {Object.entries(FOOD_CREDITS).map(([slug, c]) => (
                <li key={slug} className="flex items-center gap-3 py-3">
                  <img src={`/images/food/${slug}.jpg`} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-[#1E1B18]">{c.title}</p>
                    <p className="truncate text-[11px] text-[#78716C]">
                      {c.artist || "Kontributor Wikimedia"} · {c.license}
                    </p>
                  </div>
                  <a
                    href={c.page}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-[11px] font-bold text-[#D9462F] underline"
                  >
                    Sumber
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </ModalOverlay>
      )}

      {/* ================================================================== */}
      {/* MODAL: CONNECTIONS (FOLLOWERS | FOLLOWING | MUTUALS — FIGMA)       */}
      {/* ================================================================== */}
      {connectionsModalOpen && (
        <ModalOverlay onClose={() => setConnectionsModalOpen(false)} noPadding maxWidth="max-w-[480px] sm:max-w-[560px]">
          <div className="flex max-h-[88dvh] flex-col bg-[#FAF6EE]">
            <div className="border-b border-[#EFE7D8] bg-white px-4 pt-4 pb-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setConnectionsModalOpen(false)}
                  aria-label="Kembali"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-[#1E1B18] hover:bg-[#FAF6EE]"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <h2 className="text-base font-extrabold text-[#D9462F]">Connections</h2>
                <span className="h-11 w-11" aria-hidden="true" />
              </div>

              <div className="mt-2.5 flex h-11 items-center gap-2 rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3.5 focus-within:border-[#D9462F] focus-within:bg-white">
                <Search className="h-4 w-4 shrink-0 text-[#A8A29E]" />
                <input
                  type="text"
                  value={connectionsSearch}
                  onChange={(e) => setConnectionsSearch(e.target.value)}
                  placeholder="Mau cari teman kuliner siapa hari ini?"
                  className="min-w-0 flex-1 bg-transparent text-xs text-[#1E1B18] outline-none placeholder:text-[#A8A29E]"
                />
                {connectionsSearch && (
                  <button
                    type="button"
                    onClick={() => setConnectionsSearch("")}
                    aria-label="Bersihkan pencarian"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#78716C] hover:bg-[#EFE7D8]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#F4EFE4] p-1">
                {[
                  { id: "followers", label: `Followers (${myFollowersList.length})` },
                  { id: "following", label: `Following (${myFollowingList.length})` },
                  { id: "mutuals", label: `Mutuals (${myMutualsList.length})` },
                ].map((tab) => {
                  const active = connectionsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setConnectionsTab(tab.id)}
                      className={`h-9 rounded-lg text-[11px] font-extrabold transition ${
                        active
                          ? "bg-white text-[#D9462F] shadow-sm"
                          : "text-[#78716C] hover:text-[#1E1B18]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">
              {filteredConnectionsList.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EFE7D8] text-[#78716C]">
                    <Utensils className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-[#1E1B18]">
                    {connectionsSearch.trim()
                      ? searchBusy
                        ? "Mencari..."
                        : "Pengguna tidak ditemukan"
                      : "Belum Ada Teman Kuliner"}
                  </h3>
                  <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[#78716C]">
                    {connectionsSearch.trim()
                      ? "Coba username atau nama lain."
                      : "Koneksi mutual akan muncul di sini saat foodies yang kamu ikuti juga mengikuti balik seleramu."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setConnectionsModalOpen(false);
                      setActiveTab("Feed");
                    }}
                    className="mt-5 h-11 rounded-full bg-[#D9462F] px-6 text-xs font-extrabold text-white shadow-sm hover:bg-[#C13A24]"
                  >
                    Jelajahi Diary & Review Terdekat
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#EFE7D8] rounded-2xl border border-[#EFE7D8] bg-white px-3.5">
                  {filteredConnectionsList.map((u) => {
                    const isFollowingUser = followingUserIds.includes(u.id);
                    const isMutualUser = u.followsMe && isFollowingUser;
                    return (
                      <div
                        key={u.id}
                        className="flex min-h-[68px] items-center justify-between gap-3 py-3"
                      >
                        <button
                          type="button"
                          onClick={() => openUserProfile(u)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left group"
                        >
                          <UserAvatar
                            src={u.avatar}
                            fallback={u.avatarFallback}
                            alt={u.displayName}
                            sizeClass="h-11 w-11"
                            className={isMutualUser ? "ring-2 ring-[#4E8C6F] ring-offset-2" : ""}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-xs font-extrabold text-[#1E1B18] group-hover:text-[#D9462F] transition">
                                {u.displayName}
                              </p>
                              {isMutualUser && (
                                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#EEF6F0] px-1.5 py-0.5 text-[9px] font-extrabold text-[#3D7A5E]">
                                  <ArrowLeftRight className="h-2.5 w-2.5" /> Mutual
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-[#78716C]">@{u.username}</p>
                            <span className="mt-1 inline-block rounded-md bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-bold text-[#57534E]">
                              {u.tasteBadge}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleFollowUser(u)}
                          className={`inline-flex h-10 min-w-[92px] shrink-0 items-center justify-center gap-1 rounded-full px-3 text-[11px] font-extrabold transition active:scale-95 ${
                            isMutualUser
                              ? "border border-[#CFE3D5] bg-[#EEF6F0] text-[#3D7A5E]"
                              : isFollowingUser
                                ? "border border-[#D6CFC2] bg-white text-[#57534E]"
                                : "bg-[#D9462F] text-white hover:bg-[#C13A24]"
                          }`}
                        >
                          {isMutualUser ? (
                            <>
                              <ArrowLeftRight className="h-3 w-3" /> Mutual
                            </>
                          ) : isFollowingUser ? (
                            "Following"
                          ) : u.followsMe ? (
                            "Follow Back"
                          ) : (
                            "Follow"
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* ================================================================== */}
      {/* MODAL: FILTER SELERA (EXPLORE)                                     */}
      {/* ================================================================== */}
      {filterOpen && (
        <ModalOverlay onClose={() => setFilterOpen(false)} noPadding>
          <div className="flex max-h-[88dvh] flex-col bg-white">
            <div className="flex items-center justify-between border-b border-[#EFE7D8] px-5 py-4">
              <h2 className="text-lg font-extrabold text-[#1E1B18]">Filter Selera</h2>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Tutup filter"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#78716C] hover:bg-[#FAF6EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              <div>
                <p className="text-xs font-extrabold text-[#1E1B18]">Tipe Tempat</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PLACE_TYPES.map((pt) => {
                    const active = draftFilters.placeTypes.includes(pt);
                    return (
                      <button
                        key={pt}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            placeTypes: active
                              ? prev.placeTypes.filter((x) => x !== pt)
                              : [...prev.placeTypes, pt],
                          }))
                        }
                        className={`min-h-[40px] rounded-full px-3.5 text-xs font-bold transition ${
                          active
                            ? "bg-[#D9462F] text-white"
                            : "border border-[#EFE7D8] bg-[#FAF6EE] text-[#57534E]"
                        }`}
                      >
                        {pt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold text-[#1E1B18]">Jenis Masakan</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {FILTER_CUISINES.map((c) => {
                    const active = draftFilters.cuisines.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            cuisines: active
                              ? prev.cuisines.filter((x) => x !== c)
                              : [...prev.cuisines, c],
                          }))
                        }
                        className={`min-h-[40px] rounded-full px-3.5 text-xs font-bold transition ${
                          active
                            ? "bg-[#D9462F] text-white"
                            : "border border-[#EFE7D8] bg-[#FAF6EE] text-[#57534E]"
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold text-[#1E1B18]">Tingkat Pedas</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SPICE_LEVELS.map((lvl) => {
                    const active = draftFilters.spiceLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            spiceLevel: active ? null : lvl,
                          }))
                        }
                        className={`min-h-[40px] rounded-full px-3.5 text-xs font-bold transition ${
                          active
                            ? "bg-[#D9462F] text-white"
                            : "border border-[#EFE7D8] bg-[#FAF6EE] text-[#57534E]"
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold text-[#1E1B18]">Suasana / Vibe</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {VIBE_OPTIONS.map((v) => {
                    const active = draftFilters.vibes.includes(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            vibes: active
                              ? prev.vibes.filter((x) => x !== v)
                              : [...prev.vibes, v],
                          }))
                        }
                        className={`min-h-[40px] rounded-full px-3.5 text-xs font-bold transition ${
                          active
                            ? "bg-[#627550] text-white"
                            : "border border-[#EFE7D8] bg-[#FAF6EE] text-[#57534E]"
                        }`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold text-[#1E1B18]">Budget</p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {BUDGET_TIERS.map((tier) => {
                    const active = draftFilters.budget === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            budget: active ? null : tier,
                          }))
                        }
                        className={`h-11 rounded-xl text-xs font-extrabold transition ${
                          active
                            ? "bg-[#1E1B18] text-white"
                            : "border border-[#EFE7D8] bg-[#FAF6EE] text-[#57534E]"
                        }`}
                      >
                        {tier}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#EFE7D8] bg-white px-5 py-3.5">
              <button
                type="button"
                onClick={() => {
                  resetAllFilters();
                  setFilterOpen(false);
                }}
                className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-extrabold text-[#57534E]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveFilters(draftFilters);
                  setFilterOpen(false);
                }}
                className="h-11 rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24]"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* ================================================================== */}
      {/* MODAL: VENUE HUB (DETAIL RESTORAN + MENU LEADERBOARD)              */}
      {/* ================================================================== */}
      {selectedRestaurant && (
        <ModalOverlay onClose={() => setSelectedRestaurant(null)} noPadding maxWidth="max-w-[480px] sm:max-w-[640px] lg:max-w-[780px]">
          <div className="flex max-h-[88dvh] flex-col bg-white">
            <div className="relative h-44 w-full shrink-0">
              <img
                src={selectedRestaurant.image}
                alt={selectedRestaurant.name}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedRestaurant(null)}
                aria-label="Tutup detail restoran"
                className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#1E1B18] shadow"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-[#1E1B18]">
                    {selectedRestaurant.name}
                  </h2>
                  <span className="shrink-0 rounded-full bg-[#FDF3D7] px-2.5 py-0.5 text-xs font-extrabold text-[#8A5A00]">
                    ★ {selectedRestaurant.rating ?? "–"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#78716C]">
                  {selectedRestaurant.area} · {selectedRestaurant.priceRange}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#627550]">
                  <Clock className="h-3.5 w-3.5" /> {selectedRestaurant.hours}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#44403C]">
                  {selectedRestaurant.description}
                </p>
              </div>

              {selectedRestaurant.signatureDishes?.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#78716C]">
                    Menu Favorit di Sini
                  </h3>
                  <div className="mt-2 space-y-2">
                    {selectedRestaurant.signatureDishes.map((dish, i) => (
                      <div
                        key={dish.name}
                        className="flex items-center justify-between rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          {dishImage(dish.name) ? (
                            <img src={dishImage(dish.name)} alt={dish.name} loading="lazy" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                          ) : null}
                          <span className="text-xs font-extrabold text-[#D9462F]">#{i + 1}</span>
                          <div>
                            <p className="text-xs font-extrabold text-[#1E1B18]">{dish.name}</p>
                            <p className="text-[10px] text-[#78716C]">{dish.votes} review</p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-[#8A5A00]">
                          ★ {dish.rating}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[10px] text-[#78716C]">Data tempat: © OpenStreetMap contributors</p>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-[#EFE7D8] p-4">
              <button
                type="button"
                onClick={() => {
                  saveToWishlist(
                    selectedRestaurant.signatureDishes?.[0]?.name || selectedRestaurant.name,
                    selectedRestaurant.name,
                    selectedRestaurant.area
                  );
                }}
                className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-extrabold text-[#1E1B18]"
              >
                Simpan ke Lists
              </button>
              <button
                type="button"
                onClick={() => {
                  const resto = selectedRestaurant;
                  setSelectedRestaurant(null);
                  openLogDishModal("review", resto);
                }}
                className="h-11 rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24]"
              >
                Tulis Review
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* ================================================================== */}
      {/* MODAL: DIARY THREAD DETAIL                                         */}
      {/* ================================================================== */}
      {activeDiaryThread && (
        <ModalOverlay onClose={() => setActiveDiaryThread(null)} noPadding maxWidth="max-w-[480px] sm:max-w-[700px] lg:max-w-[860px]">
          <div className="flex max-h-[88dvh] flex-col bg-[#FAF6EE]">
            <div className="flex items-center justify-between border-b border-[#EFE7D8] bg-white px-4 py-3">
              <button
                type="button"
                onClick={() => setActiveDiaryThread(null)}
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#FAF6EE]"
              >
                <ArrowLeft className="h-5 w-5 text-[#1E1B18]" />
              </button>
              <h2 className="text-sm font-extrabold text-[#D9462F]">Diary</h2>
              <span className="w-11" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-2xl border border-[#EFE7D8] bg-white p-4">
                <button
                  type="button"
                  onClick={() => openUserProfile(activeDiaryThread.authorId)}
                  className="flex items-center gap-2.5 text-left"
                >
                  <UserAvatar
                    src={getAvatarMedia(activeDiaryThread.authorId, activeDiaryThread.authorInitials).src}
                    fallback={getAvatarMedia(activeDiaryThread.authorId, activeDiaryThread.authorInitials).fallback}
                    alt={activeDiaryThread.authorName}
                    sizeClass="h-9 w-9"
                  />
                  <div>
                    <p className="text-xs font-extrabold text-[#1E1B18]">
                      {activeDiaryThread.authorName}
                    </p>
                    <p className="text-[11px] text-[#78716C]">@{activeDiaryThread.authorUsername}</p>
                  </div>
                </button>
                {activeDiaryThread.title && (
                  <h3 className="mt-3 text-sm font-extrabold text-[#1E1B18]">
                    {activeDiaryThread.title}
                  </h3>
                )}
                <p className="mt-1.5 text-xs leading-relaxed text-[#44403C]">
                  {activeDiaryThread.text}
                </p>
                {activeDiaryThread.images?.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {activeDiaryThread.images.map((src, idx) => (
                      <img
                        key={idx}
                        src={src}
                        alt="Diary"
                        onClick={() => setLightboxImage({ src, caption: activeDiaryThread.title })}
                        className="h-36 w-full cursor-pointer rounded-xl object-cover"
                      />
                    ))}
                  </div>
                )}
                <p className="mt-3 text-[11px] text-[#A8A29E]">{activeDiaryThread.timestamp}</p>
              </div>

              <div className="space-y-2.5">
                {(repliesByPost[activeDiaryThread.id] || []).map((rep) => {
                  const repAvatar = getAvatarMedia(rep.authorId, rep.authorInitials);
                  return (
                    <div
                      key={rep.id}
                      className="flex items-start gap-2.5 rounded-2xl border border-[#EFE7D8] bg-white p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => openUserProfile(rep.authorId)}
                        className="shrink-0"
                      >
                        <UserAvatar
                          src={repAvatar.src}
                          fallback={repAvatar.fallback}
                          alt={rep.authorName}
                          sizeClass="h-8 w-8"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUserProfile(rep.authorId)}
                            className="text-xs font-extrabold text-[#1E1B18] hover:text-[#D9462F]"
                          >
                            {rep.authorName}
                          </button>
                          <span className="text-[10px] text-[#78716C]">{rep.timeAgo}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#44403C]">{rep.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 border-t border-[#EFE7D8] bg-white p-3.5">
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendReply(activeDiaryThread.id);
                }}
                placeholder="Tulis balasan..."
                className="h-11 min-w-0 flex-1 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] px-4 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => handleSendReply(activeDiaryThread.id)}
                className="h-11 shrink-0 rounded-full bg-[#D9462F] px-5 text-xs font-extrabold text-white"
              >
                Balas
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* ================================================================== */}
      {/* MODAL: EDIT PROFILE                                                */}
      {/* ================================================================== */}
      {editProfileOpen && (
        <ModalOverlay onClose={() => setEditProfileOpen(false)} maxWidth="max-w-[480px] sm:max-w-[560px]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1E1B18]">Edit Profile</h2>
            <button
              type="button"
              onClick={() => setEditProfileOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#FAF6EE]"
            >
              <X className="h-5 w-5 text-[#78716C]" />
            </button>
          </div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-[#EFE7D8] bg-[#FAF6EE]">
            <img
              src={editCover?.preview || me.coverImage}
              alt="Cover profil"
              className="h-24 w-full object-cover"
            />
            <div className="flex flex-wrap items-center gap-2 p-2.5">
              <span className="mr-auto pl-1 text-xs font-extrabold text-[#1E1B18]">Cover</span>
              <FileButton icon={ImageIcon} text="Galeri" onFile={(f) => pickProfileImage(f, setEditCover)} />
              <FileButton icon={Camera} text="Kamera" capture="environment" onFile={(f) => pickProfileImage(f, setEditCover)} />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <UserAvatar
              src={editAvatar?.preview || me.avatar}
              fallback={me.avatarFallback}
              alt={me.displayName}
              sizeClass="h-16 w-16"
            />
            <div className="flex flex-wrap gap-2">
              <FileButton icon={ImageIcon} text="Ganti Foto" onFile={(f) => pickProfileImage(f, setEditAvatar)} />
              <FileButton icon={Camera} text="Kamera" capture="user" onFile={(f) => pickProfileImage(f, setEditAvatar)} />
            </div>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const next = {
                displayName: (editForm.displayName.trim() || meBase.displayName).slice(0, 40),
                username: meBase.username, // username = identitas login, tidak diubah
                bio: editForm.bio.trim().slice(0, 300),
                location: editForm.location.trim() || meBase.location,
              };
              setBusy(true);
              let newAvatar = null;
              let newCover = null;
              try {
                if (editAvatar?.file) {
                  newAvatar = await api.uploadImage("avatars", meBase.uid, editAvatar.file);
                  next.avatar = newAvatar;
                }
                if (editCover?.file) {
                  newCover = await api.uploadImage("avatars", meBase.uid, editCover.file, { maxDim: 1400 });
                  next.cover = newCover;
                }
                await api.updateProfile(meBase.uid, next);
                setMe((prev) => ({
                  ...prev,
                  ...next,
                  avatar: newAvatar ? api.publicUrl("avatars", newAvatar) : prev.avatar,
                  coverImage: newCover ? api.publicUrl("avatars", newCover) : prev.coverImage,
                  initials: api.initialsOf(next.displayName),
                }));
                setEditAvatar(null);
                setEditCover(null);
                setEditProfileOpen(false);
                showToast("Profil berhasil diperbarui");
              } catch (err) {
                await api.removeFiles("avatars", [newAvatar, newCover]);
                failToast(err, "Gagal memperbarui profil.");
              } finally {
                setBusy(false);
              }
            }}
            className="mt-4 space-y-3"
          >
            <div>
              <label className="text-xs font-bold text-[#1E1B18]">Nama</label>
              <input
                type="text"
                value={editForm.displayName}
                onChange={(e) => setEditForm((p) => ({ ...p, displayName: e.target.value }))}
                className="mt-1 h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E1B18]">Username</label>
              <input
                type="text"
                value={editForm.username}
                readOnly
                aria-readonly="true"
                onChange={() => {}}
                className="mt-1 h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E1B18]">Bio</label>
              <textarea
                rows={2}
                value={editForm.bio}
                onChange={(e) => setEditForm((p) => ({ ...p, bio: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] p-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E1B18]">Lokasi</label>
              <input
                type="text"
                value={editForm.location}
                onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))}
                className="mt-1 h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
            </div>
            <div className="pt-2 space-y-2">
              <button
                type="submit"
                className="h-11 w-full rounded-full bg-[#D9462F] text-xs font-extrabold text-white hover:bg-[#C13A24]"
              >
                Simpan Perubahan
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditProfileOpen(false);
                  setScreen("taste");
                }}
                className="h-11 w-full rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]"
              >
                Atur Ulang Taste Profile
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPwForm({ current: "", next: "" });
                    setPwOpen(true);
                  }}
                  className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]"
                >
                  Ganti Password
                </button>
                <button
                  type="button"
                  onClick={() => setRecoveryConfirm(true)}
                  className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]"
                >
                  Kode Pemulihan
                </button>
              </div>
              {!isStandalone && (
                <button
                  type="button"
                  onClick={handleInstall}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]"
                >
                  <Smartphone className="h-4 w-4 text-[#D9462F]" /> Pasang di Layar Utama
                </button>
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPrivacyOpen(true)}
                    className="h-11 px-2 text-xs font-bold text-[#78716C] underline"
                  >
                    Kebijakan Privasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditsOpen(true)}
                    className="h-11 px-2 text-xs font-bold text-[#78716C] underline"
                  >
                    Kredit foto
                  </button>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirm("");
                    setDeleteOpen(true);
                  }}
                  className="h-11 px-2 text-xs font-bold text-[#D9462F]"
                >
                  Hapus Akun
                </button>
              </div>
            </div>
          </form>
        </ModalOverlay>
      )}

      {/* ================================================================== */}
      {/* MODAL: IMAGE LIGHTBOX (TUGAS E — PREVIEW GAMBAR BESAR)             */}
      {/* ================================================================== */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1E1B18]/85 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Tutup gambar"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImage.src}
            alt={lightboxImage.caption || "Preview foto"}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
          {lightboxImage.caption && (
            <p className="mt-3 max-w-md text-center text-xs font-medium text-white/90">
              {lightboxImage.caption}
            </p>
          )}
        </div>
      )}

      {deleteOpen && (
        <ModalOverlay onClose={() => !busy && setDeleteOpen(false)}>
          <h2 className="text-base font-extrabold text-[#1E1B18]">Hapus akun?</h2>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Akun, profil, review, diary, balasan, daftar tersimpan, dan foto yang kamu unggah akan dihapus permanen
            dan tidak bisa dipulihkan.
          </p>
          <label className="mt-4 block text-xs font-bold text-[#1E1B18]">
            Ketik <span className="text-[#D9462F]">{meBase.username}</span> untuk mengonfirmasi
          </label>
          <input
            type="text"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            className="mt-1 h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
          />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setDeleteOpen(false)}
              className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={busy || deleteConfirm.trim().toLowerCase() !== meBase.username.toLowerCase()}
              className="flex h-11 items-center justify-center rounded-full bg-[#D9462F] text-xs font-extrabold text-white disabled:opacity-40"
            >
              {busy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                "Hapus Permanen"
              )}
            </button>
          </div>
        </ModalOverlay>
      )}
      {confirmDelete && (
        <ModalOverlay onClose={() => !busy && setConfirmDelete(null)}>
          <h2 className="text-base font-extrabold text-[#1E1B18]">
            {confirmDelete.kind === "review" ? "Hapus review?" : "Hapus diary?"}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Postingan beserta like, balasan, dan fotonya akan dihapus permanen.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmDelete(null)}
              className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmDelete}
              className="flex h-11 items-center justify-center rounded-full bg-[#D9462F] text-xs font-extrabold text-white disabled:opacity-60"
            >
              {busy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                "Hapus"
              )}
            </button>
          </div>
        </ModalOverlay>
      )}
      {recoveryEl}
      {recoveryConfirm && (
        <ModalOverlay onClose={() => setRecoveryConfirm(false)}>
          <h2 className="text-base font-extrabold text-[#1E1B18]">Buat kode pemulihan baru?</h2>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Kode lama langsung tidak berlaku. Pastikan kamu menyimpan kode yang baru.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setRecoveryConfirm(false)} className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]">
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                setRecoveryConfirm(false);
                showRecoveryCode(false);
              }}
              className="h-11 rounded-full bg-[#D9462F] text-xs font-extrabold text-white"
            >
              Buat Kode
            </button>
          </div>
        </ModalOverlay>
      )}
      {pwOpen && (
        <ModalOverlay onClose={() => !busy && setPwOpen(false)}>
          <h2 className="text-base font-extrabold text-[#1E1B18]">Ganti password</h2>
          <form onSubmit={handleChangePassword} className="mt-3 space-y-3">
            <div>
              <label className="text-xs font-bold text-[#1E1B18]">Password saat ini</label>
              <input
                type="password"
                value={pwForm.current}
                onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
                autoComplete="current-password"
                required
                className="mt-1 h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E1B18]">Password baru (8–72 karakter)</label>
              <input
                type="password"
                value={pwForm.next}
                onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                className="mt-1 h-11 w-full rounded-xl border border-[#EFE7D8] bg-[#FAF6EE] px-3 text-xs outline-none focus:border-[#D9462F] focus:bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" disabled={busy} onClick={() => setPwOpen(false)} className="h-11 rounded-full border border-[#EFE7D8] bg-[#FAF6EE] text-xs font-bold text-[#1E1B18]">
                Batal
              </button>
              <button type="submit" disabled={busy} className="flex h-11 items-center justify-center rounded-full bg-[#D9462F] text-xs font-extrabold text-white disabled:opacity-60">
                {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : "Simpan"}
              </button>
            </div>
          </form>
        </ModalOverlay>
      )}
      {installHelp && (
        <ModalOverlay onClose={() => setInstallHelp(false)}>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDEEEB] text-[#D9462F]">
            <Smartphone className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-extrabold text-[#1E1B18]">Pasang BiteBox di layar utama</h2>
          {isIOS ? (
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#44403C]">
              <li>Buka BiteBox di <b>Safari</b> (bukan Chrome atau aplikasi lain).</li>
              <li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas) di bawah layar.</li>
              <li>Pilih <b>Tambah ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.</li>
              <li>Buka BiteBox dari ikon baru di layar utama.</li>
            </ol>
          ) : (
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#44403C]">
              <li>Buka BiteBox di <b>Chrome</b> (Android).</li>
              <li>Ketuk menu <b>⋮</b> di kanan atas.</li>
              <li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke Layar Utama</b>.</li>
              <li>Buka BiteBox dari ikon baru di layar utama.</li>
            </ol>
          )}
          <button type="button" onClick={() => setInstallHelp(false)} className="mt-4 h-11 w-full rounded-full bg-[#D9462F] text-xs font-extrabold text-white">
            Mengerti
          </button>
        </ModalOverlay>
      )}
      {privacyEl}
      {nearbyOpen && (
        <NearbyPage
          restaurants={restaurants}
          reviews={reviews}
          userPos={userPos}
          onRequestLocation={requestLocation}
          onClose={() => setNearbyOpen(false)}
          onOpenRestaurant={(r) => setSelectedRestaurant(r)}
        />
      )}
      {toastEl}
    </div>
  );
}