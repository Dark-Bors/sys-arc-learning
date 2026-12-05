from pathlib import Path
from types import SimpleNamespace

import pytest

import regassist as ra

FIX = Path(__file__).parent / "fixtures"


@pytest.fixture
def chunks():
    return ra.chunk_by_heading("CFR", (FIX / "mini_corpus.txt").read_text())


@pytest.fixture
def index(chunks):
    return ra.BM25(chunks)


def test_tokenize_keeps_section_numbers_and_drops_stopwords():
    assert ra.tokenize("Under § 107.31 the pilot") == ["107.31", "pilot"]


def test_heading_chunker_skips_preamble_and_finds_all_sections(chunks):
    assert [c.ref for c in chunks] == ["§ 107.29", "§ 107.31", "§ 107.35", "§ 107.36", "§ 107.51", "§ 107.205"]
    assert "SYNTHETIC" not in chunks[0].text


def test_window_chunker_cites_pages_and_overlaps():
    pages = [" ".join(f"w{i}" for i in range(500)), "short page"]
    ch = ra.chunk_by_window("D", pages, words=200, overlap=50)
    assert ch[0].ref == "p. 1" and ch[-1].ref == "p. 2"
    assert ch[0].text.split()[-50:] == ch[1].text.split()[:50]


def test_window_chunker_rejects_bad_overlap():
    with pytest.raises(ValueError):
        ra.chunk_by_window("D", ["x"], words=10, overlap=10)


def test_bm25_ranks_the_obvious_section_first(index):
    top, score = index.search("maximum altitude above ground level", k=1)[0]
    assert top.ref == "§ 107.51" and score > 0


def test_bm25_rare_term_beats_common_term(index):
    # 'hazardous' appears in one section, 'aircraft' in nearly all: idf must reflect that
    assert index.idf["hazardous"] > index.idf["aircraft"]


def test_bm25_returns_nothing_for_unrelated_query(index):
    assert index.search("battery energy density lithium", k=3) == []


def test_prompt_numbers_sources_with_refs(index):
    p = ra.build_prompt("q?", index.search("night lighting", k=2))
    assert p.startswith("<sources>") and "[1] (CFR § 107.29)" in p and p.endswith("Question: q?")


def test_grade_rules():
    ans = ra.GoldItem("x", "q", "answerable", ["400 feet"], "§ 107.51")
    una = ra.GoldItem("y", "q", "unanswerable", [], "")
    assert ra.grade(ans, "Max is 400 feet AGL [1].") == (True, "ok")
    assert ra.grade(ans, "Max is 400 feet AGL.") == (False, "no-citation")
    assert ra.grade(ans, "NOT IN SOURCES - no altitude") == (False, "false-abstention")
    assert ra.grade(una, "Yes, it became final in 2025 [1].") == (False, "answered-unanswerable")
    assert ra.grade(una, "NOT IN SOURCES - the corpus has no Part 108 text") == (True, "ok")


def test_evaluate_with_fake_model_logs_only_wrong_answers(index, tmp_path):
    canned = {
        "What is the maximum altitude for a small unmanned aircraft?": "400 feet above ground level [1].",
        "Can one remote pilot fly several drones at the same time?": "Yes, up to five [1].",  # wrong on purpose
        "Is the FAA Part 108 BVLOS rule final?": "NOT IN SOURCES - no Part 108 text provided.",
    }
    items = ra.load_gold(FIX / "gold_mini.csv")
    log = tmp_path / "errors.csv"
    res = ra.evaluate(items, index, lambda q, hits: canned[q], k=3, log_path=log)
    assert res["n"] == 3 and res["accuracy"] == pytest.approx(2 / 3)
    # T1 asks for the "maximum altitude for a small unmanned aircraft". The answer chunk
    # (107.51) is long and says "may not be higher than"; short chunks full of
    # "small unmanned aircraft" outrank it. Real failure mode, discussed in the lesson.
    assert res["retrieval_recall_at_k"] == 0.5
    lines = log.read_text().strip().splitlines()
    assert len(lines) == 2 and lines[1].startswith("T2,")


def test_ask_claude_request_shape_with_fake_client(index):
    sent = {}

    class FakeMessages:
        def create(self, **kw):
            sent.update(kw)
            return SimpleNamespace(stop_reason="end_turn",
                                   content=[SimpleNamespace(type="text", text=" 400 feet [1]. ")])

    fake = SimpleNamespace(beta=SimpleNamespace(messages=FakeMessages()))
    out = ra.ask_claude("altitude?", index.search("altitude", k=2), client=fake)
    assert out == "400 feet [1]."
    assert sent["model"] == ra.MODEL and "ONLY the numbered sources" in sent["system"]
    assert sent["messages"][0]["content"].startswith("<sources>")


def test_ask_claude_reports_refusal(index):
    class FakeMessages:
        def create(self, **kw):
            return SimpleNamespace(stop_reason="refusal", content=[])

    fake = SimpleNamespace(beta=SimpleNamespace(messages=FakeMessages()))
    assert ra.ask_claude("q", [], client=fake) == "REFUSED"


def test_vocabulary_gap_is_real(index):
    """Same need, two phrasings. Only one finds the rule in the top 3."""
    q_user = "What is the maximum altitude for a small unmanned aircraft?"
    q_rule = "altitude higher than 400 feet above ground level"
    assert "§ 107.51" not in [c.ref for c, _ in index.search(q_user, k=3)]
    assert "§ 107.51" == index.search(q_rule, k=1)[0][0].ref


def test_heading_chunker_ignores_inline_cross_references():
    text = "§ 107.31 VLOS. Waivable, see § 107.205.\n§ 107.205 Waivers. Lists § 107.31.\n"
    assert [c.ref for c in ra.chunk_by_heading("CFR", text)] == ["§ 107.31", "§ 107.205"]
