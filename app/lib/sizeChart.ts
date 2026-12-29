export type BodyShape = 'narrower' | 'average' | 'fuller';
export type FitPreference = 'close' | 'as-cut' | 'relaxed';

export type CanonicalMeasureKey =
  | 'bust'
  | 'waist'
  | 'hip'
  | 'length'
  | 'shoulder'
  | 'sleeve'
  | 'inseam';

export interface ParsedSizeChartRow {
  size: string;
  normalizedSize: string;
  /** Original cell text keyed by original column header */
  cells: Record<string, string>;
  /** Parsed numeric measurement values in INCHES */
  inches: Partial<Record<CanonicalMeasureKey, number>>;
}

export interface ParsedSizeChart {
  /** Original column headers excluding the Size column */
  headers: string[];
  /** Detected source unit from table or nearby HTML text */
  unit: 'in' | 'cm';
  /** Parsed rows in table order */
  rows: ParsedSizeChartRow[];
  /** True when parsed directly from product.descriptionHtml */
  fromProductHtml: boolean;
}

export interface AreaFitStatus {
  key: 'bust' | 'waist' | 'hip' | 'length';
  label: string;
  status: string;
  tone: 'good' | 'snug' | 'relaxed' | 'info';
  /** Delta in inches: garment - body (positive = extra room) */
  deltaIn: number | null;
}

export interface SizeRecommendationResult {
  recommendedSize: string;
  chartRow: ParsedSizeChartRow | null;
  usedChart: boolean;
  /** Estimated shopper body measurements in inches */
  estimatedBodyIn: {
    bust: number;
    waist: number;
    hip: number;
  };
  /** Per-area fit breakdown computed from actual chart row */
  areas: AreaFitStatus[];
  /** Position on the Snug <-> Just Right <-> Relaxed bar (8 to 92) */
  primaryGaugePct: number;
  primaryGaugeLabel: string;
  primaryGaugeTitle: string;
  summaryText: string;
}

const SIZE_ALIASES: Record<string, string> = {
  XXS: 'XXS',
  '2XS': 'XXS',
  XS: 'XS',
  S: 'S',
  SMALL: 'S',
  M: 'M',
  MEDIUM: 'M',
  L: 'L',
  LARGE: 'L',
  XL: 'XL',
  '1XL': 'XL',
  XXL: '2XL',
  '2XL': '2XL',
  XXXL: '3XL',
  '3XL': '3XL',
  '4XL': '4XL',
  '0XL': '0XL',
};

const STANDARD_CHART_IN: Record<
  string,
  {bust: number; waist: number; hip: number}
> = {
  XXS: {bust: 30.5, waist: 23.5, hip: 33.5},
  XS: {bust: 32.0, waist: 25.0, hip: 35.0},
  S: {bust: 34.0, waist: 27.0, hip: 37.0},
  M: {bust: 36.0, waist: 29.0, hip: 39.0},
  L: {bust: 38.5, waist: 31.5, hip: 41.5},
  XL: {bust: 41.5, waist: 34.5, hip: 44.5},
  '0XL': {bust: 41.0, waist: 34.0, hip: 44.0},
  '2XL': {bust: 44.5, waist: 37.5, hip: 47.5},
  '3XL': {bust: 47.5, waist: 40.5, hip: 50.5},
  '4XL': {bust: 50.5, waist: 43.5, hip: 53.5},
  '0': {bust: 32.0, waist: 25.0, hip: 35.0},
  '2': {bust: 33.0, waist: 26.0, hip: 36.0},
  '4': {bust: 34.0, waist: 27.0, hip: 37.0},
  '6': {bust: 35.5, waist: 28.5, hip: 38.5},
  '8': {bust: 37.0, waist: 30.0, hip: 40.0},
  '10': {bust: 38.5, waist: 31.5, hip: 41.5},
  '12': {bust: 40.5, waist: 33.5, hip: 43.5},
  '14': {bust: 42.5, waist: 35.5, hip: 45.5},
  '16': {bust: 44.5, waist: 37.5, hip: 47.5},
};

export function normalizeSizeToken(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/\([^)]*\)/g, '') // strip "(US 4 - 6)"
    .trim()
    .toUpperCase();
  if (!cleaned) return '';
  if (SIZE_ALIASES[cleaned]) return SIZE_ALIASES[cleaned];
  const firstWord = cleaned.split(/[\s/\-]+/)[0] || cleaned;
  return SIZE_ALIASES[firstWord] || firstWord;
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalizeHeader(header: string): CanonicalMeasureKey | null {
  const h = header.toLowerCase();
  if (h.includes('bust') || h.includes('chest')) return 'bust';
  if (h.includes('waist')) return 'waist';
  if (h.includes('hip')) return 'hip';
  if (h.includes('inseam')) return 'inseam';
  if (h.includes('shoulder')) return 'shoulder';
  if (h.includes('sleeve')) return 'sleeve';
  if (h.includes('length')) return 'length';
  return null;
}

function parseNumericMeasurement(raw: string): {
  value: number;
  explicitUnit: 'in' | 'cm' | null;
} | null {
  const s = String(raw || '').trim();
  if (!s) return null;

  // Handle "33.9\" (86 cm)" -> prefer explicit inches first
  const inchFirst = s.match(/(\d+(?:\.\d+)?)\s*(?:"|in\b|inch)/i);
  if (inchFirst) {
    const v = Number(inchFirst[1]);
    if (Number.isFinite(v) && v > 0) {
      return {value: v, explicitUnit: 'in'};
    }
  }

  // Handle range like "33.5 - 35.4" or "33.5–35.4"
  const rangeMatch = s.match(/(\d+(?:\.\d+)?)\s*[-–~]\s*(\d+(?:\.\d+)?)/);
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0) {
      const explicitUnit = /cm\b/i.test(s) ? 'cm' : null;
      return {value: (a + b) / 2, explicitUnit};
    }
  }

  const single = s.match(/(\d+(?:\.\d+)?)/);
  if (!single) return null;
  const val = Number(single[1]);
  if (!Number.isFinite(val) || val <= 0) return null;
  const explicitUnit = /cm\b/i.test(s) ? 'cm' : null;
  return {value: val, explicitUnit};
}

function detectTableUnit(
  html: string,
  headers: string[],
  rawRows: string[][],
  sizeColIdx: number,
): 'in' | 'cm' {
  const headerText = headers.join(' ').toLowerCase();
  if (/\bcm\b|centimeter/i.test(headerText)) return 'cm';
  if (/\bin\b|inch|"/i.test(headerText)) return 'in';

  // Check surrounding text near table
  const plain = stripHtmlTags(html).toLowerCase();
  const hasCmHint = /\bmeasurements?\s*\(\s*cm\s*\)|\bin\s*cm\b|\bcentimeters?\b/i.test(plain);
  const hasInHint = /\bmeasurements?\s*\(\s*in(?:ch(?:es)?)?\s*\)|\bin\s*inch(?:es)?\b/i.test(plain);
  if (hasCmHint && !hasInHint) return 'cm';
  if (hasInHint && !hasCmHint) return 'in';

  // Heuristic: check bust/waist/hip numeric magnitude
  const samples: number[] = [];
  for (const r of rawRows) {
    r.forEach((cell, idx) => {
      if (idx === sizeColIdx) return;
      const key = canonicalizeHeader(headers[idx] || '');
      if (key === 'bust' || key === 'waist' || key === 'hip') {
        const parsed = parseNumericMeasurement(cell);
        if (parsed && !parsed.explicitUnit) samples.push(parsed.value);
      }
    });
  }
  if (samples.length) {
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
    if (avg >= 58) return 'cm';
  }
  return 'in';
}

export function parseSizeChartFromHtml(
  descriptionHtml?: string | null,
): ParsedSizeChart | null {
  if (!descriptionHtml || typeof descriptionHtml !== 'string') return null;

  const tables = descriptionHtml.match(/<table[\s\S]*?<\/table>/gi);
  if (!tables || tables.length === 0) return null;

  for (const tableHtml of tables) {
    const rowMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi);
    if (!rowMatches || rowMatches.length < 2) continue;

    const matrix: string[][] = rowMatches
      .map((tr) => {
        const cellMatches = tr.match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || [];
        return cellMatches.map((c) => stripHtmlTags(c));
      })
      .filter((r) => r.length >= 2 && r.some((cell) => cell.length > 0));

    if (matrix.length < 2) continue;

    const rawHeaders = matrix[0];
    let sizeColIdx = rawHeaders.findIndex((h) => /size/i.test(h));
    if (sizeColIdx < 0) sizeColIdx = 0;

    // Require at least one recognized measurement column to confirm this is a size chart
    const hasMeasureCol = rawHeaders.some(
      (h, idx) => idx !== sizeColIdx && canonicalizeHeader(h) !== null,
    );
    if (!hasMeasureCol) continue;

    const dataRows = matrix.slice(1);
    const detectedUnit = detectTableUnit(
      descriptionHtml,
      rawHeaders,
      dataRows,
      sizeColIdx,
    );

    const displayHeaders = rawHeaders.filter((_, idx) => idx !== sizeColIdx);

    const rows: ParsedSizeChartRow[] = dataRows
      .map((r) => {
        const sizeLabel = (r[sizeColIdx] || '').trim();
        if (!sizeLabel) return null;

        const cells: Record<string, string> = {};
        const inches: Partial<Record<CanonicalMeasureKey, number>> = {};

        rawHeaders.forEach((h, idx) => {
          if (idx === sizeColIdx) return;
          const cellVal = (r[idx] || '').trim();
          cells[h] = cellVal;

          const canonical = canonicalizeHeader(h);
          if (!canonical) return;
          const parsed = parseNumericMeasurement(cellVal);
          if (!parsed) return;

          const unit = parsed.explicitUnit || detectedUnit;
          const valIn = unit === 'cm' ? parsed.value / 2.54 : parsed.value;
          inches[canonical] = Number(valIn.toFixed(1));
        });

        return {
          size: sizeLabel,
          normalizedSize: normalizeSizeToken(sizeLabel),
          cells,
          inches,
        };
      })
      .filter((row): row is ParsedSizeChartRow => row !== null);

    if (rows.length >= 2) {
      return {
        headers: displayHeaders,
        unit: detectedUnit,
        rows,
        fromProductHtml: true,
      };
    }
  }

  return null;
}

export function matchAvailableSize(
  chartSizeLabel: string,
  availableSizes: string[],
): string {
  if (!availableSizes.length) return chartSizeLabel;
  const exact = availableSizes.find(
    (s) => s.trim().toLowerCase() === chartSizeLabel.trim().toLowerCase(),
  );
  if (exact) return exact;

  const targetNorm = normalizeSizeToken(chartSizeLabel);
  const normMatch = availableSizes.find(
    (s) => normalizeSizeToken(s) === targetNorm,
  );
  if (normMatch) return normMatch;

  return chartSizeLabel;
}

export function estimateBodyInches({
  heightCm,
  weightKg,
  chestShape,
  stomachShape,
  hipsShape,
}: {
  heightCm: number;
  weightKg: number;
  chestShape: BodyShape;
  stomachShape: BodyShape;
  hipsShape: BodyShape;
}): {bust: number; waist: number; hip: number} {
  // Anthropometric baseline for US women's apparel sizing
  let bust = 30.2 + (weightKg - 45) * 0.34 - (heightCm - 165) * 0.06;
  let waist = 24.2 + (weightKg - 45) * 0.33 - (heightCm - 165) * 0.05;
  let hip = 34.2 + (weightKg - 45) * 0.34 - (heightCm - 165) * 0.04;

  const shapeAdj = (shape: BodyShape, fuller: number, narrower: number) =>
    shape === 'fuller' ? fuller : shape === 'narrower' ? narrower : 0;

  bust += shapeAdj(chestShape, 2.0, -1.6);
  waist += shapeAdj(stomachShape, 2.0, -1.5);
  hip += shapeAdj(hipsShape, 2.0, -1.6);

  return {
    bust: Number(Math.max(26, Math.min(58, bust)).toFixed(1)),
    waist: Number(Math.max(21, Math.min(52, waist)).toFixed(1)),
    hip: Number(Math.max(30, Math.min(62, hip)).toFixed(1)),
  };
}

function describeDelta(deltaIn: number, fitPreference: FitPreference): {
  status: string;
  tone: 'good' | 'snug' | 'relaxed';
} {
  const ideal =
    fitPreference === 'close' ? -0.3 : fitPreference === 'relaxed' ? 2.2 : 0.9;
  const diff = deltaIn - ideal;
  if (diff < -1.5) return {status: 'May feel snug', tone: 'snug'};
  if (diff > 2.8) return {status: 'Extra roomy drape', tone: 'relaxed'};
  return {status: 'Right for the fit it was cut for', tone: 'good'};
}

export function recommendSizeFromChart({
  chart,
  availableSizes,
  heightCm,
  weightKg,
  chestShape,
  stomachShape,
  hipsShape,
  fitPreference,
}: {
  chart: ParsedSizeChart | null;
  availableSizes: string[];
  heightCm: number;
  weightKg: number;
  chestShape: BodyShape;
  stomachShape: BodyShape;
  hipsShape: BodyShape;
  fitPreference: FitPreference;
}): SizeRecommendationResult {
  const body = estimateBodyInches({
    heightCm,
    weightKg,
    chestShape,
    stomachShape,
    hipsShape,
  });

  // Desired ease on top of body measurements (garment dimension target)
  const targetEase =
    fitPreference === 'close' ? -0.3 : fitPreference === 'relaxed' ? 2.4 : 1.0;

  // Build candidate rows: prefer real product HTML chart; fall back to standard table mapped to availableSizes
  const safeAvailable = availableSizes.length ? availableSizes : ['S', 'M', 'L'];

  let candidates: ParsedSizeChartRow[] = [];
  let usedChart = false;

  if (chart && chart.rows.length > 0) {
    // Keep rows that have at least one body circumference measurement
    const usableRows = chart.rows.filter(
      (r) =>
        r.inches.bust !== undefined ||
        r.inches.waist !== undefined ||
        r.inches.hip !== undefined,
    );
    if (usableRows.length > 0) {
      candidates = usableRows;
      usedChart = true;
    }
  }

  if (!candidates.length) {
    candidates = safeAvailable.map((sz) => {
      const norm = normalizeSizeToken(sz);
      const std = STANDARD_CHART_IN[norm] || STANDARD_CHART_IN.M;
      return {
        size: sz,
        normalizedSize: norm,
        cells: {
          Bust: `${std.bust.toFixed(1)}"`,
          Waist: `${std.waist.toFixed(1)}"`,
          Hip: `${std.hip.toFixed(1)}"`,
        },
        inches: {bust: std.bust, waist: std.waist, hip: std.hip},
      };
    });
  }

  // Filter to rows that exist in availableSizes if there's overlap
  const matchingAvailableRows = candidates.filter((row) =>
    safeAvailable.some(
      (sz) =>
        sz.trim().toLowerCase() === row.size.trim().toLowerCase() ||
        normalizeSizeToken(sz) === row.normalizedSize,
    ),
  );
  const scoredPool = matchingAvailableRows.length
    ? matchingAvailableRows
    : candidates;

  let bestRow = scoredPool[0];
  let bestPenalty = Infinity;

  for (const row of scoredPool) {
    let penalty = 0;
    let counted = 0;

    const addPenalty = (
      garmentVal: number | undefined,
      bodyVal: number,
      weight: number,
    ) => {
      if (garmentVal === undefined) return;
      const target = bodyVal + targetEase;
      const diff = garmentVal - target; // negative = too tight
      // Penalize too-tight garments slightly harder so shoppers aren't squeezed
      const p = diff < 0 ? Math.abs(diff) * 1.45 * weight : Math.abs(diff) * weight;
      penalty += p;
      counted += weight;
    };

    addPenalty(row.inches.bust, body.bust, 1.2);
    addPenalty(row.inches.waist, body.waist, 1.1);
    addPenalty(row.inches.hip, body.hip, 1.0);

    const avgPenalty = counted > 0 ? penalty / counted : 999;
    if (avgPenalty < bestPenalty) {
      bestPenalty = avgPenalty;
      bestRow = row;
    }
  }

  const recommendedSize = matchAvailableSize(bestRow.size, safeAvailable);

  const areas: AreaFitStatus[] = [];

  if (bestRow.inches.bust !== undefined) {
    const delta = Number((bestRow.inches.bust - body.bust).toFixed(1));
    const desc = describeDelta(delta, fitPreference);
    areas.push({
      key: 'bust',
      label: 'Chest / Bust',
      status: desc.status,
      tone: desc.tone,
      deltaIn: delta,
    });
  }
  if (bestRow.inches.waist !== undefined) {
    const delta = Number((bestRow.inches.waist - body.waist).toFixed(1));
    const desc = describeDelta(delta, fitPreference);
    areas.push({
      key: 'waist',
      label: 'Waist',
      status: desc.status,
      tone: desc.tone,
      deltaIn: delta,
    });
  }
  if (bestRow.inches.hip !== undefined) {
    const delta = Number((bestRow.inches.hip - body.hip).toFixed(1));
    const desc = describeDelta(delta, fitPreference);
    areas.push({
      key: 'hip',
      label: 'Hips',
      status: desc.status,
      tone: desc.tone,
      deltaIn: delta,
    });
  }
  if (bestRow.inches.length !== undefined) {
    const heightNote =
      heightCm >= 175
        ? 'Hits slightly higher on taller frames'
        : heightCm <= 158
        ? 'Hits slightly longer on petite frames'
        : 'Balanced cut for your height';
    areas.push({
      key: 'length',
      label: 'Length',
      status: `${bestRow.inches.length}" · ${heightNote}`,
      tone: 'info',
      deltaIn: null,
    });
  }

  // Primary gauge indicator based on first available circumference measure
  const primaryArea =
    areas.find((a) => a.key === 'bust') ||
    areas.find((a) => a.key === 'waist') ||
    areas.find((a) => a.key === 'hip');

  const rawDelta = primaryArea?.deltaIn ?? 0.9;
  // Map delta -3" (snug) -> 10%, +1" (just right) -> 50%, +5" (relaxed) -> 90%
  const clampedPct = Math.max(
    8,
    Math.min(92, Math.round(50 + (rawDelta - targetEase) * 10)),
  );

  const primaryGaugeLabel =
    clampedPct < 34 ? 'Snug' : clampedPct > 66 ? 'Roomy' : 'Just right';

  const summaryText = usedChart
    ? `Matched to this product's exact garment chart (${recommendedSize}) for your height, weight, and ${fitPreference.replace('-', ' ')} fit preference.`
    : `Estimated from standard CRUSH sizing (${recommendedSize}) using your height, weight, and fit preference.`;

  return {
    recommendedSize,
    chartRow: bestRow,
    usedChart,
    estimatedBodyIn: body,
    areas,
    primaryGaugePct: clampedPct,
    primaryGaugeLabel,
    primaryGaugeTitle: primaryArea?.label || 'Fit Balance',
    summaryText,
  };
}

export function formatMeasurementCell(
  raw: string,
  sourceUnit: 'in' | 'cm',
  displayUnit: 'in' | 'cm',
): string {
  const parsed = parseNumericMeasurement(raw);
  if (!parsed) return raw;
  // If cell already shows both units like 33.9" (86 cm), keep as is
  if (raw.includes('(') && raw.includes(')')) return raw;

  const actualUnit = parsed.explicitUnit || sourceUnit;
  if (actualUnit === displayUnit) {
    return displayUnit === 'in'
      ? `${raw.replace(/"/g, '').trim()}"`
      : `${raw.replace(/cm/gi, '').trim()} cm`;
  }
  if (actualUnit === 'in' && displayUnit === 'cm') {
    return `${Math.round(parsed.value * 2.54)} cm`;
  }
  return `${(parsed.value / 2.54).toFixed(1)}"`;
}
