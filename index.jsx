import { useState, useMemo, useRef } from "react";

const HOLIDAYS_2026 = new Set([
"2026-01-01","2026-01-12","2026-02-11","2026-02-23",
"2026-03-20","2026-04-29","2026-05-03","2026-05-04","2026-05-05","2026-05-06",
"2026-07-20","2026-08-11","2026-09-21","2026-09-22","2026-09-23",
"2026-10-12","2026-11-03","2026-11-23","2026-12-23",
]);

function toKey(d) { return d.toISOString().slice(0, 10); }
function isHoliday(d) { return HOLIDAYS_2026.has(toKey(d)); }
function isBusinessDay(d) {
const dow = d.getDay();
return dow !== 0 && dow !== 6 && !isHoliday(d);
}
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function addBusinessDays(startDate, n) {
let d = new Date(startDate), added = 0;
while (added < n) { d = addDays(d, 1); if (isBusinessDay(d)) added++; }
return d;
}
function effectiveReceiptDate(orderDate) {
let d = new Date(orderDate);
while (!isBusinessDay(d)) d = addDays(d, 1);
return d;
}

const COURSES = [
{ label: "当日発送", days: 0 },
{ label: "1営業日以内", days: 1 },
{ label: "2営業日以内", days: 2 },
{ label: "3営業日以内", days: 3 },
{ label: "4営業日以内", days: 4 },
{ label: "5営業日以内", days: 5 },
{ label: "6営業日以内", days: 6 },
{ label: "7営業日以内", days: 7 },
{ label: "8営業日以内", days: 8 },
];

const DOWS = ["日","月","火","水","木","金","土"];
function formatDate(d) {
return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}（${DOWS[d.getDay()]}）`;
}
function getDowColor(d) {
const dow = d.getDay();
if (dow === 0 || isHoliday(d)) return "#ff6b6b";
if (dow === 6) return "#48dbfb";
return "#f0eeff";
}

function DatePicker({ value, onChange, label }) {
const inputRef = useRef(null);
const display = value
? formatDate(new Date(value + "T00:00:00"))
: "日付を選択";

return (
<div>
<div style={{ fontSize: 13, color: "#c4b8f0", fontWeight: 700, marginBottom: 8 }}>
{label}
</div>
<div style={{ position: "relative" }}>
{/* 見た目用のボックス */}
<div style={{
padding: "14px 44px 14px 16px",
borderRadius: 12,
border: "2px solid rgba(102,126,234,0.6)",
background: "rgba(255,255,255,0.08)",
fontSize: 18,
fontWeight: 800,
color: "#f0eeff",
textAlign: "center",
letterSpacing: 0.5,
pointerEvents: "none",
lineHeight: 1.3,
}}>
{display}
</div>
<div style={{
position: "absolute", right: 14, top: "50%",
transform: "translateY(-50%)", fontSize: 20, pointerEvents: "none",
}}>📆</div>
{/* 透明inputで上書き */}
<input
ref={inputRef}
type="date"
value={value}
onChange={e => onChange(e.target.value)}
style={{
position: "absolute",
top: 0, left: 0, right: 0, bottom: 0,
width: "100%",
height: "100%",
opacity: 0,
cursor: "pointer",
border: "none",
padding: 0,
margin: 0,
fontSize: 16,
}}
/>
</div>
</div>
);
}

export default function App() {
const [mode, setMode] = useState("byOrder");
const [orderDate, setOrderDate] = useState(toKey(new Date()));
const [shipDate, setShipDate] = useState(toKey(new Date()));
const [addProcessing, setAddProcessing] = useState(false);

const courseResults = useMemo(() => {
const base = new Date(orderDate + "T00:00:00");
const eff = effectiveReceiptDate(base);
const isSatOrHol = !isBusinessDay(base);
return COURSES.map(({ label, days }) => {
let shipDay = days === 0 ? new Date(eff) : addBusinessDays(eff, days);
if (addProcessing) shipDay = addBusinessDays(shipDay, 1);
return { label, days, shipDay, effReceipt: eff, isSatOrHol };
});
}, [orderDate, addProcessing]);

const reverseResults = useMemo(() => {
const target = new Date(shipDate + "T00:00:00");
return COURSES.map(({ label, days }) => {
let d = new Date(target);
let total = days + (addProcessing ? 1 : 0);
let sub = 0;
while (sub < total) { d = addDays(d, -1); if (isBusinessDay(d)) sub++; }
return { label, days, deadline: d, shipDay: target };
});
}, [shipDate, addProcessing]);

return (
<div style={{
minHeight: "100vh",
background: "linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)",
fontFamily: "‘Noto Sans JP’, ‘Hiragino Kaku Gothic ProN’, sans-serif",
padding: "24px 16px",
color: "#f0eeff",
boxSizing: "border-box",
overflowX: "hidden",
}}>
{/* Header */}
<div style={{ textAlign: "center", marginBottom: 28 }}>
<div style={{
background: "linear-gradient(90deg, #ff6b6b, #feca57, #48dbfb, #ff9ff3)",
WebkitBackgroundClip: "text",
WebkitTextFillColor: "transparent",
fontSize: 22,
fontWeight: 900,
}}>
🖨 プリントパック 納期計算機
</div>
<div style={{ fontSize: 11, color: "#a89fcc", marginTop: 4 }}>
printpac.co.jp の納期表をもとに自動計算
</div>
</div>

  {/* Mode Toggle */}
  <div style={{
    display: "flex",
    background: "rgba(255,255,255,0.07)",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  }}>
    {[
      { key: "byOrder", label: "📅 入稿日→発送日" },
      { key: "byShip", label: "🚚 発送日→入稿期限" },
    ].map(({ key, label }) => (
      <button key={key} onClick={() => setMode(key)} style={{
        flex: 1,
        padding: "11px 6px",
        borderRadius: 10,
        border: "none",
        cursor: "pointer",
        fontFamily: "inherit",
        fontSize: 13,
        fontWeight: 700,
        transition: "all 0.2s",
        background: mode === key ? "linear-gradient(135deg, #667eea, #764ba2)" : "transparent",
        color: mode === key ? "#fff" : "#a89fcc",
        boxShadow: mode === key ? "0 4px 16px rgba(102,126,234,0.4)" : "none",
      }}>
        {label}
      </button>
    ))}
  </div>

  {/* Input Card */}
  <div style={{
    background: "rgba(255,255,255,0.06)",
    borderRadius: 18,
    padding: "18px 16px",
    marginBottom: 18,
    border: "1px solid rgba(255,255,255,0.1)",
  }}>
    {mode === "byOrder"
      ? <DatePicker label="📥 入稿（注文）日" value={orderDate} onChange={setOrderDate} />
      : <DatePicker label="🚚 希望発送日" value={shipDate} onChange={setShipDate} />
    }
    <div
      onClick={() => setAddProcessing(!addProcessing)}
      style={{
        display: "flex", alignItems: "center", gap: 10,
        marginTop: 14, cursor: "pointer", userSelect: "none",
      }}
    >
      <div style={{
        width: 44, height: 24, borderRadius: 12,
        background: addProcessing ? "#667eea" : "rgba(255,255,255,0.15)",
        position: "relative", transition: "background 0.2s", flexShrink: 0,
      }}>
        <div style={{
          width: 18, height: 18, borderRadius: "50%", background: "#fff",
          position: "absolute", top: 3,
          left: addProcessing ? 23 : 3, transition: "left 0.2s",
          boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
        }} />
      </div>
      <span style={{ fontSize: 13, color: "#c4b8f0" }}>加工オプションあり（+1営業日）</span>
    </div>
  </div>

  {/* Results */}
  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    {mode === "byOrder" && courseResults.map(({ label, days, shipDay, effReceipt, isSatOrHol }, i) => (
      <div key={i} style={{
        background: i === 0
          ? "linear-gradient(135deg,rgba(255,107,107,0.2),rgba(254,202,87,0.1))"
          : "rgba(255,255,255,0.05)",
        borderRadius: 14,
        padding: "13px 14px",
        border: i === 0 ? "1px solid rgba(255,107,107,0.4)" : "1px solid rgba(255,255,255,0.08)",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
      }}>
        <div style={{ minWidth: 0, flex: "0 0 auto" }}>
          <div style={{ fontSize: 12, color: i === 0 ? "#feca57" : "#a89fcc", fontWeight: 700 }}>
            {label}コース
          </div>
          {isSatOrHol && (
            <div style={{ fontSize: 9, color: "#feca57", marginTop: 2 }}>
              実効受付: {formatDate(effReceipt)}
            </div>
          )}
        </div>
        <div style={{ textAlign: "right", flex: "0 0 auto" }}>
          <div style={{ fontSize: 15, fontWeight: 900, color: getDowColor(shipDay), whiteSpace: "nowrap" }}>
            {formatDate(shipDay)}
          </div>
          <div style={{ fontSize: 10, color: "#a89fcc" }}>発送予定日</div>
        </div>
      </div>
    ))}

    {mode === "byShip" && reverseResults.map(({ label, days, deadline, shipDay }, i) => (
      <div key={i} style={{
        background: days <= 1
          ? "linear-gradient(135deg,rgba(255,107,107,0.15),rgba(255,107,107,0.05))"
          : "rgba(255,255,255,0.05)",
        borderRadius: 14,
        padding: "13px 14px",
        border: days <= 1 ? "1px solid rgba(255,107,107,0.35)" : "1px solid rgba(255,255,255,0.08)",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
      }}>
        <div style={{ flex: "0 0 auto" }}>
          <div style={{ fontSize: 12, color: days <= 1 ? "#ff9ff3" : "#a89fcc", fontWeight: 700 }}>
            {label}コース
          </div>
          <div style={{ fontSize: 10, color: "#7a709a", marginTop: 2 }}>発送日: {formatDate(shipDay)}</div>
        </div>
        <div style={{ textAlign: "right", flex: "0 0 auto" }}>
          <div style={{ fontSize: 15, fontWeight: 900, color: getDowColor(deadline), whiteSpace: "nowrap" }}>
            {formatDate(deadline)}
          </div>
          <div style={{ fontSize: 10, color: "#a89fcc" }}>入稿締切日</div>
        </div>
      </div>
    ))}
  </div>

  {/* Note */}
  <div style={{
    marginTop: 20, padding: "12px 14px",
    background: "rgba(255,255,255,0.04)",
    borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)",
    fontSize: 10, color: "#7a709a", lineHeight: 1.8,
  }}>
    <div style={{ fontWeight: 700, color: "#a89fcc", marginBottom: 4 }}>📌 注意事項</div>
    <div>・土曜・日曜・祝日は受付停止（翌営業日扱い）</div>
    <div>・特殊商品（うちわ等）は土日祝に発送なし</div>
    <div>・お届けは発送翌日〜翌々日（北海道・沖縄・離島除く）</div>
  </div>
</div>

);
}