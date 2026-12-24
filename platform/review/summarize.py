"""Rebuild the measurement tables from the aggregate, non-textual traces."""

import json
import math
from pathlib import Path
from statistics import median

ROOT = Path(__file__).parent
records = {}
for device in ("gpu", "cpu6", "cpu4"):
    for size in ("rules", "small", "medium", "large"):
        path = ROOT / "results" / f"{device}-{size}.json"
        if path.exists():
            records[path.stem] = json.loads(path.read_text())


def select(data, key="chat", prefix="reserved"):
    return {k: v for k, v in data[key].items() if k.startswith(prefix)}


def total(rows, key):
    return [sum(col) for col in zip(*(v[key] for v in rows))]


def pair(n, d):
    return f"{n}/{d}" if d else "—"


def quant(values):
    if not values:
        return "—"
    return f"{median(values):.0f} / {sorted(values)[math.ceil(0.95 * len(values)) - 1]}"


def med(values):
    return round(median(values), 1) if values else "—"


def row(*values):
    print("| " + " | ".join(map(str, values)) + " |")


def header(name, labels):
    print("\n## " + name + "\n")
    row(*labels.split("|"))
    row(*["---"] * (labels.count("|") + 1))


def exact(v):
    return v[1:] == [0, 0]


def pct(n, d):
    return f"{100 * n / d:.1f}" if d else "—"


print("# Mesures P4.4.2\n")
print(
    "Chaque ligne représente une configuration et un passage du lot. Les temps sont en millisecondes, la mémoire en Mio. Deux valeurs de latence indiquent la médiane puis le p95 au rang supérieur. Le symbole — indique une mesure sans objet. Voir [le protocole et les limites](README.md)."
)
header(
    "Réponses finales sur le lot réservé",
    "Configuration|Tours|Concepts trouvés / attendus|Tours exacts|Faits couverts|Citations valides|Passages fidèles|Refus justifiés|Refus injustifiés|Suivis exacts|Mots médians",
)
for name, d in records.items():
    chat = select(d)
    vals = list(chat.values())
    tp, fp, fn = total(vals, "retrieval")
    covered, expected = total(vals, "facts")
    citations = sum(len(v["ids"]) for v in vals)
    follows = [v for k, v in chat.items() if k.split("-")[1] in ("follow", "dimension")]
    row(
        name,
        len(vals),
        pair(tp, tp + fn),
        sum(exact(v["final"]) for v in vals),
        pair(covered, expected),
        pair(sum(v["valid"] for v in vals), citations),
        pair(sum(v["faithful"] for v in vals), citations),
        sum(not v["ids"] and not v["expected"] for v in vals),
        sum(not v["ids"] and bool(v["expected"]) for v in vals),
        pair(sum(exact(v["final"]) for v in follows), len(follows)),
        med([v["words"] for v in vals if v["ids"]]),
    )
header(
    "Sorties brutes et validation du chat réservé",
    "Configuration|Appels|Références attendues|Copies exactes|Échos bruts|Mots bruts médians|Générations admises|Replis|Alertes de forme finales|Divulgations hors cible",
)
for name, d in records.items():
    vals = list(select(d).values())
    raw = [v["raw"] for v in vals if v["raw"]]
    row(
        name,
        len(raw),
        sum(bool(m.get("relevant")) for m in raw),
        sum(m.get("exact", False) for m in raw),
        sum(m.get("echo", False) for m in raw),
        med([m["words"] for m in raw if "words" in m]),
        sum(v["mode"] == "generated" for v in vals),
        sum(v["mode"] == "fallback" for v in vals),
        sum(v["awkward"] for v in vals),
        sum(v["restricted"] for v in vals),
    )
for prefix in ("reserved", "old"):
    header(
        "Matching réservé avec toutes les suggestions"
        if prefix == "reserved"
        else "Régression historique, chat et matching",
        "Configuration|Tours exacts|Offres exactes|VP|FP|FN|Précision %|Rappel %|F1 %|Erreurs de proposition",
    )
    for name, d in records.items():
        offers = select(d, "offers", prefix)
        if not offers:
            continue
        chat = list(select(d, "chat", prefix).values())
        a, b, c = total(offers.values(), "proposed")
        errors = ", ".join(
            k.removeprefix(prefix + "-") for k, v in offers.items() if not exact(v["proposed"])
        )
        row(
            name,
            pair(sum(exact(v["final"]) for v in chat), len(chat)),
            pair(sum(exact(v["proposed"]) for v in offers.values()), len(offers)),
            a,
            b,
            c,
            pct(a, a + b),
            pct(a, a + c),
            pct(2 * a, 2 * a + b + c),
            errors or "—",
        )
header(
    "Exigences et preuves sur le lot réservé",
    "Configuration|Transversales|Niveaux|Durées|Transferts|Transferts expliqués|Offres sans changement de note|Explications IA admises",
)
for name, d in records.items():
    vals = list(select(d, "offers").values())
    row(
        name,
        *[" / ".join(map(str, total(vals, k))) for k in ("soft", "level", "months", "transfer")],
        sum(v["explained"] for v in vals),
        pair(sum(v["ratings_unchanged"] for v in vals), len(vals)),
        pair(sum(v["mode"] == "generated" for v in d["explanations"].values()), 2)
        if "rules" not in name
        else "—",
    )
print(
    "\nLes quatre triplets indiquent VP / FP / FN. Les explications IA sont deux essais isolés FR et EN. Les preuves et le calcul affichés restent déterministes."
)
header(
    "Chat réservé, tours avec documents",
    "Configuration|Chargement|Prêt avec vérification|Premier appel|N|API|Moteur|Premier token médian|Tokens/s médians|Deux appels simultanés|Deux répétitions",
)
for name, d in records.items():
    vals = [v for v in select(d).values() if v["ids"]]
    raw = [v["raw"] for v in vals if v["raw"]]
    row(
        name,
        d["boot"].get("load_ms", "—"),
        d["boot"].get("ready_ms", "—"),
        d["first_ms"],
        len(vals),
        quant([v["api_ms"] for v in vals]),
        quant([v["engine_ms"] for v in raw]),
        med([m["ttft_ms"] for m in raw if m["ttft_ms"]]),
        med([m["tps"] for m in raw if m["tps"]]),
        d["pair_ms"],
        ", ".join(map(str, d["repeats_ms"])),
    )
header(
    "Analyse des offres et interface",
    "Configuration|N offres|API offre|N inférences|Moteur offre|Interface chat n=1|Interface offre n=1",
)
for name, d in records.items():
    vals = list(select(d, "offers").values())
    calls = [v["raw"]["engine_ms"] for v in vals if v["raw"]]
    ui = d["ui"] or {}
    row(
        name,
        len(vals),
        quant([v["api_ms"] for v in vals]),
        len(calls),
        quant(calls),
        ui.get("chat_ms", "échec"),
        ui.get("offer_ms", "échec"),
    )
header(
    "Pics mémoire",
    "Configuration|PSS API|PSS avec interface|Groupe complet|VRAM carte|Delta VRAM|Swap octets",
)
for name, d in records.items():
    row(
        name,
        d["api_pss_peak_mib"],
        d["with_ui_pss_mib"],
        d["cgroup_peak_mib"],
        d["gpu_total_peak_mib"],
        d["gpu_delta_mib"],
        d["swap_peak_bytes"],
    )
header(
    "S1 et bascule S2, un cycle par machine",
    "Configuration|S1 offre + explication|Arrêt C|Prêt D|D offre + explication|Arrêt D|Prêt C|Premier chat C|Cycle S2|PSS bascule",
)
for name, d in records.items():
    if "switch" not in d:
        continue
    large, medium = d["switch"]
    s1 = d["offers"]["reserved-transfer-fr"]["api_ms"] + d["explanations"]["fr"]["ms"]
    row(
        name,
        s1,
        d["stop_ms"],
        large["ready_ms"],
        large["offer_ms"] + large["explain"]["ms"],
        large["stop_ms"],
        medium["ready_ms"],
        medium["first_ms"],
        d["stop_ms"] + large["total_ms"] + large["stop_ms"] + medium["total_ms"],
        d["switch_pss_mib"],
    )
