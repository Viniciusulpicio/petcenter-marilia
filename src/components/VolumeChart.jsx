import React from 'react';

export function VolumeChart({ data }) {
  const maxVal = 10; // Round integer top tick strictly above max (9)
  const ticks = [0, 2, 4, 6, 8, 10];
  const width = 680;
  const height = 180;
  const padLeft = 30;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const step = plotW / data.length;
  const barW = Math.min(44, step * 0.48);

  return (
    <svg
      className="chart-box"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Volume diário de laudos nos últimos 7 dias"
    >
      {ticks.map((tick) => {
        const y = padTop + plotH - (tick / maxVal) * plotH;
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={y}
              y2={y}
              stroke={tick === 0 ? '#cbd2ce' : '#e5e9e7'}
              strokeWidth={tick === 0 ? 1.5 : 1}
            />
            <text
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="12"
              fill="#545d58"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {data.map((d, idx) => {
        const cx = padLeft + idx * step + step / 2;
        const barH = (d.count / maxVal) * plotH;
        const y = padTop + plotH - barH;
        const fill = d.isToday ? '#007a3b' : '#b8c7be';

        return (
          <g key={d.day}>
            {d.count > 0 && (
              <rect
                x={cx - barW / 2}
                y={y}
                width={barW}
                height={barH}
                fill={fill}
              >
                <title>{`${d.day} (${d.label}): ${d.count} laudos`}</title>
              </rect>
            )}
            <text
              x={cx}
              y={d.count > 0 ? y - 6 : padTop + plotH - 6}
              textAnchor="middle"
              fontSize="12"
              fontWeight={d.isToday ? '600' : '400'}
              fill={d.isToday ? '#007a3b' : '#545d58'}
            >
              {d.count}
            </text>
            <text
              x={cx}
              y={height - 8}
              textAnchor="middle"
              fontSize="12"
              fontWeight={d.isToday ? '600' : '400'}
              fill={d.isToday ? '#111614' : '#545d58'}
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
