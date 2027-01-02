"""The beginner Thai dashboard shell stays readable and does not invent new math."""

import json
import re
import shutil
import subprocess
from pathlib import Path

import pandas as pd

from crypto_lab.assumptions import INITIAL_CASH
from crypto_lab.dashboard import write_dashboard
from crypto_lab.db import connect, set_meta
from crypto_lab.paper import sync_paper

ROOT = Path(__file__).resolve().parents[1]


def _market(n=40, start="2025-01-01"):
    index = pd.date_range(start, periods=n, freq="D")
    close = pd.Series(range(100, 100 + n), index=index, dtype="float64")
    open_ = close.shift(1).fillna(close.iloc[0])
    return pd.DataFrame(
        {
            "open": open_,
            "high": pd.concat([open_, close], axis=1).max(axis=1),
            "low": pd.concat([open_, close], axis=1).min(axis=1),
            "close": close,
            "volume": 1.0,
        }
    )


def test_beginner_page_is_plain_thai_and_uses_the_json():
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    js = (ROOT / "docs" / "dashboard.js").read_text(encoding="utf-8")
    css = (ROOT / "docs" / "dashboard.css").read_text(encoding="utf-8")
    for phrase in (
        "เงินสมมติเท่านั้น ไม่รับประกันกำไร",
        "ข้อมูลอัปเดตล่าสุด",
        "SMA 200",
        "MACD",
        "Donchian",
        "ซื้อแล้วถือเฉยๆ",
        "drawdown",
        "out-of-sample",
        "paper trading",
        "ถือเหรียญ",
        "ถือเงินสด",
        "สมุดวิจัย",
        "Asia/Bangkok",
        "ไม่ใช้ API key",
        "lightweight-charts@4.2.1",
    ):
        assert phrase in html, phrase
    assert "Noto+Sans+Thai" in html
    assert "IBM+Plex+Sans+Thai" in html
    assert "Noto Sans Thai" in css
    assert "IBM Plex Sans Thai" in css
    assert 'fetch("data/dashboard.json")' in js
    assert "const STALE_HOURS = 8" in js
    match = re.search(r"const START_DOLLARS = (\d+);", js)
    assert match and int(match.group(1)) == int(INITIAL_CASH)
    # Text sizes are rem on a 112.5% root (18px), so nothing may drop below 16px.
    root = re.search(r"html\s*\{\s*font-size:\s*([\d.]+)%", css)
    assert root and float(root.group(1)) >= 100
    root_px = 16 * float(root.group(1)) / 100
    rem_sizes = [float(size) for size in re.findall(r"--text-[a-z0-9]+:\s*([\d.]+)rem", css)]
    px_sizes = [int(size) for size in re.findall(r"font-size:\s*(\d+)px", css)]
    assert rem_sizes
    assert min(rem_sizes) * root_px >= 15.99
    assert not px_sizes or min(px_sizes) >= 16
    payload = json.loads((ROOT / "docs" / "data" / "dashboard.json").read_text(encoding="utf-8"))
    assert set(payload["candles"]) >= {"BTC", "ETH"}
    assert payload["positions"]
    assert payload["equity"]["BTC"] and payload["equity"]["ETH"]
    trend = [row for row in payload["positions"] if row["strategy"] == "trend_vol"]
    assert trend
    assert all(row["timeframe"] == "1d" for row in trend)
    assert all("เงินสมมติ" in row["name_th"] for row in trend)
    assert "trend_vol|1d" in payload["equity"]["BTC"]


def test_trend_vol_page_is_plain_thai_and_says_paper_money():
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    js = (ROOT / "docs" / "dashboard.js").read_text(encoding="utf-8")
    assert "คะแนนเทรนด์ + เป้าความแกว่ง 40%" in html
    assert "เงินสมมติเท่านั้น" in html
    assert 'id="term-trend"' in html
    assert "trend_vol" in js
    assert "ถือบางส่วน" in js
    node = shutil.which("node")
    assert node
    script = r"""
const path = require("path");
const dash = require(path.resolve("docs/dashboard.js"));
const partial = dash.holdingOf({side: "partial", weight: 0.37});
if (partial.klass !== "partial" || partial.title.indexOf("ถือบางส่วน") === -1) process.exit(2);
if (partial.title.indexOf("37%") === -1) process.exit(3);
if (partial.caption.indexOf("เงินสมมติ") === -1) process.exit(4);
const full = dash.holdingOf({side: "long", weight: 1});
if (full.title !== "ถือเหรียญ" || full.klass !== "coin") process.exit(5);
const cash = dash.holdingOf({side: "cash", weight: 0});
if (cash.title !== "ถือเงินสด") process.exit(6);
const info = dash.strategyInfo("trend_vol", "1d");
if (info.title.indexOf("40%") === -1 || info.caption.indexOf("เงินสมมติ") === -1) process.exit(7);
"""
    completed = subprocess.run([node, "-e", script], cwd=ROOT, check=False, capture_output=True, text=True)
    assert completed.returncode == 0, completed.stderr or completed.stdout


def test_dashboard_payload_includes_the_paper_trend_strategy(tmp_path):
    conn = connect(tmp_path / "lab.sqlite")
    bars = _market(260, start="2024-01-01")
    sync_paper(conn, {"BTC": bars, "ETH": bars.copy()}, start="2024-06-01")
    set_meta(conn, "price_as_of", "2024-09-16")
    write_dashboard(conn, {"BTC": bars, "ETH": bars.copy()}, folder=tmp_path / "docs")
    data = json.loads((tmp_path / "docs" / "data" / "dashboard.json").read_text(encoding="utf-8"))
    trend = [row for row in data["positions"] if row["strategy"] == "trend_vol"]
    assert len(trend) == 2
    assert {row["timeframe"] for row in trend} == {"1d"}
    assert all("เงินสมมติ" in row["name_th"] for row in trend)
    reason = next(row for row in data["reasons"] if row["strategy"] == "trend_vol")
    assert "เงินสมมติ" in reason["why_th"]
    assert "trend_vol|1d" in data["equity"]["BTC"]
    assert "trend_vol|4h" not in data["equity"]["BTC"]


def test_weekly_sma_filter_is_not_on_the_paper_dashboard(tmp_path):
    conn = connect(tmp_path / "lab.sqlite")
    bars = _market()
    sync_paper(conn, {"BTC": bars, "ETH": bars.copy()}, start="2025-01-10")
    conn.execute(
        """
        INSERT INTO backtest_results (
            asset, timeframe, strategy, experiment, params, total_return, cagr,
            max_drawdown, sharpe, win_rate, n_trades, exposure, bh_total_return,
            bh_sharpe, bh_max_drawdown, beat_bh_return, beat_bh_sharpe
        ) VALUES
            ('BTC', '1d', 'sma_filter_weekly', 'oos_default', '{"window": 200}',
             1.0, 0.2, -0.3, 0.5, 0.3, 4, 0.5, 0.4, 0.4, -0.5, 1, 1),
            ('BTC', '1d', 'sma_filter', 'oos_default', '{"window": 200}',
             2.0, 0.3, -0.2, 0.8, 0.3, 9, 0.6, 0.4, 0.4, -0.5, 1, 1)
        """
    )
    set_meta(conn, "price_as_of", "2025-02-09")
    write_dashboard(conn, {"BTC": bars, "ETH": bars.copy()}, folder=tmp_path / "docs")
    data = json.loads((tmp_path / "docs" / "data" / "dashboard.json").read_text(encoding="utf-8"))
    shown = {row["strategy"] for row in data["leaderboard"]}
    assert "sma_filter" in shown
    assert "sma_filter_weekly" not in shown
    assert "sma_filter_weekly" not in json.dumps(data)


def test_write_dashboard_keeps_the_beginner_shell(tmp_path):
    conn = connect(tmp_path / "lab.sqlite")
    bars = _market()
    sync_paper(conn, {"BTC": bars, "ETH": bars.copy()}, start="2025-01-10")
    set_meta(conn, "price_as_of", "2025-02-09")
    page = write_dashboard(conn, {"BTC": bars, "ETH": bars.copy()}, folder=tmp_path / "docs")
    text = page.read_text(encoding="utf-8")
    assert "เงินสมมติเท่านั้น ไม่รับประกันกำไร" in text
    assert "สมุดวิจัย" in text
    data = json.loads((tmp_path / "docs" / "data" / "dashboard.json").read_text(encoding="utf-8"))
    assert "positions" in data and "equity" in data and "candles" in data
    assert (tmp_path / "docs" / "dashboard.js").is_file()
    assert (tmp_path / "docs" / "dashboard.css").is_file()


def test_ranking_puts_buy_and_hold_beside_the_result_and_flags_stale_prices():
    node = shutil.which("node")
    assert node, "node is required to check the page's ranking helper"
    script = r"""
const path = require("path");
const dash = require(path.resolve("docs/dashboard.js"));
const now = Date.parse("2026-11-10T02:44:00Z");
const eth = Date.parse("2026-11-06T12:00:00Z") / 1000;
const btc = Date.parse("2026-11-09T20:00:00Z") / 1000;
const eightHours = 8 * 60 * 60 * 1000;
if (!dash.priceIsStale(eth, now)) process.exit(2);
if (dash.priceIsStale(btc, now)) process.exit(3);
if (dash.priceIsStale(btc, btc * 1000 + eightHours)) process.exit(4);
if (!dash.priceIsStale(btc, btc * 1000 + eightHours + 1)) process.exit(5);
if (!dash.priceIsStale(null, now)) process.exit(6);
const rows = [
  {strategy:"sma_filter", timeframe:"1d", cash:100, market_value:0},
  {strategy:"donchian", timeframe:"4h", cash:0, market_value:9000},
  {strategy:"macd", timeframe:"1d", cash:0, market_value:8000},
  {strategy:"sma_filter", timeframe:"4h", cash:0, market_value:12000},
  {strategy:"buy_and_hold", timeframe:"4h", cash:0, market_value:7000},
];
const ranked = dash.rankRows(rows);
if (ranked.best.strategy !== "sma_filter" || ranked.best.timeframe !== "4h") process.exit(7);
if (!ranked.benchmark || ranked.benchmark.strategy !== "buy_and_hold") process.exit(8);
if (ranked.rows.some((row) => row.strategy === "buy_and_hold")) process.exit(9);
if (ranked.rows.map((row) => row.value).join(",") !== "12000,9000,8000,100") process.exit(10);
const keys = dash.defaultSeriesKeys(rows);
if (keys[0] !== "sma_filter|4h") process.exit(11);
if (keys.indexOf("buy_and_hold|4h") === -1) process.exit(12);
if (keys.length !== 4) process.exit(13);
const loss = dash.describePnl(9379);
if (loss.tone !== "bad" || loss.label.indexOf("ขาดทุน") === -1) process.exit(14);
const gain = dash.describePnl(16027);
if (gain.tone !== "good" || gain.label.indexOf("กำไร") === -1) process.exit(15);
const gap = dash.describeGap(9658, 8051);
if (gap.tone !== "good" || gap.label.indexOf("มากกว่าซื้อแล้วถือ") === -1) process.exit(16);
"""
    completed = subprocess.run(
        [node, "-e", script],
        cwd=ROOT,
        check=False,
        capture_output=True,
        text=True,
    )
    assert completed.returncode == 0, completed.stderr or completed.stdout


def test_page_reports_the_last_24_hours_from_the_equity_series():
    node = shutil.which("node")
    assert node, "node is required to check the page's 24-hour helpers"
    script = r"""
const path = require("path");
const dash = require(path.resolve("docs/dashboard.js"));
const day = 86400;
const t0 = 1795075200;
const pts = (before, now) => [
  {time: t0 - 2 * day, value: 100},
  {time: t0 - day, value: before},
  {time: t0 - 4 * 3600, value: (before + now) / 2},
  {time: t0, value: now},
];
const book = {
  "sma_filter|1d": pts(90, 95),
  "macd|1d": pts(92, 91),
  "buy_and_hold|4h": pts(80, 70),
};
if (dash.equityAt(book["macd|1d"], t0 - day) !== 9200) process.exit(2);
if (dash.equityAt(book["macd|1d"], t0 - 3 * day) !== null) process.exit(3);
const ch = dash.dayChanges(book);
if (Math.round(ch["sma_filter|1d"].diff) !== 500) process.exit(4);
if (Math.abs(ch["buy_and_hold|4h"].pct + 12.5) > 1e-9) process.exit(5);
const rows = [
  {strategy: "sma_filter", timeframe: "1d", cash: 9500, market_value: 0},
  {strategy: "macd", timeframe: "1d", cash: 9100, market_value: 0},
  {strategy: "buy_and_hold", timeframe: "4h", cash: 0, market_value: 7000},
];
const moves = dash.rankMoves(rows, book);
if (moves["sma_filter|1d"] !== 1 || moves["macd|1d"] !== -1) process.exit(6);
if ("buy_and_hold|4h" in moves) process.exit(7);
const trades = [
  {asset: "BTC", strategy: "macd", timeframe: "4h", entry_date: "2026-11-19T00:00:00", exit_date: "2026-11-19T08:00:00", closed: 0},
  {asset: "BTC", strategy: "macd", timeframe: "4h", entry_date: "2026-11-10T00:00:00", exit_date: "2026-11-18T20:00:00", closed: 1, return_pct: -0.02},
  {asset: "ETH", strategy: "sma_filter", timeframe: "1d", entry_date: "2026-11-01", exit_date: "2026-11-05", closed: 1},
];
const until = Date.parse("2026-11-19T08:00:00Z") / 1000;
const events = dash.recentTradeEvents(trades, until - day, until);
if (events.length !== 2) process.exit(8);
if (events[0].kind !== "buy" || events[1].kind !== "sell") process.exit(9);
const counts = dash.headlineCounts({positions: [
  {asset: "BTC", strategy: "sma_filter", timeframe: "1d", cash: 10500, market_value: 0},
  {asset: "BTC", strategy: "macd", timeframe: "1d", cash: 9000, market_value: 0},
  {asset: "BTC", strategy: "buy_and_hold", timeframe: "4h", cash: 0, market_value: 9500},
  {asset: "ETH", strategy: "macd", timeframe: "1d", cash: 8000, market_value: 0},
]});
if (counts.total !== 3 || counts.above !== 1 || counts.beatHold !== 1) process.exit(10);
"""
    completed = subprocess.run(
        [node, "-e", script],
        cwd=ROOT,
        check=False,
        capture_output=True,
        text=True,
    )
    assert completed.returncode == 0, completed.stderr or completed.stdout


def test_page_asks_for_fresh_css_and_js_after_a_change():
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    css = re.search(r'href="dashboard\.css\?v=([\w.-]+)"', html)
    js = re.search(r'src="dashboard\.js\?v=([\w.-]+)"', html)
    assert css and js, "both files need a ?v= version so browsers drop the cached copy"
    assert css.group(1) == js.group(1)
