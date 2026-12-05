"""A small retrieval assistant over drone regulation text (F0 week 2).

Pipeline:  documents -> chunks -> BM25 retrieval -> prompt with numbered sources
           -> Claude answers with citations or says "not in the sources"
           -> evaluation against a gold question set -> error log.

BM25 is written out in full on purpose: you should be able to explain every
number that decides what the model gets to read.
Only `ask_claude` needs network and an API key; everything else is offline.
"""
from __future__ import annotations

import csv
import math
import re
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

MODEL = "claude-opus-5-5"  # current default; change in one place

# ---------------------------------------------------------------- chunking


@dataclass
class Chunk:
    doc: str          # short document id, e.g. "14CFR107" or "SORA2.5"
    ref: str          # citable location: "§ 107.31" or "p. 23"
    text: str
    tokens: list[str] = field(default_factory=list, repr=False)


_TOKEN = re.compile(r"[a-z0-9]+(?:\.[0-9]+)*")
STOPWORDS = frozenset(
    "a an and are as at be by for from has have in is it its may must no not of on or "
    "that the this to under was were which will with shall any".split()
)


def tokenize(text: str) -> list[str]:
    """Lowercase word tokens; keeps section numbers like 107.31 as one token."""
    return [t for t in _TOKEN.findall(text.lower()) if t not in STOPWORDS]


def chunk_by_heading(doc: str, text: str, pattern: str = r"^\s*§\s*\d+\.\d+") -> list[Chunk]:
    """Split where a heading starts a line (default: CFR section marks like '§ 107.31').
    Anchoring at line start matters: CFR text cross-references other sections
    ('see § 107.205') and those must not start new chunks.
    Text before the first heading is dropped (tables of contents etc.)."""
    starts = [m.start() for m in re.finditer(pattern, text, flags=re.M)]
    chunks = []
    for i, s in enumerate(starts):
        body = text[s : starts[i + 1] if i + 1 < len(starts) else len(text)].strip()
        ref = re.sub(r"\s+", " ", re.match(pattern.lstrip("^"), body).group(0).strip())
        chunks.append(Chunk(doc, ref, body, tokenize(body)))
    return chunks


def chunk_by_window(doc: str, pages: list[str], words: int = 220, overlap: int = 60) -> list[Chunk]:
    """Sliding word windows inside each page, cited as 'p. N'. For PDFs whose
    headings don't survive text extraction (most of them)."""
    if overlap >= words:
        raise ValueError("overlap must be smaller than window")
    chunks = []
    for pno, page in enumerate(pages, start=1):
        w = page.split()
        step = words - overlap
        for start in range(0, max(len(w) - overlap, 1), step):
            body = " ".join(w[start : start + words])
            if body:
                chunks.append(Chunk(doc, f"p. {pno}", body, tokenize(body)))
    return chunks


# ---------------------------------------------------------------- BM25


class BM25:
    """Okapi BM25. score(q, d) = sum over query terms t of
    idf(t) * f(t,d) * (k1 + 1) / (f(t,d) + k1 * (1 - b + b * |d| / avgdl))."""

    def __init__(self, chunks: list[Chunk], k1: float = 1.5, b: float = 0.75):
        if not chunks:
            raise ValueError("no chunks to index")
        self.chunks, self.k1, self.b = chunks, k1, b
        self.tf = [Counter(c.tokens) for c in chunks]
        self.len = [len(c.tokens) for c in chunks]
        self.avgdl = sum(self.len) / len(self.len) or 1.0
        df = Counter(t for c in chunks for t in set(c.tokens))
        n = len(chunks)
        # "+1" inside the log keeps idf positive for very common terms
        self.idf = {t: math.log(1 + (n - d + 0.5) / (d + 0.5)) for t, d in df.items()}

    def score(self, query: str, i: int) -> float:
        s, tf, dl = 0.0, self.tf[i], self.len[i]
        for t in tokenize(query):
            f = tf.get(t, 0)
            if f:
                s += self.idf[t] * f * (self.k1 + 1) / (f + self.k1 * (1 - self.b + self.b * dl / self.avgdl))
        return s

    def search(self, query: str, k: int = 5) -> list[tuple[Chunk, float]]:
        scored = [(self.chunks[i], self.score(query, i)) for i in range(len(self.chunks))]
        scored = [x for x in scored if x[1] > 0]
        scored.sort(key=lambda x: (-x[1], x[0].doc, x[0].ref))
        return scored[:k]


# ---------------------------------------------------------------- prompting

SYSTEM = """You answer questions about drone regulations using ONLY the numbered sources provided.
Rules:
- Cite every claim with the source number in square brackets, e.g. [2].
- If the sources do not contain the answer, reply exactly: NOT IN SOURCES - and say what is missing.
- Do not use outside knowledge, even if you are confident. Regulations change; the sources are the ground truth for this tool.
- Quote numbers (altitudes, distances, weights) exactly as written in the source, with units.
- Keep the answer under 120 words."""


def build_prompt(question: str, hits: list[tuple[Chunk, float]]) -> str:
    blocks = [f"[{n}] ({c.doc} {c.ref})\n{c.text}" for n, (c, _) in enumerate(hits, start=1)]
    return "<sources>\n" + "\n\n".join(blocks) + "\n</sources>\n\nQuestion: " + question


def ask_claude(question: str, hits: list[tuple[Chunk, float]], client=None, effort: str = "low") -> str:
    """Send the question plus retrieved sources to Claude and return the text answer.

    `client` is injectable so tests can pass a fake. Credentials come from the
    environment (`ant auth login`, or ANTHROPIC_API_KEY) - never from code.
    """
    if client is None:
        import anthropic

        client = anthropic.Anthropic()
    resp = client.beta.messages.create(
        model=MODEL,
        max_tokens=2000,
        system=SYSTEM,
        output_config={"effort": effort},
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",  # if the model declines, the API retries on a fallback model
        messages=[{"role": "user", "content": build_prompt(question, hits)}],
    )
    if resp.stop_reason == "refusal":
        return "REFUSED"
    return "".join(b.text for b in resp.content if b.type == "text").strip()


# ---------------------------------------------------------------- evaluation

ABSTAIN = "NOT IN SOURCES"


@dataclass
class GoldItem:
    qid: str
    question: str
    kind: str              # answerable | unanswerable | trap
    must_contain: list[str]  # all of these (case-insensitive) must appear in a correct answer
    expected_ref: str      # e.g. "§ 107.31"; empty for unanswerable
    note: str = ""


def load_gold(path: Path) -> list[GoldItem]:
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    return [
        GoldItem(
            r["id"], r["question"], r["kind"],
            [s.strip() for s in r["must_contain"].split("|") if s.strip()],
            r["expected_ref"].strip(), r.get("note", ""),
        )
        for r in rows
    ]


def retrieval_hit(item: GoldItem, hits: list[tuple[Chunk, float]]) -> bool | None:
    """Did the expected section appear in the retrieved set? None if not applicable."""
    if not item.expected_ref:
        return None
    norm = lambda s: re.sub(r"\s+", "", s.lower())
    return any(norm(item.expected_ref) in norm(c.ref) for c, _ in hits)


def grade(item: GoldItem, answer: str) -> tuple[bool, str]:
    """Automatic first-pass grade. YOU review every row by hand afterwards:
    keyword checks miss wrong reasoning that happens to contain the right words."""
    a = answer.lower()
    abstained = ABSTAIN.lower() in a
    if item.kind == "unanswerable":
        return (abstained, "ok" if abstained else "answered-unanswerable")
    if abstained:
        return (False, "false-abstention")
    missing = [m for m in item.must_contain if m.lower() not in a]
    if missing:
        return (False, "missing:" + ";".join(missing))
    if not re.search(r"\[\d+\]", answer):
        return (False, "no-citation")
    return (True, "ok")


FAILURE_CODES = {
    "R": "retrieval miss - the right passage was not in the top-k",
    "H": "hallucination - claim not supported by any cited source",
    "C": "wrong or missing citation",
    "M": "misread - right passage, wrong conclusion (e.g. ignored an exception or waiver)",
    "O": "outdated - correct for an older or newer version of the rule",
    "A": "abstention error - answered when it should abstain, or abstained when the answer was there",
}


def evaluate(items, index: BM25, answer_fn, k: int = 5, log_path: Path | None = None) -> dict:
    """Run every gold item, grade it, and (optionally) append wrong ones to a CSV log
    with an empty `failure_code` column for you to fill in by hand."""
    rows, correct, hit_n, hit_d = [], 0, 0, 0
    for it in items:
        hits = index.search(it.question, k=k)
        ans = answer_fn(it.question, hits)
        ok, why = grade(it, ans)
        h = retrieval_hit(it, hits)
        if h is not None:
            hit_d += 1
            hit_n += h
        correct += ok
        rows.append({"id": it.qid, "kind": it.kind, "ok": ok, "auto_reason": why,
                     "retrieval_hit": h, "retrieved": " | ".join(f"{c.doc} {c.ref}" for c, _ in hits),
                     "question": it.question, "answer": ans, "failure_code": ""})
    if log_path:
        wrong = [r for r in rows if not r["ok"]]
        new = not Path(log_path).exists()
        with open(log_path, "a", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            if new:
                w.writeheader()
            w.writerows(wrong)
    return {
        "n": len(items),
        "accuracy": correct / len(items) if items else 0.0,
        "retrieval_recall_at_k": hit_n / hit_d if hit_d else None,
        "rows": rows,
    }
