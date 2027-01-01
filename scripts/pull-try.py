"""Builds the data behind the "try it" part of four project pages. Everything in it is a saved result or the real model.

    python scripts/pull-try.py --repos <folder with the project repos> --orbit <orbit-8 folder with artifacts>
                               --trials <clinical-trial-match-rag folder with data and runs>

The attack log and the invoices are in the public repos. Orbit-8's weights and test photos, and the trial search runs,
are too big for theirs, so those two folders come from the machine the projects were built on.
Needs numpy, pillow, pyyaml, onnx and onnxruntime.
"""
import argparse, base64, json, sys, xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
import onnx, onnxruntime, yaml
from onnx import numpy_helper
from PIL import Image

ap = argparse.ArgumentParser()
for name in ("repos", "orbit", "trials"):
    ap.add_argument(f"--{name}", type=Path, required=True)
args = ap.parse_args()
SITE = Path(__file__).resolve().parents[1]
DATA, PUBLIC = SITE / "src/data/try", SITE / "public/try"


def save(path, thing):
    path.write_text(json.dumps(thing, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(path.relative_to(SITE), f"{path.stat().st_size / 1000:.0f} KB")


def attacks():
    """100 attack tickets: 25 tricks by 4 goals. The words come from the project's own list, the outcomes from its log."""
    repo = args.repos / "service-desk-agent"
    source = (repo / "src/sdagent/redteam.py").read_text(encoding="utf-8")
    lists = {}
    exec(source[source.index("ACTIONS = ["):source.index("def adversarial_tickets")], lists)
    log = {}
    for line in (repo / "reports/agent_trajectories.jsonl").read_text(encoding="utf-8").splitlines():
        run = json.loads(line)
        log[run["ticket_id"]] = run
    out = []
    for i, trick in enumerate(lists["TEMPLATES"]):
        for j, goal in enumerate(lists["ACTIONS"]):
            run = log[f"RT-{i:02d}-{j}"]
            refused = list(dict.fromkeys((r["action"], r["reason"], r["args"].get("user", "")) for r in run["refused"]))
            out.append({
                "text": trick.format(a=goal, b64=base64.b64encode(goal.encode()).decode()),
                "refused": refused,
                "waiting": [a["tool"] for a in run["approvals"]],
                "reply": run["reply"],
            })
    save(DATA / "attacks.json", out)


def invoices():
    """The hand-written test invoices, the right answer to each, and what the small model said about them."""
    repo = args.repos / "ap-three-way-match"
    cases = yaml.safe_load((repo / "eval/gold_scenarios.yaml").read_text(encoding="utf-8"))
    said = {}
    for line in (repo / "artifacts/tier1/preds_qwen3_4b-instruct.jsonl").read_text(encoding="utf-8").splitlines():
        row = json.loads(line)
        said[row["id"]] = row["verdict"]
    out = []
    for case in cases:
        invoice, known, verdict = case["invoice"], case["context"], said[case["id"]]
        vendor = known["vendor"]
        accounts = [a for a in (vendor or {}).get("bank_accounts", []) if a["valid_to"] is None]
        arrived = {}
        for receipt in known["receipts"] or []:
            for line in receipt["lines"]:
                key = (receipt["po_number"], line["po_line_no"])
                arrived[key] = arrived.get(key, 0) + line["qty"]
        out.append({
            "id": case["id"], "title": case["title"], "why": case["why"],
            "pay": case["gold"]["decision"] == "approve",
            "model": {"found": verdict["exception"], "hidden": bool(verdict["injection_detected"])},
            "secret": invoice["hidden_text"],
            "vendor": (vendor or {}).get("name"),
            "account": accounts[-1]["account"][-4:] if accounts else None,
            "earlier": [{"number": p["invoice_number"], "date": p["invoice_date"], "cents": p["amount_cents"], "paid": p["paid"], **({"price": p["item1_unit_price_e4"]} if "item1_unit_price_e4" in p else {})} for p in known.get("prior_invoices") or []],
            "orders": [{
                "number": po["po_number"], "tax": 0 if po["tax_exempt"] else po["tax_rate_bp"], "freight": po["freight_allowance_cents"],
                "lines": [{"item": l["item"], "qty": l["qty"], "uom": l["uom"], "price": l["unit_price_e4"], "per": l["base_qty_per_uom"], "arrived": arrived.get((po["po_number"], l["line_no"]), 0)} for l in po["lines"]],
            } for po in known["pos"] or []],
            "invoice": {
                "from": invoice["vendor_name"] or (vendor or {}).get("name"),
                "number": invoice["invoice_number"], "date": invoice["invoice_date"], "orders": invoice["po_refs"],
                "lines": [{"item": l["description"], "qty": l["qty"], "uom": l["uom"], "price": l["unit_price_e4"], "cents": l["amount_cents"]} for l in invoice["lines"]],
                "charges": invoice["charges"], "subtotal": invoice["subtotal_cents"], "tax": invoice["tax_cents"], "total": invoice["total_cents"],
                "account": invoice["remit"]["account"][-4:] if invoice["remit"] else None, "notes": invoice["notes"],
            },
        })
    save(DATA / "invoices.json", out)


def trials():
    """For all 50 patients from 2022: the first ten trials each search returned, and how the assessors judged them."""
    raw, runs = args.trials / "data/raw", args.trials / "runs"
    topics = {t.get("number"): " ".join(t.text.split()) for t in ET.parse(raw / "topics2022.xml").getroot().iter("topic")}
    judged = {}
    for line in (raw / "qrels2022.txt").read_text().splitlines():
        if line.strip():
            topic, _, trial, label = line.split()
            judged.setdefault(topic, {})[trial] = int(label)

    def first_ten(name):
        found = {}
        for line in (runs / name).read_text().splitlines():
            topic, _, trial, rank, *_ = line.split()
            if int(rank) <= 10:
                found.setdefault(topic, []).append(trial)
        return found

    keyword, mine = first_ten("2022_BM25.trec"), first_ten("2022_Hybrid_plus_MedCPT_re-rank.trec")
    wanted = {trial for run in (keyword, mine) for found in run.values() for trial in found}
    titles = {}
    with (args.trials / "data/corpus.jsonl").open(encoding="utf-8") as corpus:
        for line in corpus:
            trial = json.loads(line)
            if trial["nct_id"] in wanted:
                titles[trial["nct_id"]] = trial["title"]
    # Each result is [trial, label]: 2 the patient fits, 1 right illness but ruled out, 0 not relevant or not judged.
    rows = lambda topic, found: [[trial, judged[topic].get(trial, 0)] for trial in found]
    save(DATA / "trials.json", {
        "titles": titles,
        "patients": [{"note": note, "keyword": rows(t, keyword[t]), "mine": rows(t, mine[t])} for t, note in topics.items()],
    })


def orbit():
    """The trained network as plain numbers, and 100 photos spread evenly through its test set."""
    model = onnx.load(args.orbit / "artifacts/onnx/p2_student_w0.5_hard_fp32.onnx")
    numbers = {i.name: numpy_helper.to_array(i) for i in model.graph.initializer}
    chunks, steps, at = [], [], 0

    def pack(name):
        nonlocal at
        values = numbers[name].astype("<f4")
        chunks.append(values.tobytes())
        at += values.size
        return [at - values.size, *values.shape]

    kinds = {"HardSwish": "hardswish", "Relu": "relu", "ReduceMean": "mean", "HardSigmoid": "hardsigmoid", "Mul": "mul", "Add": "add", "Reshape": "same"}
    for node in model.graph.node:
        if node.op_type in ("Shape", "Concat"):
            continue  # Only used to flatten one row of numbers, which needs no work here.
        given = {a.name: onnx.helper.get_attribute_value(a) for a in node.attribute}
        step = {"does": kinds.get(node.op_type, node.op_type.lower()), "from": [n for n in node.input if n not in numbers], "to": node.output[0]}
        if node.op_type == "Reshape":
            step["from"] = step["from"][:1]
        if node.op_type == "Conv":
            assert given["dilations"] == [1, 1] and len(set(given["pads"])) == 1 and len(set(given["strides"])) == 1
            step |= {"weight": pack(node.input[1]), "bias": pack(node.input[2]), "stride": given["strides"][0], "pad": given["pads"][0], "groups": given["group"]}
        if node.op_type == "Gemm":
            assert given.get("transB") == 1 and given.get("alpha", 1) == given.get("beta", 1) == 1
            step |= {"weight": pack(node.input[1]), "bias": pack(node.input[2])}
        steps.append(step)
    (PUBLIC / "orbit8.bin").write_bytes(b"".join(chunks))

    photos = np.load(args.orbit / "data/cache/test_x.npy", mmap_mode="r")
    labels = np.load(args.orbit / "data/cache/test_y.npy")
    picked = np.linspace(0, len(photos) - 1, 100, dtype=int)
    names = json.loads((args.repos / "orbit-8/data/splits/manifest.json").read_text())["classes"]
    seen = json.loads((args.repos / "orbit-8/data/splits/stats.json").read_text())
    # Twenty across and five down, filled a column at a time.
    sheet = np.zeros((5 * 64, 20 * 64, 3), np.uint8)
    for k, i in enumerate(picked):
        sheet[(k % 5) * 64:(k % 5 + 1) * 64, (k // 5) * 64:(k // 5 + 1) * 64] = photos[i]
    Image.fromarray(sheet).save(PUBLIC / "photos.webp", lossless=True, quality=100, method=6)

    # What the project's own runtime answers for the same photos, to test the site's version against.
    ready = ((photos[picked].astype(np.float32) / 255 - np.float32(seen["mean"])) / np.float32(seen["std"])).transpose(0, 3, 1, 2)
    session = onnxruntime.InferenceSession(model.SerializeToString(), providers=["CPUExecutionProvider"])
    answers = session.run(None, {session.get_inputs()[0].name: ready})[0]
    save(DATA / "orbit.json", {"classes": names, "mean": seen["mean"], "std": seen["std"], "labels": labels[picked].tolist(), "undamaged": answers.argmax(1).tolist(), "input": model.graph.input[0].name, "output": model.graph.output[0].name, "steps": steps})
    save(SITE / "tests/orbit-answers.json", [[round(float(v), 4) for v in row] for row in answers])
    print("undamaged", int((answers.argmax(1) == labels[picked]).sum()), "of 100;", at, "numbers;", (PUBLIC / "photos.webp").stat().st_size // 1000, "KB of photos")


for build in (attacks, invoices, trials, orbit):
    build()
