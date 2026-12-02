import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Heart, Minus, Share2, X } from "lucide-react";
import { archetypeOf } from "./lib/api";
import { foodSrc } from "./lib/foodImages";

// ============================================================================
// Taste Profile: intro, 4 langkah, lalu Taste Card berbentuk nota.
// ============================================================================

export const CUISINES = [
  { id: "Indonesian", slug: "nasi-padang", sub: "Nasi padang, sate, soto" },
  { id: "Japanese", slug: "sushi", sub: "Sushi, ramen, izakaya" },
  { id: "Korean", slug: "korean-bbq", sub: "BBQ, tteokbokki" },
  { id: "Western", slug: "steak", sub: "Burger, steak, brunch" },
  { id: "Italian", slug: "pizza-margherita", sub: "Pasta & pizza" },
  { id: "Chinese", slug: "dimsum", sub: "Dimsum, mie, bakmi" },
  { id: "Thai", slug: "tom-yum", sub: "Tom yum, pad thai" },
  { id: "Dessert & Kopi", slug: "dessert", sub: "Manis & ngopi santai" },
];

const DIMS = [
  { key: "spicy", label: "Pedas", hint: "Sambal, seblak, level cabai", color: "#D9462F" },
  { key: "sweet", label: "Manis", hint: "Kue, dessert, minuman manis", color: "#E8B849" },
  { key: "savory", label: "Gurih", hint: "Kaldu, santan, umami", color: "#627550" },
  { key: "sour", label: "Asam", hint: "Rujak, jeruk, cuka", color: "#3B3733" },
  { key: "spice", label: "Rempah", hint: "Rendang, kari, bumbu kuat", color: "#8A5A3C" },
];
const LEVEL_WORD = ["", "Minim", "Ringan", "Sedang", "Berani", "Maksimal"];

const CARD_TONES = [
  { bg: "#E8B849", fg: "#1E1B18", sub: "rgba(30,27,24,0.7)" },
  { bg: "#D9462F", fg: "#FFFFFF", sub: "rgba(255,255,255,0.8)" },
  { bg: "#627550", fg: "#FFFFFF", sub: "rgba(255,255,255,0.8)" },
  { bg: "#25221E", fg: "#FFFFFF", sub: "rgba(255,255,255,0.7)" },
];
const SWIPE_CARDS = [
  { id: "nasgor", slug: "nasi-goreng", name: "Nasi Goreng Kampung", sub: ["Gurih", "Pedas", "Indonesian"], fx: { savory: 1, spicy: 1 } },
  { id: "seblak", slug: "seblak", name: "Seblak Level 5", sub: ["Pedas", "Gurih", "Rempah"], fx: { spicy: 2, spice: 1 } },
  { id: "martabak", slug: "martabak-manis", name: "Martabak Manis", sub: ["Manis", "Legit", "Dessert"], fx: { sweet: 2 } },
  { id: "sushi", slug: "salmon-aburi", name: "Sushi Salmon", sub: ["Gurih", "Segar", "Japanese"], fx: { savory: 1, sour: 0.5 } },
  { id: "rujak", slug: "rujak", name: "Rujak Mangga Muda", sub: ["Asam", "Pedas", "Segar"], fx: { sour: 2, spicy: 0.5 } },
  { id: "rendang", slug: "rendang", name: "Rendang Padang", sub: ["Rempah", "Gurih", "Padang"], fx: { spice: 2, savory: 1 } },
  { id: "kopi", slug: "es-kopi-susu", name: "Es Kopi Gula Aren", sub: ["Manis", "Kopi", "Ngopi"], fx: { sweet: 1 } },
  { id: "mieayam", slug: "mie-ayam-bakso", name: "Mie Ayam Bakso", sub: ["Gurih", "Comfort food"], fx: { savory: 1.5 } },
];

const DIETS = ["Halal", "Vegetarian", "Vegan", "Pescatarian", "Gluten-free"];
const ALLERGIES = ["Seafood", "Kacang", "Susu", "Telur", "Pedas ekstrem"];
const BUDGETS = [
  { id: "Hemat", range: "Di bawah Rp25 rb / orang" },
  { id: "Sedang", range: "Rp25–75 rb / orang" },
  { id: "Sultan", range: "Di atas Rp75 rb / orang" },
];

const clamp = (n) => Math.max(1, Math.min(5, n));
const TOTAL_STEPS = 4;
const RULE = "border-[#E4DBC8]";

function Meter({ value, color, h = "h-2.5" }) {
  return (
    <span className="flex flex-1 gap-1" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`${h} flex-1 rounded-[3px] transition-colors duration-300`}
          style={{ background: n <= value ? color : "#E7DFCF" }}
        />
      ))}
    </span>
  );
}

function Label({ children, className = "" }) {
  return (
    <p className={`text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#78716C] ${className}`}>
      {children}
    </p>
  );
}

export default function TasteWizard({
  initial,
  isFirstRun,
  username,
  saving,
  onSave,
  onSkip,
  onClose,
  onShare,
}) {
  const [step, setStep] = useState(isFirstRun ? 0 : 1);
  const [dir, setDir] = useState(1);
  const [levels, setLevels] = useState({
    spicy: initial.levels.spicy,
    sweet: initial.levels.sweet,
    savory: initial.levels.savory,
    sour: initial.extra.sour ?? 3,
    spice: initial.extra.spice ?? 3,
  });
  const [cuisines, setCuisines] = useState(initial.extra.cuisines || []);
  const [diet, setDiet] = useState(initial.extra.diet || []);
  const [allergies, setAllergies] = useState(initial.extra.allergies || []);
  const [budget, setBudget] = useState(initial.extra.budget || "Sedang");
  const [swipes, setSwipes] = useState({});
  const [leaving, setLeaving] = useState(null);
  const topRef = useRef(null);

  const go = (n) => {
    setDir(n >= step ? 1 : -1);
    setStep(n);
  };
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
    window.scrollTo({ top: 0 });
  }, [step]);

  const rated = Object.keys(swipes).length;
  const swipeDone = rated >= SWIPE_CARDS.length;
  const cardIndex = Math.min(rated, SWIPE_CARDS.length - 1);
  const card = SWIPE_CARDS[cardIndex];
  const tone = CARD_TONES[cardIndex % CARD_TONES.length];

  const rate = (v) => {
    if (leaving !== null || swipeDone) return;
    setLeaving(v);
    window.setTimeout(() => {
      setSwipes((prev) => ({ ...prev, [card.id]: v }));
      setLeaving(null);
    }, 230);
  };
  useEffect(() => {
    if (step === 3 && swipeDone) {
      const t = window.setTimeout(() => go(4), 350);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [step, swipeDone]); // eslint-disable-line react-hooks/exhaustive-deps

  // Taste check menggeser level sedikit: "Suka" menambah, "Nggak" mengurangi.
  const finalLevels = useMemo(() => {
    const out = {};
    DIMS.forEach(({ key }) => {
      let delta = 0;
      SWIPE_CARDS.forEach((c) => {
        if (swipes[c.id] != null && c.fx[key]) delta += c.fx[key] * swipes[c.id];
      });
      out[key] = clamp(Math.round(levels[key] + delta * 0.5));
    });
    return out;
  }, [levels, swipes]);

  const toggle = (setter) => (v) =>
    setter((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));

  const tri = { spicy: finalLevels.spicy, sweet: finalLevels.sweet, savory: finalLevels.savory };
  const archetype = archetypeOf(tri);
  const ranked = [...DIMS].sort((a, b) => finalLevels[b.key] - finalLevels[a.key]);
  const dateText = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  const payload = () => ({
    levels: tri,
    extra: { sour: finalLevels.sour, spice: finalLevels.spice, cuisines, diet, allergies, budget },
  });

  const Heading = ({ n, title, sub }) => (
    <header>
      <Label className="!text-[#D9462F]">
        Langkah {n} dari {TOTAL_STEPS}
      </Label>
      <h1 className="mt-2 text-[28px] font-extrabold leading-[1.1] tracking-tight text-[#1E1B18]">{title}</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-[#78716C]">{sub}</p>
    </header>
  );

  const stepBody = {
    0: (
      <div className="flex flex-1 flex-col">
        <img
          src="/images/bitebox-lockup.png"
          alt="bitebox"
          className="mb-5 h-8 w-auto self-start select-none"
        />
        <section className="relative min-h-[300px] overflow-hidden rounded-[28px] bg-[#D9462F] p-6 text-white sm:min-h-[330px]">
          <img
            src="/images/bitebox-logo.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-10 h-[290px] w-[290px] select-none object-contain"
            style={{ filter: "brightness(0) invert(1)", opacity: 0.13 }}
          />
          <div className="absolute inset-x-6 bottom-6">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/75">Akunmu sudah jadi</p>
            <h1 className="mt-2 text-[34px] font-extrabold leading-[1.05] tracking-tight">
              Kenalan sama selera makanmu
            </h1>
            <p className="mt-3 max-w-[34ch] text-[13px] leading-relaxed text-white/90">
              Jawab beberapa pertanyaan singkat, biar BiteBox tahu tempat makan yang pas buat kamu.
            </p>
          </div>
        </section>
        <ol className="mt-5">
          {[
            ["Rasa", "Atur seberapa kuat pedas, manis, dan gurihmu."],
            ["Kuliner", "Pilih masakan yang paling sering kamu cari."],
            ["Taste check", "Geser beberapa menu: ngiler atau skip."],
          ].map(([t, d], i) => (
            <li key={t} className={`flex items-baseline gap-4 border-t py-3.5 ${RULE}`}>
              <span className="w-7 text-sm font-extrabold tabular-nums text-[#D9462F]">0{i + 1}</span>
              <span>
                <span className="block text-sm font-extrabold text-[#1E1B18]">{t}</span>
                <span className="mt-0.5 block text-xs text-[#78716C]">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    ),

    1: (
      <>
        <Heading n={1} title="Kamu suka masakan apa?" sub="Pilih minimal 3 favoritmu. Makin banyak, makin pas rekomendasinya." />
        <div className="mt-5 flex items-center justify-between">
          <Label>Masakan</Label>
          <span className="text-xs font-extrabold tabular-nums text-[#1E1B18]">
            {cuisines.length}
            <span className="text-[#A8A29E]"> / {CUISINES.length}</span>
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          {CUISINES.map((c, i) => {
            const on = cuisines.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(setCuisines)(c.id)}
                style={{
                  animationDelay: `${i * 30}ms`,
                  backgroundImage: foodSrc(c.slug)
                    ? `linear-gradient(${
                        on ? "rgba(217,70,47,0.86), rgba(217,70,47,0.92)" : "rgba(30,27,24,0.05) 15%, rgba(30,27,24,0.82)"
                      }), url(${foodSrc(c.slug)})`
                    : undefined,
                }}
                className={`bb-rise relative flex min-h-[118px] flex-col justify-end overflow-hidden rounded-2xl border bg-cover bg-center p-3.5 text-left text-white transition-all duration-200 ${
                  foodSrc(c.slug) ? "" : on ? "bg-[#D9462F]" : "bg-[#25221E]"
                } ${on ? "border-[#D9462F]" : "border-transparent hover:-translate-y-0.5"}`}
              >
                <span
                  className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-md border transition-colors duration-200 ${
                    on ? "border-white bg-white text-[#D9462F]" : "border-white/70 text-transparent"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
                </span>
                <span className="block text-[17px] font-extrabold leading-tight tracking-tight">{c.id}</span>
                <span className="mt-1 block text-[11px] leading-snug text-white/85">{c.sub}</span>
              </button>
            );
          })}
        </div>
      </>
    ),

    2: (
      <>
        <Heading n={2} title="Seberapa berani lidahmu?" sub="Geser sesuai seleramu. Nggak ada jawaban salah, kok." />
        <div className="mt-4">
          {DIMS.map((row, ri) => {
            const v = levels[row.key];
            return (
              <div
                key={row.key}
                style={{ animationDelay: `${ri * 40}ms` }}
                className={`bb-rise border-t py-4 ${RULE}`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span>
                    <span className="block text-base font-extrabold text-[#1E1B18]">{row.label}</span>
                    <span className="block text-[11px] text-[#78716C]">{row.hint}</span>
                  </span>
                  <span
                    key={v}
                    className="bb-pop text-xs font-extrabold"
                    style={{ color: row.key === "sweet" ? "#8A5A00" : row.color }}
                  >
                    {LEVEL_WORD[v]}
                  </span>
                </div>
                <div className="mt-3 flex gap-1.5" role="radiogroup" aria-label={`Level ${row.label}`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={v === n}
                      aria-label={`${row.label} ${n} dari 5`}
                      onClick={() => setLevels((p) => ({ ...p, [row.key]: n }))}
                      className="flex h-10 flex-1 items-center justify-center rounded-lg text-[11px] font-extrabold tabular-nums transition-all duration-300 hover:brightness-95"
                      style={{
                        background: n <= v ? row.color : "#EDE5D3",
                        color: n <= v ? (row.key === "sweet" ? "#1E1B18" : "#FFFFFF") : "#A8A29E",
                        transitionDelay: n <= v ? `${n * 20}ms` : "0ms",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </>
    ),

    3: (
      <>
        <Heading n={3} title="Yang mana bikin ngiler?" sub="Nilai beberapa hidangan. Ini cara tercepat BiteBox kenal seleramu." />
        <div className="mt-5 flex items-center justify-between">
          <Label>
            Kartu {Math.min(rated + 1, SWIPE_CARDS.length)} dari {SWIPE_CARDS.length}
          </Label>
          <span className="flex gap-1" aria-hidden="true">
            {SWIPE_CARDS.map((c) => (
              <span
                key={c.id}
                className={`h-1.5 w-4 rounded-full transition-colors duration-300 ${
                  swipes[c.id] != null ? "bg-[#1E1B18]" : "bg-[#E4DBC8]"
                }`}
              />
            ))}
          </span>
        </div>
        <div className="relative mt-3 h-[290px]">
          <div className="absolute inset-x-4 top-3 h-full rounded-[24px] border border-[#E4DBC8] bg-white" />
          <div className="absolute inset-x-2 top-1.5 h-full rounded-[24px] border border-[#E4DBC8] bg-[#F6F0E3]" />
          {!swipeDone && (
            <article
              key={card.id}
              style={{ background: tone.bg, color: "#FFFFFF" }}
              className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[24px] p-6 ${
                leaving === null
                  ? "bb-card-in"
                  : leaving > 0
                    ? "bb-card-out-r"
                    : leaving < 0
                      ? "bb-card-out-l"
                      : "bb-card-out-u"
              }`}
            >
              {foodSrc(card.slug) && (
                <>
                  <img src={foodSrc(card.slug)} alt={card.name} className="absolute inset-0 h-full w-full object-cover" />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{ background: "linear-gradient(to top, rgba(30,27,24,0.88) 8%, rgba(30,27,24,0.15) 62%, rgba(30,27,24,0.35))" }}
                  />
                </>
              )}
              <span className="relative text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/85">
                Menu {String(cardIndex + 1).padStart(2, "0")}
              </span>
              <div className="relative">
                <h2 className="text-[34px] font-extrabold leading-[1.04] tracking-tight">{card.name}</h2>
                <p className="mt-3 text-[13px] font-semibold text-white/85">{card.sub.join("  ·  ")}</p>
              </div>
            </article>
          )}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {[
            { v: -1, label: "Nggak", Icon: X, cls: "border border-[#CFC6B2] bg-white text-[#1E1B18] hover:border-[#1E1B18]" },
            { v: 0, label: "Biasa", Icon: Minus, cls: "border border-[#E8B849] bg-[#FDF3D7] text-[#6B4700] hover:bg-[#FBEAB8]" },
            { v: 1, label: "Suka", Icon: Heart, cls: "border border-[#D9462F] bg-[#D9462F] text-white hover:bg-[#C13A24]" },
          ].map(({ v, label, Icon, cls }) => (
            <button
              key={label}
              type="button"
              disabled={swipeDone}
              onClick={() => rate(v)}
              className={`flex h-12 items-center justify-center gap-1.5 rounded-full text-sm font-extrabold transition-colors duration-200 disabled:opacity-50 ${cls}`}
            >
              <Icon className="h-4 w-4" strokeWidth={2.5} /> {label}
            </button>
          ))}
        </div>
      </>
    ),

    4: (
      <>
        <Heading n={4} title="Ada yang perlu dihindari?" sub="Biar rekomendasinya aman dan sesuai kantong. Boleh dikosongkan." />
        <Group title="Preferensi diet" items={DIETS} sel={diet} onToggle={toggle(setDiet)} />
        <Group title="Alergi & pantangan" items={ALLERGIES} sel={allergies} onToggle={toggle(setAllergies)} />
        <Label className="mt-7">Budget makan biasanya</Label>
        <div className="mt-2 space-y-2" role="radiogroup" aria-label="Budget makan">
          {BUDGETS.map((b) => {
            const on = budget === b.id;
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setBudget(b.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors duration-200 ${
                  on ? "border-[#D9462F] bg-[#FDF1EE]" : "border-[#E4DBC8] bg-white hover:border-[#1E1B18]"
                }`}
              >
                <span>
                  <span className="block text-sm font-extrabold text-[#1E1B18]">{b.id}</span>
                  <span className="block text-[11px] text-[#78716C]">{b.range}</span>
                </span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
                    on ? "border-[#D9462F]" : "border-[#CFC6B2]"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full transition-transform duration-200 ${on ? "scale-100 bg-[#D9462F]" : "scale-0"}`} />
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-5 text-[11px] leading-relaxed text-[#78716C]">
          Diet, alergi, dan budget disimpan di Taste Profile. Hanya kamu dan temanmu (saling follow) yang bisa melihatnya.
        </p>
      </>
    ),

    5: (
      <>
        <Label className="!text-[#D9462F]">Selesai</Label>
        <h1 className="mt-2 text-[28px] font-extrabold leading-[1.1] tracking-tight text-[#1E1B18]">
          Taste Card kamu jadi!
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#78716C]">
          Beginilah BiteBox mengenal seleramu. Bisa kamu ubah kapan saja.
        </p>
        <TasteTicket
          className="mt-6"
          archetype={archetype}
          username={username}
          levels={finalLevels}
          cuisines={cuisines}
          diet={diet}
          budget={budget}
          dateText={dateText}
        />
      </>
    ),
  };

  const canNext = step === 1 ? cuisines.length >= 3 : true;
  const primary = (() => {
    if (step === 0) return { label: "Mulai", onClick: () => go(1) };
    if (step === 4) return { label: "Selesai & buat Taste Card", onClick: () => go(5) };
    if (step === 5) return { label: "Mulai Jelajah", onClick: () => onSave(payload()) };
    return {
      label: step === 1 && !canNext ? `Pilih ${3 - cuisines.length} lagi` : "Lanjut",
      onClick: () => go(step + 1),
    };
  })();

  return (
    <div className="min-h-[100dvh] bg-[#FAF6EE]">
      <div ref={topRef} className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col px-5 pt-5">
        {step >= 1 && step <= 4 && (
          <div className="mb-6 flex items-center gap-3">
            <button
              type="button"
              aria-label="Kembali"
              onClick={() => (step === 1 ? (isFirstRun ? go(0) : onClose()) : go(step - 1))}
              className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#1E1B18] hover:bg-[#EFE7D8]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div
              className="flex flex-1 gap-1.5"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={TOTAL_STEPS}
              aria-valuenow={step}
            >
              {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors duration-500 ${
                    i < step ? "bg-[#D9462F]" : "bg-[#E4DBC8]"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={isFirstRun ? onSkip : onClose}
              className="shrink-0 px-1 text-xs font-bold text-[#78716C] hover:text-[#D9462F]"
            >
              {isFirstRun ? "Lewati" : "Batal"}
            </button>
          </div>
        )}

        <div key={step} className={`flex flex-1 flex-col ${dir > 0 ? "bb-step-fwd" : "bb-step-back"}`}>
          {stepBody[step]}
        </div>

        <div className="sticky bottom-0 -mx-5 mt-6 bg-gradient-to-t from-[#FAF6EE] from-70% to-transparent px-5 pb-5 pt-5">
          <button
            type="button"
            disabled={!canNext || saving}
            onClick={primary.onClick}
            className="flex h-12 w-full items-center justify-center rounded-full bg-[#D9462F] text-sm font-extrabold text-white hover:bg-[#C13A24] disabled:cursor-not-allowed disabled:bg-[#E9A99D]"
          >
            {saving ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              primary.label
            )}
          </button>
          {step === 0 && (
            <>
              <p className="mt-3 text-center text-[11px] text-[#A8A29E]">Sekitar 1 menit · bisa kamu ubah kapan saja</p>
              <button
                type="button"
                onClick={onSkip}
                className="mx-auto mt-1.5 block px-3 py-1 text-xs font-bold text-[#78716C] hover:text-[#D9462F]"
              >
                Lewati dulu
              </button>
            </>
          )}
          {step === 5 && (
            <button
              type="button"
              onClick={() =>
                onShare(
                  `Taste Card-ku di BiteBox: ${archetype}. Pedas ${finalLevels.spicy}/5, manis ${finalLevels.sweet}/5, gurih ${finalLevels.savory}/5.`
                )
              }
              className="mt-2.5 flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-[#D9462F] bg-transparent text-sm font-extrabold text-[#D9462F] hover:bg-[#FDF1EE]"
            >
              <Share2 className="h-4 w-4" /> Bagikan Taste Card
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const PAPER_TOP = { background: "radial-gradient(circle at 9px 100%, transparent 6px, #fff 6.5px) 0 0 / 18px 10px repeat-x" };
const PAPER_BOTTOM = { background: "radial-gradient(circle at 9px 0, transparent 6px, #fff 6.5px) 0 0 / 18px 10px repeat-x" };

// Taste Card berbentuk nota. Dipakai di akhir wizard dan di jendela "Taste Card" aplikasi.
export function TasteTicket({ archetype, username, levels, cuisines = [], diet = [], budget, dateText, className = "" }) {
  const shown = DIMS.filter((d) => levels[d.key] != null).sort((a, b) => levels[b.key] - levels[a.key]);
  const range = BUDGETS.find((b) => b.id === budget)?.range;
  return (
    <div className={`bb-pop ${className}`} style={{ filter: "drop-shadow(0 8px 14px rgba(30,27,24,0.10))" }}>
      <div className="h-2.5" style={PAPER_TOP} />
      <div className="bg-white px-6 pb-2 pt-4 text-[#1E1B18]">
        <div className="flex items-center justify-between">
          <img src="/images/bitebox-lockup.png" alt="bitebox" className="h-7 w-auto" />
          <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#78716C]">Taste Card</span>
        </div>
        <h2 className="mt-5 text-[26px] font-extrabold leading-[1.1] tracking-tight">{archetype}</h2>
        <p className="mt-1 text-xs font-semibold text-[#78716C]">@{username}</p>

        <div className="mt-5 border-t border-dashed border-[#CFC6B2] pt-4">
          {shown.map((d) => (
            <div key={d.key} className="flex items-center gap-3 py-1.5">
              <span className="w-14 text-xs font-extrabold">{d.label}</span>
              <Meter value={levels[d.key]} color={d.color} />
              <span className="w-8 text-right text-xs font-extrabold tabular-nums">{levels[d.key]}/5</span>
            </div>
          ))}
        </div>

        <dl className="mt-4 space-y-2.5 border-t border-dashed border-[#CFC6B2] pt-4 text-xs">
          <div className="flex gap-3">
            <dt className="w-14 shrink-0 font-extrabold text-[#78716C]">Favorit</dt>
            <dd className="font-bold">{cuisines.length ? cuisines.join(", ") : "Belum dipilih"}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="w-14 shrink-0 font-extrabold text-[#78716C]">Diet</dt>
            <dd className="font-bold">{diet.length ? diet.join(", ") : "Tidak ada"}</dd>
          </div>
          {budget && (
            <div className="flex gap-3">
              <dt className="w-14 shrink-0 font-extrabold text-[#78716C]">Budget</dt>
              <dd className="font-bold">
                {budget} {range && <span className="font-medium text-[#78716C]">· {range}</span>}
              </dd>
            </div>
          )}
        </dl>
        <p className="mt-4 border-t border-dashed border-[#CFC6B2] pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A8A29E]">
          Dibuat {dateText}
        </p>
      </div>
      <div className="h-2.5" style={PAPER_BOTTOM} />
    </div>
  );
}

// Versi ringkas untuk dashboard: klik untuk membuka Taste Card lengkap.
export function TasteMini({ archetype, levels, onOpen }) {
  const shown = DIMS.filter((d) => levels[d.key] != null)
    .sort((a, b) => levels[b.key] - levels[a.key])
    .slice(0, 3);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Buka Taste Card"
      className="group block w-full rounded-2xl border border-[#E4DBC8] bg-white p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#D9462F]/50 hover:shadow-[0_14px_28px_-18px_rgba(30,27,24,0.4)]"
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#78716C]">Taste Card</span>
        <span className="h-px flex-1 mx-3 border-t border-dashed border-[#CFC6B2]" />
        <img src="/images/bitebox-logo.png" alt="" className="h-5 w-5 object-contain" />
      </div>
      <p className="mt-3 text-[17px] font-extrabold leading-tight tracking-tight text-[#1E1B18]">{archetype}</p>
      <div className="mt-3 space-y-1">
        {shown.map((d) => (
          <div key={d.key} className="flex items-center gap-2.5">
            <span className="w-11 text-[11px] font-bold text-[#57534E]">{d.label}</span>
            <Meter value={levels[d.key]} color={d.color} h="h-1.5" />
            <span className="w-7 text-right text-[10px] font-extrabold tabular-nums text-[#1E1B18]">{levels[d.key]}/5</span>
          </div>
        ))}
      </div>
      <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-extrabold text-[#D9462F]">
        Lihat kartu
        <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
      </span>
    </button>
  );
}

function Group({ title, items, sel, onToggle }) {
  return (
    <>
      <Label className="mt-7">{title}</Label>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((it) => {
          const on = sel.includes(it);
          return (
            <button
              key={it}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(it)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors duration-200 ${
                on
                  ? "border-[#1E1B18] bg-[#1E1B18] text-white"
                  : "border-[#E4DBC8] bg-white text-[#57534E] hover:border-[#1E1B18]"
              }`}
            >
              {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              {it}
            </button>
          );
        })}
      </div>
    </>
  );
}
