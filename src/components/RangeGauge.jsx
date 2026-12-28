import '../styles/print-report.css';

export default function RangeGauge({
  min,
  max,
  numericValue,
  status,
  positionPct,
}) {
  if (
    status === 'empty' ||
    numericValue === null ||
    numericValue === undefined ||
    positionPct === null ||
    positionPct === undefined
  ) {
    return (
      <span className="range-gauge-empty" aria-label="Sem resultado">
        —
      </span>
    );
  }

  const clampedPct = Math.max(2, Math.min(98, Number(positionPct)));
  const isAltered = status === 'low' || status === 'high';
  const markerColor = isAltered ? '#b42318' : '#007a3b';
  const statusLabel =
    status === 'low'
      ? 'abaixo da referência'
      : status === 'high'
        ? 'acima da referência'
        : 'dentro da referência';

  return (
    <div
      className="range-gauge"
      role="img"
      aria-label={`Valor ${numericValue}, ${statusLabel} (${min} a ${max})`}
      title={`Faixa de referência: ${min} – ${max}`}
    >
      <div className="range-gauge__track">
        <div className="range-gauge__normal-zone" />
        <span
          className="range-gauge__tick range-gauge__tick--min"
          aria-hidden="true"
        />
        <span
          className="range-gauge__tick range-gauge__tick--max"
          aria-hidden="true"
        />
        <span
          className={`range-gauge__marker${
            isAltered ? ' range-gauge__marker--alert' : ''
          }`}
          style={{
            left: `${clampedPct}%`,
            backgroundColor: markerColor,
          }}
        />
      </div>
    </div>
  );
}
