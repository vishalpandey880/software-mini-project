import React, { useState } from 'react';
import { formatINR, formatINRCompact, formatMonthYear, PAYMENT_METHOD_LABELS, STATUS_META } from '../utils/format';

/**
 * Pure SVG Monthly Revenue Chart (Chronological Bar + Trend Overlay with Hover Tooltip)
 */
export function MonthlyRevenueChart({ data = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data.length) {
    return (
      <div style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '13px' }}>
        No monthly settlement data in this range.
      </div>
    );
  }

  // Sort chronologically (backend returns newest first)
  const ordered = [...data].sort((a, b) => (a.year - b.year) || (a.month - b.month));
  const maxVal = Math.max(...ordered.map((d) => Number(d.monthlyRevenue) || 0), 1);
  const niceMax = Math.ceil(maxVal / 100000) * 100000 || maxVal;

  const width = 620;
  const height = 240;
  const padLeft = 58;
  const padRight = 20;
  const padTop = 22;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const stepX = plotW / ordered.length;
  const barW = Math.min(48, Math.max(18, stepX * 0.48));

  const points = ordered.map((d, i) => {
    const val = Number(d.monthlyRevenue) || 0;
    const cx = padLeft + stepX * i + stepX / 2;
    const barH = (val / niceMax) * plotH;
    const cy = padTop + plotH - barH;
    return { ...d, cx, cy, barH, val };
  });

  const polyline = points.map((p) => `${p.cx},${p.cy}`).join(' ');
  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Monthly settlement revenue chart"
      >
        <defs>
          <linearGradient id="emeraldBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#164236" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#265f4e" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id="brassBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c58833" stopOpacity="1" />
            <stop offset="100%" stopColor="#d9a458" stopOpacity="0.82" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines & Y-axis Labels */}
        {yTicks.map((t) => {
          const y = padTop + plotH - plotH * t;
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke={t === 0 ? '#c7bfb0' : '#e7e2d6'}
                strokeDasharray={t === 0 ? undefined : '3 4'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 3.5}
                textAnchor="end"
                fill="#7a847f"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                {t === 0 ? '₹0' : formatINRCompact(niceMax * t)}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {points.map((p, i) => {
          const isHovered = hoveredIdx === i;
          return (
            <g
              key={`${p.year}-${p.month}`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Hit area */}
              <rect
                x={padLeft + stepX * i}
                y={padTop}
                width={stepX}
                height={plotH + padBottom}
                fill="transparent"
              />
              {/* Bar */}
              <rect
                x={p.cx - barW / 2}
                y={p.cy}
                width={barW}
                height={Math.max(p.barH, 3)}
                rx="4"
                fill={isHovered ? 'url(#brassBar)' : 'url(#emeraldBar)'}
                style={{ transition: 'fill 140ms ease, opacity 140ms ease' }}
                opacity={hoveredIdx !== null && !isHovered ? 0.5 : 1}
              />
              {/* X-axis label */}
              <text
                x={p.cx}
                y={height - 14}
                textAnchor="middle"
                fill={isHovered ? '#16201d' : '#6c7772'}
                fontSize="10.5"
                fontWeight={isHovered ? '600' : '400'}
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatMonthYear(p.month, p.year)}
              </text>
            </g>
          );
        })}

        {/* Connecting Trend Line */}
        {points.length > 1 && (
          <polyline
            points={polyline}
            fill="none"
            stroke="#b87d2d"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ pointerEvents: 'none' }}
          />
        )}

        {/* Data Nodes */}
        {points.map((p, i) => (
          <circle
            key={`dot-${p.year}-${p.month}`}
            cx={p.cx}
            cy={p.cy}
            r={hoveredIdx === i ? 5 : 3.2}
            fill="#fcfbf8"
            stroke="#b87d2d"
            strokeWidth="2"
            style={{ pointerEvents: 'none', transition: 'r 140ms ease' }}
          />
        ))}
      </svg>

      {/* Floating Tooltip */}
      {activePoint && (
        <div
          style={{
            position: 'absolute',
            top: '8px',
            right: '14px',
            backgroundColor: 'var(--rail-bg)',
            color: 'var(--rail-text)',
            padding: '8px 12px',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-md)',
            fontSize: '12px',
            pointerEvents: 'none',
            border: '1px solid rgba(237,233,224,0.14)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <div className="font-mono" style={{ fontSize: '10px', color: 'var(--rail-accent)', textTransform: 'uppercase' }}>
              {formatMonthYear(activePoint.month, activePoint.year)}
            </div>
            <div className="font-serif tabular" style={{ fontSize: '16px', fontWeight: 500 }}>
              {formatINR(activePoint.val)}
            </div>
          </div>
          <div style={{ borderLeft: '1px solid rgba(237,233,224,0.16)', paddingLeft: '10px' }}>
            <div style={{ fontSize: '10px', color: 'var(--rail-text-muted)' }}>Invoices</div>
            <div className="font-mono" style={{ fontSize: '13px', fontWeight: 500 }}>{activePoint.orderCount}</div>
          </div>
        </div>
      )}
    </div>
  );
}

const METHOD_PALETTE = ['#164236', '#b87d2d', '#2b5b6c', '#765341', '#5c6670', '#8b4238'];

/**
 * Stacked Proportional Bar + Editorial Legend for Payment Methods
 */
export function PaymentMethodBreakdown({ data = [], totalRevenue = 0 }) {
  if (!data.length) {
    return (
      <div style={{ padding: '24px 0', color: 'var(--ink-muted)', fontSize: '13px', textAlign: 'center' }}>
        No settled payments recorded.
      </div>
    );
  }

  const grandTotal = totalRevenue || data.reduce((sum, item) => sum + (item.totalAmount || 0), 0) || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Stacked bar */}
      <div style={{
        height: '12px',
        width: '100%',
        borderRadius: 'var(--radius-pill)',
        overflow: 'hidden',
        display: 'flex',
        backgroundColor: 'var(--canvas-subtle)',
        gap: '2px',
      }}>
        {data.map((pm, idx) => {
          const pct = ((pm.totalAmount || 0) / grandTotal) * 100;
          return (
            <div
              key={pm.paymentMethod}
              title={`${PAYMENT_METHOD_LABELS[pm.paymentMethod] || pm.paymentMethod}: ${pct.toFixed(1)}%`}
              style={{
                width: `${Math.max(pct, 2)}%`,
                backgroundColor: METHOD_PALETTE[idx % METHOD_PALETTE.length],
                transition: 'width 320ms var(--ease-out)',
              }}
            />
          );
        })}
      </div>

      {/* Rows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {data.map((pm, idx) => {
          const pct = ((pm.totalAmount || 0) / grandTotal) * 100;
          const color = METHOD_PALETTE[idx % METHOD_PALETTE.length];
          return (
            <div key={pm.paymentMethod} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <span style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '3px',
                  backgroundColor: color,
                  flexShrink: 0,
                }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink)' }}>
                    {PAYMENT_METHOD_LABELS[pm.paymentMethod] || pm.paymentMethod}
                  </div>
                  <div className="font-mono" style={{ fontSize: '10.5px', color: 'var(--ink-muted)' }}>
                    {pm.transactionCount} {pm.transactionCount === 1 ? 'invoice' : 'invoices'} · {pct.toFixed(1)}%
                  </div>
                </div>
              </div>
              <div className="font-mono" style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink)' }}>
                {formatINR(pm.totalAmount || 0)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Compact Status Funnel Stacked Bar for Overview & Directory
 */
export function StatusDistributionBar({ byStatus = [], total = 0 }) {
  const order = ['active', 'prospect', 'lead', 'inactive'];
  const map = new Map(byStatus.map((s) => [s.status, s.count]));
  const denom = total || order.reduce((sum, k) => sum + (map.get(k) || 0), 0) || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{
        display: 'flex',
        height: '10px',
        borderRadius: 'var(--radius-pill)',
        overflow: 'hidden',
        backgroundColor: 'var(--canvas-subtle)',
        gap: '2px',
      }}>
        {order.map((statusKey) => {
          const count = map.get(statusKey) || 0;
          if (!count) return null;
          return (
            <div
              key={statusKey}
              title={`${STATUS_META[statusKey].label}: ${count}`}
              style={{
                width: `${(count / denom) * 100}%`,
                backgroundColor: STATUS_META[statusKey].color,
                transition: 'width 320ms var(--ease-out)',
              }}
            />
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
        {order.map((statusKey) => {
          const count = map.get(statusKey) || 0;
          const pct = denom ? Math.round((count / denom) * 100) : 0;
          return (
            <div key={statusKey} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
                <span style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: STATUS_META[statusKey].color,
                }} />
                {STATUS_META[statusKey].label}
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
                <span className="font-serif tabular" style={{ fontSize: '19px', fontWeight: 500, lineHeight: 1.1 }}>
                  {count}
                </span>
                <span className="font-mono" style={{ fontSize: '10px', color: 'var(--ink-muted)' }}>
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
