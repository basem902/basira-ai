/**
 * Basira AI - Report Section Template
 * قالب اقسام التقارير العام
 *
 * قالب مرن يدعم انواع مختلفة من اقسام التقارير
 * يتعامل مع: الرسوم البيانية، الجداول، النقاط المرقمة، النصوص
 */

import type { GeneratedInsightSection } from '@/types/insights';

// ============================================================================
// انواع الاقسام — Section Types
// ============================================================================

/** نوع محتوى القسم */
export type SectionContentType =
  | 'text'
  | 'bullet_list'
  | 'numbered_list'
  | 'table'
  | 'chart_placeholder'
  | 'key_value'
  | 'mixed';

/** صف في جدول */
export interface TableRow {
  cells: string[];
}

/** بيانات جدول */
export interface TableData {
  headers: string[];
  rows: TableRow[];
  caption?: string;
}

/** بيانات رسم بياني (placeholder) */
export interface ChartPlaceholder {
  /** نوع الرسم البياني */
  chart_type: 'line' | 'bar' | 'pie' | 'area' | 'scatter';
  /** عنوان الرسم */
  title: string;
  /** وصف البيانات */
  description: string;
  /** مفتاح بيانات الرسم (يربط بالبيانات الفعلية) */
  data_key: string;
}

/** زوج مفتاح-قيمة */
export interface KeyValuePair {
  key: string;
  value: string;
  highlight?: boolean;
}

// ============================================================================
// مدخلات القسم العام — Generic Section Input
// ============================================================================

/** مدخلات قسم نصي */
export interface TextSectionInput {
  type: 'text';
  title: string;
  paragraphs: string[];
  sort_order: number;
}

/** مدخلات قسم قائمة نقاط */
export interface BulletListSectionInput {
  type: 'bullet_list';
  title: string;
  intro?: string;
  items: string[];
  sort_order: number;
}

/** مدخلات قسم قائمة مرقمة */
export interface NumberedListSectionInput {
  type: 'numbered_list';
  title: string;
  intro?: string;
  items: string[];
  sort_order: number;
}

/** مدخلات قسم جدول */
export interface TableSectionInput {
  type: 'table';
  title: string;
  intro?: string;
  table: TableData;
  sort_order: number;
}

/** مدخلات قسم رسم بياني */
export interface ChartSectionInput {
  type: 'chart_placeholder';
  title: string;
  chart: ChartPlaceholder;
  description?: string;
  sort_order: number;
}

/** مدخلات قسم ازواج مفتاح-قيمة */
export interface KeyValueSectionInput {
  type: 'key_value';
  title: string;
  intro?: string;
  pairs: KeyValuePair[];
  sort_order: number;
}

/** مدخلات قسم مختلط */
export interface MixedSectionInput {
  type: 'mixed';
  title: string;
  blocks: MixedBlock[];
  sort_order: number;
}

/** كتلة مختلطة */
export type MixedBlock =
  | { kind: 'text'; content: string }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'numbered'; items: string[] }
  | { kind: 'table'; data: TableData }
  | { kind: 'chart'; data: ChartPlaceholder }
  | { kind: 'key_value'; pairs: KeyValuePair[] };

/** اي نوع من مدخلات الاقسام */
export type AnySectionInput =
  | TextSectionInput
  | BulletListSectionInput
  | NumberedListSectionInput
  | TableSectionInput
  | ChartSectionInput
  | KeyValueSectionInput
  | MixedSectionInput;

// ============================================================================
// عارضات الاقسام — Section Renderers
// ============================================================================

/** تحويل جدول الى نص */
function renderTable(table: TableData): string {
  const lines: string[] = [];

  if (table.caption) {
    lines.push(table.caption);
    lines.push('');
  }

  // العناوين
  const headerLine = table.headers.join(' | ');
  const separator = table.headers.map(() => '---').join(' | ');
  lines.push(`| ${headerLine} |`);
  lines.push(`| ${separator} |`);

  // الصفوف
  for (const row of table.rows) {
    lines.push(`| ${row.cells.join(' | ')} |`);
  }

  return lines.join('\n');
}

/** تحويل رسم بياني placeholder الى نص */
function renderChartPlaceholder(chart: ChartPlaceholder): string {
  const chartTypeLabels: Record<string, string> = {
    line: 'خطي',
    bar: 'اعمدة',
    pie: 'دائري',
    area: 'مساحي',
    scatter: 'نقطي',
  };

  const typeLabel = chartTypeLabels[chart.chart_type] ?? chart.chart_type;

  return [
    `[رسم بياني: ${chart.title}]`,
    `النوع: ${typeLabel}`,
    `الوصف: ${chart.description}`,
    `مفتاح البيانات: ${chart.data_key}`,
  ].join('\n');
}

/** تحويل ازواج مفتاح-قيمة الى نص */
function renderKeyValues(pairs: KeyValuePair[]): string {
  return pairs
    .map((p) => {
      const highlight = p.highlight ? ' *' : '';
      return `- ${p.key}: ${p.value}${highlight}`;
    })
    .join('\n');
}

/** عرض كتلة مختلطة */
function renderMixedBlock(block: MixedBlock): string {
  switch (block.kind) {
    case 'text':
      return block.content;
    case 'bullets':
      return block.items.map((item) => `- ${item}`).join('\n');
    case 'numbered':
      return block.items.map((item, i) => `${i + 1}. ${item}`).join('\n');
    case 'table':
      return renderTable(block.data);
    case 'chart':
      return renderChartPlaceholder(block.data);
    case 'key_value':
      return renderKeyValues(block.pairs);
  }
}

// ============================================================================
// الدالة الرئيسية — Main Section Renderer
// ============================================================================

/**
 * توليد قسم تقرير من مدخلات عامة
 *
 * @param input مدخلات القسم
 * @returns قسم مولد جاهز للعرض
 */
export function renderReportSection(
  input: AnySectionInput,
): GeneratedInsightSection {
  const key = `section_${input.sort_order}`;
  let content: string;

  switch (input.type) {
    case 'text':
      content = input.paragraphs.join('\n\n');
      break;

    case 'bullet_list': {
      const bullets = input.items.map((item) => `- ${item}`).join('\n');
      content = input.intro ? `${input.intro}\n\n${bullets}` : bullets;
      break;
    }

    case 'numbered_list': {
      const numbered = input.items
        .map((item, i) => `${i + 1}. ${item}`)
        .join('\n');
      content = input.intro ? `${input.intro}\n\n${numbered}` : numbered;
      break;
    }

    case 'table': {
      const tableStr = renderTable(input.table);
      content = input.intro ? `${input.intro}\n\n${tableStr}` : tableStr;
      break;
    }

    case 'chart_placeholder': {
      const chartStr = renderChartPlaceholder(input.chart);
      content = input.description
        ? `${input.description}\n\n${chartStr}`
        : chartStr;
      break;
    }

    case 'key_value': {
      const kvStr = renderKeyValues(input.pairs);
      content = input.intro ? `${input.intro}\n\n${kvStr}` : kvStr;
      break;
    }

    case 'mixed':
      content = input.blocks.map(renderMixedBlock).join('\n\n');
      break;
  }

  return {
    key,
    title: input.title,
    content,
    sort_order: input.sort_order,
  };
}

/**
 * توليد عدة اقسام دفعة واحدة
 */
export function renderReportSections(
  inputs: AnySectionInput[],
): GeneratedInsightSection[] {
  return inputs
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(renderReportSection);
}

// ============================================================================
// بناة مساعدة — Builder Helpers
// ============================================================================

/** بناء قسم نصي */
export function textSection(
  title: string,
  paragraphs: string[],
  sortOrder: number,
): TextSectionInput {
  return { type: 'text', title, paragraphs, sort_order: sortOrder };
}

/** بناء قسم قائمة نقاط */
export function bulletSection(
  title: string,
  items: string[],
  sortOrder: number,
  intro?: string,
): BulletListSectionInput {
  return { type: 'bullet_list', title, items, sort_order: sortOrder, intro };
}

/** بناء قسم جدول */
export function tableSection(
  title: string,
  headers: string[],
  rows: string[][],
  sortOrder: number,
  intro?: string,
): TableSectionInput {
  return {
    type: 'table',
    title,
    table: {
      headers,
      rows: rows.map((cells) => ({ cells })),
    },
    sort_order: sortOrder,
    intro,
  };
}

/** بناء قسم رسم بياني */
export function chartSection(
  title: string,
  chartType: ChartPlaceholder['chart_type'],
  description: string,
  dataKey: string,
  sortOrder: number,
): ChartSectionInput {
  return {
    type: 'chart_placeholder',
    title,
    chart: {
      chart_type: chartType,
      title,
      description,
      data_key: dataKey,
    },
    sort_order: sortOrder,
  };
}
