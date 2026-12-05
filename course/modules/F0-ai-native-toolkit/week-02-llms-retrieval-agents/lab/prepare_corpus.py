"""Turn downloaded regulation PDFs into a chunk file (JSON lines) for regassist.

Usage:
  python prepare_corpus.py --cfr  data/raw/CFR-2025-title14-vol2-part107.pdf \
                           --sora data/raw/SORA-v2.5-Main-Body.pdf \
                           --out  data/corpus.jsonl
Each PDF is optional; pass the ones you have. Re-run after you download a new version.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from regassist import Chunk, chunk_by_heading, chunk_by_window


def pdf_pages(path: Path) -> list[str]:
    from pypdf import PdfReader

    return [p.extract_text() or "" for p in PdfReader(str(path)).pages]


def build(cfr: Path | None, sora: Path | None, extra: list[tuple[str, Path]]) -> list[Chunk]:
    chunks: list[Chunk] = []
    if cfr:
        chunks += chunk_by_heading("14CFR107", "\n".join(pdf_pages(cfr)))
    if sora:
        chunks += chunk_by_window("SORA2.5", pdf_pages(sora))
    for doc, p in extra:
        chunks += chunk_by_window(doc, pdf_pages(p))
    return chunks


def save(chunks: list[Chunk], out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        for c in chunks:
            f.write(json.dumps({"doc": c.doc, "ref": c.ref, "text": c.text}) + "\n")


def load(path: Path) -> list[Chunk]:
    from regassist import tokenize

    out = []
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        d = json.loads(line)
        out.append(Chunk(d["doc"], d["ref"], d["text"], tokenize(d["text"])))
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--cfr", type=Path)
    ap.add_argument("--sora", type=Path)
    ap.add_argument("--extra", nargs=2, action="append", default=[], metavar=("DOC_ID", "PDF"),
                    help="any other PDF, e.g. --extra P108NPRM data/raw/2025-14992.pdf")
    ap.add_argument("--out", type=Path, default=Path("data/corpus.jsonl"))
    a = ap.parse_args()
    ch = build(a.cfr, a.sora, [(d, Path(p)) for d, p in a.extra])
    save(ch, a.out)
    by_doc = {}
    for c in ch:
        by_doc[c.doc] = by_doc.get(c.doc, 0) + 1
    print(f"{len(ch)} chunks -> {a.out}  {by_doc}")
