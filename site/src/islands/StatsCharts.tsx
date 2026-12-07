/** @jsxImportSource solid-js */
import { onMount, onCleanup, createMemo, createSignal, For, Show } from 'solid-js';
import * as echarts from 'echarts';
import type { BrowserPaper } from './PaperBrowser';
import { ENV_ORDER } from '../lib/site';
import { normalizePublisher } from '../lib/venues';

interface Props {
  papers: BrowserPaper[];
  basePath: string;
}

function isDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

// Restrained chart-specific palettes for light and dark themes.
function paperColors() {
  return isDark()
    ? {
        bg: 'transparent',
        text: '#e9e6df',
        muted: '#a39e92',
        faint: 'rgba(255,255,255,0.04)',
        bar: '#6b8cf0',                 // accent dark
        barAlt: '#9ab0d4',
        line: '#8aa5e8',
        envColors: {
          Web: '#6b8cf0',
          Mobile: '#d49363',
          Desktop: '#7fb39a',
          'General GUI': '#c79bd0',
        } as Record<string, string>,
        trendColors: {
          Web: '#42558e',
          Mobile: '#7b5941',
          Desktop: '#4d6b5f',
          'General GUI': '#745d7d',
        } as Record<string, string>,
        donut: ['#6b8cf0', '#7fb39a', '#d49363', '#c79bd0'],
        cardBorder: 'rgba(233,230,223,0.08)',
        tooltipBg: '#1a1f29',
        tooltipBorder: 'rgba(255,255,255,0.08)',
      }
    : {
        bg: 'transparent',
        text: '#33312a',
        muted: '#8a8472',
        faint: 'rgba(0,0,0,0.04)',
        bar: '#3057c4',
        barAlt: '#7388be',
        line: '#3057c4',
        envColors: {
          Web: '#3057c4',
          Mobile: '#a6622b',
          Desktop: '#3f7a55',
          'General GUI': '#8a527e',
        } as Record<string, string>,
        trendColors: {
          Web: '#6c85cc',
          Mobile: '#be8c61',
          Desktop: '#769d7e',
          'General GUI': '#ab819b',
        } as Record<string, string>,
        donut: ['#3057c4', '#3f7a55', '#a6622b', '#8a527e'],
        cardBorder: 'rgba(35,33,28,0.08)',
        tooltipBg: '#fbf6ec',
        tooltipBorder: 'rgba(35,33,28,0.12)',
      };
}

const KEYWORD_BAR_COUNT = 12;
const KEYWORD_CHIP_COUNT = 40;

const SHARED_TEXT = {
  fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Inter, sans-serif',
};

function tooltipBase(c: ReturnType<typeof paperColors>) {
  return {
    backgroundColor: c.tooltipBg,
    borderColor: c.tooltipBorder,
    borderWidth: 1,
    padding: [8, 12],
    textStyle: {
      color: c.text,
      fontSize: 12,
      ...SHARED_TEXT,
    },
    extraCssText: 'box-shadow: 0 4px 14px rgba(0,0,0,0.06); border-radius: 6px;',
  };
}

function quarterKey(iso: string): string {
  const [y, m] = iso.split('-');
  const q = Math.floor((parseInt(m, 10) - 1) / 3) + 1;
  return `${y} Q${q}`;
}

function buildQuarterly(papers: BrowserPaper[]) {
  const envs = [...ENV_ORDER];
  const buckets = new Map<string, Record<string, number>>();
  for (const p of papers) {
    if (!p.dateISO || p.year < 2000) continue;
    const k = quarterKey(p.dateISO);
    if (!buckets.has(k)) {
      const init: Record<string, number> = { Total: 0 };
      for (const e of envs) init[e] = 0;
      buckets.set(k, init);
    }
    const row = buckets.get(k)!;
    row.Total += 1;
    for (const e of p.envs) {
      if (e in row) row[e] += 1;
    }
  }
  const keys = Array.from(buckets.keys()).sort();
  return { keys, envs, buckets };
}

export default function StatsCharts(props: Props) {
  let trendEl!: HTMLDivElement;
  let envEl!: HTMLDivElement;
  let instEl!: HTMLDivElement;
  let authorEl!: HTMLDivElement;
  let pubEl!: HTMLDivElement;
  const charts: echarts.ECharts[] = [];

  const [, setTick] = createSignal(0);

  // Keywords are ranked once from props and drawn as HTML, not canvas:
  // the first KEYWORD_BAR_COUNT get one bar row each, the next
  // KEYWORD_CHIP_COUNT are listed as chips.
  const rankedKeywords = createMemo(() => {
    const counter = new Map<string, number>();
    for (const p of props.papers) for (const k of p.keywords) counter.set(k, (counter.get(k) ?? 0) + 1);
    return Array.from(counter.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([k, v]) => ({ k, v }));
  });
  const barKeywords = () => rankedKeywords().slice(0, KEYWORD_BAR_COUNT);
  const chipKeywords = () => rankedKeywords().slice(KEYWORD_BAR_COUNT, KEYWORD_BAR_COUNT + KEYWORD_CHIP_COUNT);

  function build() {
    for (const c of charts) c.dispose();
    charts.length = 0;
    const c = paperColors();

    // === 1. Quarterly trend — clean stacked area, no rainbow ===
    const { keys, envs, buckets } = buildQuarterly(props.papers);
    const trend = echarts.init(trendEl, null, { renderer: 'canvas' });
    trend.setOption({
      backgroundColor: c.bg,
      color: envs.map((env) => c.trendColors[env]),
      textStyle: SHARED_TEXT,
      tooltip: {
        ...tooltipBase(c),
        trigger: 'axis',
        axisPointer: { type: 'line', lineStyle: { color: c.muted, type: 'dashed' } },
      },
      legend: {
        data: envs,
        textStyle: { color: c.muted, fontSize: 11, ...SHARED_TEXT },
        top: 4,
        right: 12,
        icon: 'roundRect',
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 14,
      },
      grid: { left: 36, right: 16, top: 36, bottom: 48, containLabel: true },
      xAxis: {
        type: 'category', data: keys, boundaryGap: false,
        axisLabel: { color: c.muted, fontSize: 10, ...SHARED_TEXT, rotate: 45, margin: 12 },
        axisLine: { lineStyle: { color: c.faint } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: c.muted, fontSize: 10, ...SHARED_TEXT },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: c.faint, type: 'solid' } },
      },
      series: envs.map((name) => ({
        name, type: 'line' as const, stack: 'env',
        smooth: 0.5, symbol: 'none' as const,
        itemStyle: { color: c.trendColors[name] },
        lineStyle: { width: 0, color: c.trendColors[name] },
        // Use the final composited color directly so the legend swatch and area match.
        areaStyle: { color: c.trendColors[name], opacity: 1 },
        emphasis: { focus: 'series' as const },
        data: keys.map((k) => buckets.get(k)![name]),
      })),
    });
    charts.push(trend);

    // === 3. Environment donut — minimal, no inline labels, no legend marker noise ===
    const envCounter = new Map<string, number>();
    for (const p of props.papers) for (const e of p.envs) envCounter.set(e, (envCounter.get(e) ?? 0) + 1);
    const envChart = echarts.init(envEl, null, { renderer: 'canvas' });
    const envEntries = ENV_ORDER
      .map((env) => [env, envCounter.get(env) ?? 0] as const)
      .filter(([, count]) => count > 0);
    envChart.setOption({
      backgroundColor: c.bg,
      textStyle: SHARED_TEXT,
      tooltip: {
        ...tooltipBase(c),
        formatter: (p: any) => `<span style="font-weight:600">${p.name}</span><br/><span style="color:${c.muted}">${p.value} papers (${p.percent}%)</span>`,
      },
      legend: {
        bottom: 6, left: 'center',
        textStyle: { color: c.muted, fontSize: 11, ...SHARED_TEXT },
        icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 16,
      },
      series: [{
        type: 'pie', radius: ['54%', '78%'], center: ['50%', '46%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderColor: isDark() ? '#161a21' : '#fbf6ec',
          borderWidth: 4,
        },
        label: {
          show: true,
          formatter: (p: any) => `{n|${p.name}}\n{v|${p.value}}`,
          rich: {
            n: { color: c.text, fontSize: 12, fontWeight: 600, ...SHARED_TEXT, lineHeight: 18 },
            v: { color: c.muted, fontSize: 11, ...SHARED_TEXT },
          },
          alignTo: 'edge', edgeDistance: 6,
        },
        labelLine: { lineStyle: { color: c.muted, width: 1 }, length: 10, length2: 10 },
        data: envEntries.map(([k, v], i) => ({
          name: k, value: v,
          itemStyle: { color: c.envColors[k] ?? c.donut[i % c.donut.length] },
        })),
      }],
    });
    envChart.on('click', (params: any) => {
      window.location.href = `${props.basePath}/papers?env=${encodeURIComponent(params.name)}`;
    });
    charts.push(envChart);

    // === 4. Top institutions — single accent hue, count labels at end of bars ===
    // "Unknown" is the placeholder for a paper whose affiliation no source
    // specifies; it is not an institution, so it must not rank alongside them.
    const instCounter = new Map<string, number>();
    for (const p of props.papers) {
      for (const i of p.institutions) {
        if (i === 'Unknown') continue;
        instCounter.set(i, (instCounter.get(i) ?? 0) + 1);
      }
    }
    const topInst = Array.from(instCounter.entries()).sort((a, b) => b[1] - a[1]).slice(0, 25).reverse();
    const instChart = echarts.init(instEl, null, { renderer: 'canvas' });
    instChart.setOption({
      backgroundColor: c.bg,
      textStyle: SHARED_TEXT,
      tooltip: {
        ...tooltipBase(c),
        formatter: (p: any) => `<span style="font-weight:600">${p.name}</span><br/><span style="color:${c.muted}">${p.value} papers</span>`,
      },
      grid: { left: 4, right: 36, top: 4, bottom: 8, containLabel: true },
      xAxis: { type: 'value', show: false },
      yAxis: {
        type: 'category', data: topInst.map(([k]) => k),
        axisLabel: { color: c.text, fontSize: 11, ...SHARED_TEXT, margin: 12 },
        axisLine: { show: false }, axisTick: { show: false },
      },
      series: [{
        type: 'bar', data: topInst.map(([, v]) => v),
        barWidth: '60%',
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: c.bar + (isDark() ? '88' : '40') },
              { offset: 1, color: c.bar },
            ],
          },
          borderRadius: [0, 3, 3, 0],
        },
        label: {
          show: true, position: 'right',
          color: c.muted, fontSize: 10, ...SHARED_TEXT, distance: 6,
        },
        emphasis: { itemStyle: { color: c.bar } },
      }],
    });
    instChart.on('click', (params: any) => {
      window.location.href = `${props.basePath}/papers?inst=${encodeURIComponent(params.name)}`;
    });
    charts.push(instChart);

    // === 5. Top authors ===
    const aCounter = new Map<string, number>();
    for (const p of props.papers) for (const a of p.authors) aCounter.set(a, (aCounter.get(a) ?? 0) + 1);
    const topA = Array.from(aCounter.entries()).sort((a, b) => b[1] - a[1]).slice(0, 25).reverse();
    const aChart = echarts.init(authorEl, null, { renderer: 'canvas' });
    aChart.setOption({
      backgroundColor: c.bg,
      textStyle: SHARED_TEXT,
      tooltip: {
        ...tooltipBase(c),
        formatter: (p: any) => `<span style="font-weight:600">${p.name}</span><br/><span style="color:${c.muted}">${p.value} papers</span>`,
      },
      grid: { left: 4, right: 36, top: 4, bottom: 8, containLabel: true },
      xAxis: { type: 'value', show: false },
      yAxis: {
        type: 'category', data: topA.map(([k]) => k),
        axisLabel: { color: c.text, fontSize: 11, ...SHARED_TEXT, margin: 12 },
        axisLine: { show: false }, axisTick: { show: false },
      },
      series: [{
        type: 'bar', data: topA.map(([, v]) => v),
        barWidth: '60%',
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: c.bar + (isDark() ? '88' : '40') },
              { offset: 1, color: c.bar },
            ],
          },
          borderRadius: [0, 3, 3, 0],
        },
        label: {
          show: true, position: 'right',
          color: c.muted, fontSize: 10, ...SHARED_TEXT, distance: 6,
        },
      }],
    });
    aChart.on('click', (params: any) => {
      window.location.href = `${props.basePath}/papers?author=${encodeURIComponent(params.name)}`;
    });
    charts.push(aChart);

    // === 6. Publication venues ===
    // Use the maintained venues list to normalize — anything unknown
    // (workshops, sub-tracks, bespoke venues) keeps its own bucket
    // rather than getting accidentally collapsed by a generic regex.
    const pCounter = new Map<string, number>();
    for (const p of props.papers) {
      const v = normalizePublisher(p.publisher);
      if (!v || /^arxiv$/i.test(v)) continue;
      pCounter.set(v, (pCounter.get(v) ?? 0) + 1);
    }
    const topP = Array.from(pCounter.entries()).sort((a, b) => b[1] - a[1]).slice(0, 15).reverse();
    const pChart = echarts.init(pubEl, null, { renderer: 'canvas' });
    pChart.setOption({
      backgroundColor: c.bg,
      textStyle: SHARED_TEXT,
      tooltip: {
        ...tooltipBase(c),
        formatter: (p: any) => `<span style="font-weight:600">${p.name}</span><br/><span style="color:${c.muted}">${p.value} papers</span>`,
      },
      grid: { left: 4, right: 36, top: 4, bottom: 8, containLabel: true },
      xAxis: { type: 'value', show: false },
      yAxis: {
        type: 'category', data: topP.map(([k]) => k),
        axisLabel: { color: c.text, fontSize: 11, ...SHARED_TEXT, margin: 12 },
        axisLine: { show: false }, axisTick: { show: false },
      },
      series: [{
        type: 'bar', data: topP.map(([, v]) => v),
        barWidth: '60%',
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: c.bar + (isDark() ? '88' : '40') },
              { offset: 1, color: c.bar },
            ],
          },
          borderRadius: [0, 3, 3, 0],
        },
        label: {
          show: true, position: 'right',
          color: c.muted, fontSize: 10, ...SHARED_TEXT, distance: 6,
        },
      }],
    });
    charts.push(pChart);
  }

  function resizeAll() { for (const c of charts) c.resize(); }

  onMount(() => {
    build();
    const ro = new ResizeObserver(() => resizeAll());
    [trendEl, envEl, instEl, authorEl, pubEl].forEach((el) => ro.observe(el));
    const mo = new MutationObserver(() => { build(); setTick((x) => x + 1); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    onCleanup(() => { ro.disconnect(); mo.disconnect(); for (const c of charts) c.dispose(); });
  });

  return (
    <div class="space-y-14 min-w-0">
      <section class="min-w-0">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-1">
          <h2 class="text-base font-semibold text-ink-700 dark:text-ink-50">Quarterly publication trend</h2>
          <span class="text-xs text-ink-400 dark:text-ink-300">stacked by environment</span>
        </div>
        <p class="text-xs text-ink-400 dark:text-ink-300 mb-4">Number of papers added to the list per calendar quarter, from the earliest preprint date.</p>
        <div ref={(el) => (trendEl = el)} class="w-full min-w-0 h-[340px]"></div>
      </section>

      <section class="min-w-0">
        <div class="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-12">
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-ink-700 dark:text-ink-50 mb-1">Environment split</h2>
            <p class="text-xs text-ink-400 dark:text-ink-300 mb-4">Click a slice to filter the browse.</p>
            <div ref={(el) => (envEl = el)} class="w-full min-w-0 h-[360px]"></div>
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-ink-700 dark:text-ink-50 mb-1">Top keywords</h2>
            <p class="text-xs text-ink-400 dark:text-ink-300 mb-4">
              Papers tagged with each keyword; a paper can carry several. Click a row to filter.
            </p>
            <KeywordBars items={barKeywords()} paperCount={props.papers.length} basePath={props.basePath} />
          </div>
        </div>
        <Show when={chipKeywords().length > 0}>
          <div class="mt-10">
            <h3 class="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-ink-300 mb-3">
              Next {chipKeywords().length} keywords
            </h3>
            <KeywordChips items={chipKeywords()} basePath={props.basePath} />
          </div>
        </Show>
      </section>

      <section class="grid min-w-0 lg:grid-cols-2 gap-12">
        <div class="min-w-0">
          <h2 class="text-base font-semibold text-ink-700 dark:text-ink-50 mb-1">Top 25 institutions</h2>
          <p class="text-xs text-ink-400 dark:text-ink-300 mb-4">Papers without a known affiliation are excluded. Click a name to filter.</p>
          <div ref={(el) => (instEl = el)} class="w-full min-w-0 h-[560px]"></div>
        </div>
        <div class="min-w-0">
          <h2 class="text-base font-semibold text-ink-700 dark:text-ink-50 mb-1">Top 25 authors</h2>
          <p class="text-xs text-ink-400 dark:text-ink-300 mb-4">Click a name to filter.</p>
          <div ref={(el) => (authorEl = el)} class="w-full min-w-0 h-[560px]"></div>
        </div>
      </section>

      <section class="min-w-0">
        <h2 class="text-base font-semibold text-ink-700 dark:text-ink-50 mb-1">Publication venues</h2>
        <p class="text-xs text-ink-400 dark:text-ink-300 mb-4">Top 15 venues, excluding arXiv-only entries.</p>
        <div ref={(el) => (pubEl = el)} class="w-full min-w-0 h-[400px]"></div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// KeywordBars — one row per keyword: name, bar, count. Bar length is
// relative to the most frequent keyword. Each row is a link to the
// papers page filtered by that keyword.
// ─────────────────────────────────────────────────────────────────
function KeywordBars(props: { items: Array<{ k: string; v: number }>; paperCount: number; basePath: string }) {
  const max = () => Math.max(1, ...props.items.map((x) => x.v));
  const share = (v: number) => (props.paperCount ? Math.round((v / props.paperCount) * 100) : 0);
  return (
    <ol class="space-y-0.5">
      <For each={props.items}>
        {(item) => (
          <li>
            <a
              class="group grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_2.25rem] sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_2.25rem] items-center gap-3 -mx-2 px-2 py-[5px] rounded-md hover:bg-paper-200/60 dark:hover:bg-ink-700/40 transition-colors"
              href={`${props.basePath}/papers?key=${encodeURIComponent(item.k)}`}
              title={`${item.k}: ${item.v} of ${props.paperCount} papers (${share(item.v)}%)`}
            >
              <span class="truncate text-[13px] text-ink-700 dark:text-ink-50 group-hover:text-accent dark:group-hover:text-accent-dark">
                {item.k}
              </span>
              <span class="block h-2.5 rounded-sm bg-paper-200/70 dark:bg-ink-700/40" aria-hidden="true">
                <span
                  class="block h-full rounded-sm bg-accent/85 dark:bg-accent-dark/85 group-hover:bg-accent dark:group-hover:bg-accent-dark"
                  style={{ width: `${Math.max(1.5, (item.v / max()) * 100)}%` }}
                ></span>
              </span>
              <span class="text-right text-xs tabular-nums text-ink-400 dark:text-ink-300">{item.v}</span>
            </a>
          </li>
        )}
      </For>
    </ol>
  );
}

// ─────────────────────────────────────────────────────────────────
// KeywordChips — the keywords ranked just below the bar list, as
// uniform chips in rank order, each with its paper count.
// ─────────────────────────────────────────────────────────────────
function KeywordChips(props: { items: Array<{ k: string; v: number }>; basePath: string }) {
  return (
    <div class="flex flex-wrap gap-2">
      <For each={props.items}>
        {(item) => (
          <a
            class="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-full text-[13px] bg-paper-200/60 dark:bg-ink-700/40 hover:bg-paper-200 dark:hover:bg-ink-700/70 border border-paper-300/60 dark:border-ink-600/60 text-ink-700 dark:text-ink-50 transition-colors"
            href={`${props.basePath}/papers?key=${encodeURIComponent(item.k)}`}
          >
            <span>{item.k}</span>
            <span class="text-[11px] text-ink-400 dark:text-ink-300 tabular-nums">{item.v}</span>
          </a>
        )}
      </For>
    </div>
  );
}
