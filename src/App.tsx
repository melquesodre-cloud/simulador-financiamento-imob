import { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from "recharts";

const BANK_PRESETS = [
  {
    id: "inter",
    name: "Inter",
    shortName: "INTER",
    color: "#f97316",
    bgColor: "rgba(249,115,22,0.08)",
    borderColor: "rgba(249,115,22,0.3)",
    indexType: "IPCA",
    rate: 8.0,
    indexRate: 5.5,
    maxMonths: 360,
    logo: "🟠",
  },
  {
    id: "caixa",
    name: "Caixa Econômica",
    shortName: "CAIXA",
    color: "#2563eb",
    bgColor: "rgba(37,99,235,0.08)",
    borderColor: "rgba(37,99,235,0.3)",
    indexType: "TR",
    rate: 10.65,
    indexRate: 0.8,
    maxMonths: 360,
    logo: "🔵",
  },
  {
    id: "basa",
    name: "Banco da Amazônia",
    shortName: "BASA",
    color: "#16a34a",
    bgColor: "rgba(22,163,74,0.08)",
    borderColor: "rgba(22,163,74,0.3)",
    indexType: "TR",
    rate: 8.5,
    indexRate: 0.8,
    maxMonths: 360,
    logo: "🟢",
  },
  {
    id: "bb",
    name: "Banco do Brasil",
    shortName: "BB",
    color: "#eab308",
    bgColor: "rgba(234,179,8,0.08)",
    borderColor: "rgba(234,179,8,0.3)",
    indexType: "TR",
    rate: 10.99,
    indexRate: 0.8,
    maxMonths: 360,
    logo: "🟡",
  },
  {
    id: "itau",
    name: "Itaú",
    shortName: "ITAÚ",
    color: "#f43f5e",
    bgColor: "rgba(244,63,94,0.08)",
    borderColor: "rgba(244,63,94,0.3)",
    indexType: "TR",
    rate: 11.49,
    indexRate: 0.8,
    maxMonths: 360,
    logo: "🔴",
  },
  {
    id: "bradesco",
    name: "Bradesco",
    shortName: "BRADESCO",
    color: "#cc0000",
    bgColor: "rgba(204,0,0,0.08)",
    borderColor: "rgba(204,0,0,0.3)",
    indexType: "TR",
    rate: 11.2,
    indexRate: 0.8,
    maxMonths: 360,
    logo: "🔴",
  },
  {
    id: "santander",
    name: "Santander",
    shortName: "SANTANDER",
    color: "#dc2626",
    bgColor: "rgba(220,38,38,0.08)",
    borderColor: "rgba(220,38,38,0.3)",
    indexType: "TR",
    rate: 11.99,
    indexRate: 0.8,
    maxMonths: 360,
    logo: "🔴",
  },
];

const INDEX_SCENARIOS = {
  IPCA: [
    { label: "Baixo (2%)", value: 2 },
    { label: "Moderado (4%)", value: 4 },
    { label: "Atual (5.5%)", value: 5.5 },
    { label: "Alto (7%)", value: 7 },
    { label: "Crítico (10%)", value: 10 },
  ],
  TR: [
    { label: "Zero (0%)", value: 0 },
    { label: "Baixa (0.5%)", value: 0.5 },
    { label: "Atual (0.8%)", value: 0.8 },
    { label: "Alta (1.5%)", value: 1.5 },
    { label: "Crítica (2.5%)", value: 2.5 },
  ],
};

function calcSAC(loan, annualRate, annualIndex, months) {
  const monthlyRate = annualRate / 100 / 12;
  const monthlyIndex = Math.pow(1 + annualIndex / 100, 1 / 12) - 1;
  const amort = loan / months;
  let balance = loan;
  let data = [];
  let totalPaid = 0;
  for (let i = 1; i <= months; i++) {
    balance = balance * (1 + monthlyIndex);
    const interest = balance * monthlyRate;
    const insurance = balance * 0.000355;
    const payment = amort + interest + insurance;
    totalPaid += payment;
    balance -= amort;
    if (balance < 0) balance = 0;
    data.push({
      month: i,
      payment: Math.round(payment),
      balance: Math.round(Math.max(balance, 0)),
      totalPaid: Math.round(totalPaid),
    });
  }
  return data;
}

function fmt(v) {
  return (v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

const tooltipStyle = {
  backgroundColor: "#0f1117",
  border: "1px solid #2a2d3a",
  borderRadius: 8,
  color: "#e2e8f0",
  fontSize: 12,
};

// ── Input field ──
function Field({ label, value, onChange, min, max, step, suffix }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 10, color: "#64748b", letterSpacing: "0.08em" }}>{label}</label>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <input
          type="number" min={min} max={max} step={step} value={value}
          onChange={e => onChange(parseFloat(e.target.value) || 0)}
          style={{
            background: "#0a0d14", border: "1px solid #1e2433", borderRadius: 8,
            color: "#e2e8f0", padding: "8px 32px 8px 10px", fontSize: 14,
            fontFamily: "inherit", width: "100%", outline: "none",
          }}
        />
        {suffix && <span style={{ position: "absolute", right: 10, fontSize: 11, color: "#475569" }}>{suffix}</span>}
      </div>
    </div>
  );
}

// ── Bank config panel ──
function BankConfig({ config, onUpdate, index }) {
  return (
    <div style={{
      background: "#0a0d14",
      border: `1px solid ${config.color}40`,
      borderRadius: 12, padding: 16,
      display: "flex", flexDirection: "column", gap: 12,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: config.color }}>
          {config.logo} {config.shortName}
        </span>
        <select
          value={config.id}
          onChange={e => {
            const preset = BANK_PRESETS.find(b => b.id === e.target.value);
            if (preset) onUpdate({ ...preset });
          }}
          style={{
            background: "#0f1117", border: "1px solid #1e2433", borderRadius: 6,
            color: "#94a3b8", padding: "4px 8px", fontSize: 11, fontFamily: "inherit", cursor: "pointer",
          }}
        >
          {BANK_PRESETS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Field label="TAXA a.a. (%)" value={config.rate} onChange={v => onUpdate({ ...config, rate: v })} min={0} max={30} step={0.05} suffix="%" />
        <Field
          label={`${config.indexType} a.a. (%)`}
          value={config.indexRate}
          onChange={v => onUpdate({ ...config, indexRate: v })}
          min={0} max={20} step={0.1} suffix="%"
        />
        <Field label="PRAZO (meses)" value={config.maxMonths} onChange={v => onUpdate({ ...config, maxMonths: Math.min(420, Math.max(12, Math.round(v))) })} min={12} max={420} step={1} suffix="m" />
      </div>

      <div>
        <div style={{ fontSize: 10, color: "#475569", marginBottom: 6, letterSpacing: "0.08em" }}>CENÁRIOS {config.indexType}</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(INDEX_SCENARIOS[config.indexType] || INDEX_SCENARIOS.TR).map(s => (
            <button
              key={s.value}
              onClick={() => onUpdate({ ...config, indexRate: s.value })}
              style={{
                cursor: "pointer", padding: "4px 10px", borderRadius: 20, fontSize: 10,
                border: `1px solid ${config.indexRate === s.value ? config.color : "#1e2433"}`,
                background: config.indexRate === s.value ? `${config.color}20` : "transparent",
                color: config.indexRate === s.value ? config.color : "#64748b",
                fontFamily: "inherit", transition: "all 0.15s",
              }}
            >{s.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [loanAmount, setLoanAmount] = useState(210000);
  const [propertyValue, setPropertyValue] = useState(310000);
  const [bank1, setBank1] = useState(BANK_PRESETS[0]);
  const [bank2, setBank2] = useState(BANK_PRESETS[2]); // BASA default
  const [view, setView] = useState("parcelas");

  const data1 = useMemo(() => calcSAC(loanAmount, bank1.rate, bank1.indexRate, bank1.maxMonths), [loanAmount, bank1]);
  const data2 = useMemo(() => calcSAC(loanAmount, bank2.rate, bank2.indexRate, bank2.maxMonths), [loanAmount, bank2]);

  const maxMonths = Math.max(bank1.maxMonths, bank2.maxMonths);
  const chartData = useMemo(() => {
    return Array.from({ length: Math.ceil(maxMonths / 6) }, (_, i) => {
      const m = (i + 1) * 6;
      const d1 = data1[Math.min(m - 1, data1.length - 1)];
      const d2 = data2[Math.min(m - 1, data2.length - 1)];
      return {
        mes: `${m}m`,
        b1Parcela: d1?.payment ?? 0,
        b2Parcela: d2?.payment ?? 0,
        b1Saldo: d1?.balance ?? 0,
        b2Saldo: d2?.balance ?? 0,
        b1Total: d1?.totalPaid ?? 0,
        b2Total: d2?.totalPaid ?? 0,
      };
    });
  }, [data1, data2, maxMonths]);

  const total1 = data1[data1.length - 1]?.totalPaid ?? 0;
  const total2 = data2[data2.length - 1]?.totalPaid ?? 0;
  const diff = total1 - total2;
  const b1Wins = diff < 0;
  const winner = b1Wins ? bank1 : bank2;

  const ltv = ((loanAmount / propertyValue) * 100).toFixed(1);

  return (
    <div style={{
      fontFamily: "'DM Mono','Courier New',monospace",
      background: "#080b12", minHeight: "100vh",
      color: "#e2e8f0", padding: "24px 16px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        .tab { cursor:pointer; padding:8px 14px; border-radius:6px; font-size:11px; letter-spacing:0.05em; border:none; background:transparent; color:#64748b; transition:all 0.2s; font-family:inherit; }
        .tab.active { background:#1e2433; color:#e2e8f0; }
      `}</style>

      <div style={{ maxWidth: 900, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.2em", color: "#475569", marginBottom: 8 }}>SIMULADOR DE FINANCIAMENTO IMOBILIÁRIO · SAC</div>
          <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 800, margin: 0, lineHeight: 1.1 }}>
            <span style={{ color: bank1.color }}>{bank1.shortName}</span>
            <span style={{ color: "#2a2d3a", margin: "0 14px", fontSize: 18 }}>vs</span>
            <span style={{ color: bank2.color }}>{bank2.shortName}</span>
          </h1>
        </div>

        {/* Global params */}
        <div style={{ background: "#0f1117", border: "1px solid #1e2433", borderRadius: 12, padding: 20, marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.1em", marginBottom: 14 }}>PARÂMETROS DO FINANCIAMENTO</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
            <Field label="VALOR DO IMÓVEL (R$)" value={propertyValue} onChange={setPropertyValue} min={50000} max={5000000} step={1000} />
            <Field label="VALOR FINANCIADO (R$)" value={loanAmount} onChange={setLoanAmount} min={10000} max={4000000} step={1000} />
            <div style={{ display: "flex", flexDirection: "column", gap: 4, justifyContent: "flex-end" }}>
              <div style={{ fontSize: 10, color: "#64748b", letterSpacing: "0.08em" }}>LTV (financiado / imóvel)</div>
              <div style={{
                background: "#0a0d14", border: `1px solid ${parseFloat(ltv) > 80 ? "#f43f5e40" : "#1e2433"}`,
                borderRadius: 8, padding: "8px 12px", fontSize: 18, fontWeight: 600,
                color: parseFloat(ltv) > 80 ? "#f43f5e" : "#22c55e",
              }}>{ltv}%</div>
            </div>
          </div>
        </div>

        {/* Bank configs */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          <BankConfig config={bank1} onUpdate={setBank1} index={0} />
          <BankConfig config={bank2} onUpdate={setBank2} index={1} />
        </div>

        {/* Verdict */}
        <div style={{
          background: winner.bgColor,
          border: `1px solid ${winner.borderColor}`,
          borderRadius: 12, padding: "14px 20px", marginBottom: 20,
          display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
        }}>
          <div style={{ fontSize: 20 }}>{winner.logo}</div>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 14, fontWeight: 700 }}>
              {winner.name} vence neste cenário
            </div>
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
              Economia de{" "}
              <span style={{ color: winner.color, fontWeight: 600 }}>{fmt(Math.abs(diff))}</span>
              {" "}vs {b1Wins ? bank2.shortName : bank1.shortName} · {bank1.indexType} {bank1.indexRate}% / {bank2.indexType} {bank2.indexRate}%
            </div>
          </div>
          <div style={{ marginLeft: "auto", textAlign: "right" }}>
            <div style={{ fontSize: 10, color: "#475569" }}>ENTRADA</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#e2e8f0" }}>{fmt(propertyValue - loanAmount)}</div>
            <div style={{ fontSize: 10, color: "#475569" }}>({(((propertyValue - loanAmount) / propertyValue) * 100).toFixed(1)}%)</div>
          </div>
        </div>

        {/* KPI cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 20 }}>
          {[
            { label: "1ª Parcela", v1: data1[0]?.payment, v2: data2[0]?.payment },
            { label: "Parcela 2 anos", v1: data1[23]?.payment, v2: data2[23]?.payment },
            { label: "Parcela 5 anos", v1: data1[59]?.payment, v2: data2[59]?.payment },
            { label: "Total Pago", v1: total1, v2: total2 },
          ].map(({ label, v1, v2 }) => (
            <div key={label} style={{ background: "#0f1117", border: "1px solid #1e2433", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 9, color: "#475569", letterSpacing: "0.1em", marginBottom: 10 }}>{label.toUpperCase()}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div>
                  <div style={{ fontSize: 9, color: bank1.color, marginBottom: 2 }}>{bank1.shortName}</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{fmt(v1 ?? 0)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9, color: bank2.color, marginBottom: 2 }}>{bank2.shortName}</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{fmt(v2 ?? 0)}</div>
                </div>
                <div style={{
                  borderTop: "1px solid #1e2433", paddingTop: 6, fontSize: 10,
                  color: (v1 ?? 0) <= (v2 ?? 0) ? bank1.color : bank2.color,
                }}>
                  {(v1 ?? 0) <= (v2 ?? 0) ? `▼ ${fmt((v2 ?? 0) - (v1 ?? 0))}` : `▲ ${fmt((v1 ?? 0) - (v2 ?? 0))}`}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs + Chart */}
        <div style={{ background: "#0f1117", border: "1px solid #1e2433", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 18, background: "#0a0d14", padding: 4, borderRadius: 8, width: "fit-content" }}>
            {[
              { key: "parcelas", label: "Parcelas" },
              { key: "saldo", label: "Saldo Devedor" },
              { key: "total", label: "Custo Acumulado" },
            ].map(t => (
              <button key={t.key} className={`tab ${view === t.key ? "active" : ""}`} onClick={() => setView(t.key)}>{t.label}</button>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={260}>
            {view === "parcelas" ? (
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" />
                <XAxis dataKey="mes" tick={{ fontSize: 10, fill: "#475569" }} />
                <YAxis tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip contentStyle={tooltipStyle} formatter={v => fmt(v)} />
                <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
                <Line type="monotone" dataKey="b1Parcela" name={`${bank1.shortName} (parcela)`} stroke={bank1.color} dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="b2Parcela" name={`${bank2.shortName} (parcela)`} stroke={bank2.color} dot={false} strokeWidth={2} strokeDasharray="5 3" />
              </LineChart>
            ) : view === "saldo" ? (
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" />
                <XAxis dataKey="mes" tick={{ fontSize: 10, fill: "#475569" }} />
                <YAxis tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip contentStyle={tooltipStyle} formatter={v => fmt(v)} />
                <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
                <Area type="monotone" dataKey="b1Saldo" name={`${bank1.shortName} (saldo)`} stroke={bank1.color} fill={bank1.bgColor} strokeWidth={2} />
                <Area type="monotone" dataKey="b2Saldo" name={`${bank2.shortName} (saldo)`} stroke={bank2.color} fill={bank2.bgColor} strokeWidth={2} />
              </AreaChart>
            ) : (
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" />
                <XAxis dataKey="mes" tick={{ fontSize: 10, fill: "#475569" }} />
                <YAxis tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip contentStyle={tooltipStyle} formatter={v => fmt(v)} />
                <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
                <Area type="monotone" dataKey="b1Total" name={`${bank1.shortName} (acumulado)`} stroke={bank1.color} fill={bank1.bgColor} strokeWidth={2} />
                <Area type="monotone" dataKey="b2Total" name={`${bank2.shortName} (acumulado)`} stroke={bank2.color} fill={bank2.bgColor} strokeWidth={2} />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>

        <div style={{ marginTop: 14, fontSize: 10, color: "#2a2d3a", lineHeight: 1.6 }}>
          * Simulação educacional · SAC · Índices projetados como constantes · Seguros estimados · Valores reais sujeitos à análise de crédito.
        </div>
      </div>
    </div>
  );
}