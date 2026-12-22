/**
 * 横動画の台本・画面・尺ルール検査（`video.tsx check/plan` と `review/server.ts` で共有）。
 */

export type LintIssue = {
  level: "error" | "warn";
  code: string;
  ch?: number;
  line?: number; // 1-based chapter line index
  message: string;
};

type LintPage = { text: string; start: number; end: number };
type LintLine = { who: string; text: string; start: number; end: number; pages?: LintPage[] };
type LintChapter = {
  index: number;
  title: string;
  start: number;
  end: number;
  scene?: { type?: string; heading?: string };
  lines: LintLine[];
};
export type LintTimeline = { total: number; chapters: LintChapter[] };

// 「お得」は表記の統一のため（「オトク」と書けば使ってよい・12/22）
const NG_WORDS = ["結論から", "仕様に載っていない", "最安", "必ず", "絶対", "お得"];
const PRICE_TOKEN_RE = /(?:(\d+)万\s*(\d[\d,]*)?|\d[\d,]*)円/g;

function hasUnroundedPrice(text: string): boolean {
  for (const m of text.matchAll(PRICE_TOKEN_RE)) {
    const raw = m[0].slice(0, -1).replace(/,/g, "");
    let yen = 0;
    if (raw.includes("万")) {
      const [man, rest] = raw.split("万");
      yen = Number(man) * 10000 + (rest ? Number(rest) : 0);
    } else {
      yen = Number(raw);
    }
    if (!Number.isFinite(yen) || yen < 1000) continue;
    const sig = String(yen).replace(/0+$/, "");
    if (sig.length > 2) return true;
  }
  return false;
}

export function lintTimeline(tl: LintTimeline): LintIssue[] {
  const issues: LintIssue[] = [];

  if (tl.total < 480) {
    issues.push({
      level: "warn",
      code: "short-duration",
      message: `動画尺が8分未満です（声 ${(tl.total / 60).toFixed(1)}分 / ${Math.round(tl.total)}秒）`,
    });
  }

  for (const ch of tl.chapters) {
    const heading = ch.scene?.heading ?? "";
    if (/[()（）]/.test(heading)) {
      issues.push({
        level: "warn",
        code: "heading-parens",
        ch: ch.index,
        message: `章${ch.index} 見出しに丸括弧「()」が含まれています: ${heading}`,
      });
    }

    let tsumugiStreak = 0;
    const isEndScreen = ch.scene?.type === "endScreen";
    if (isEndScreen && ch.end - ch.start > 20) {
      issues.push({
        level: "warn",
        code: "endscreen-long",
        ch: ch.index,
        message: `章${ch.index} 終了画面が20秒を超えています（${(ch.end - ch.start).toFixed(1)}秒）`,
      });
    }

    ch.lines.forEach((l, idx) => {
      const lineNo = idx + 1;
      if (l.who === "つむぎ") tsumugiStreak++;
      else tsumugiStreak = 0;

      if (tsumugiStreak >= 3) {
        issues.push({
          level: "warn",
          code: "tsumugi-streak",
          ch: ch.index,
          line: lineNo,
          message: `つむぎ連続発話 ${tsumugiStreak}行目（2行以内推奨）`,
        });
      }

      for (const ng of NG_WORDS) {
        if (l.text.includes(ng)) {
          issues.push({
            level: "error",
            code: "ng-word",
            ch: ch.index,
            line: lineNo,
            message: `NG表現「${ng}」を含みます`,
          });
        }
      }

      if (hasUnroundedPrice(l.text)) {
        issues.push({
          level: "warn",
          code: "unrounded-price",
          ch: ch.index,
          line: lineNo,
          message: `金額が上2桁に丸められていない可能性: 「${l.text}」`,
        });
      }

      if (isEndScreen && /[左右]/.test(l.text)) {
        issues.push({
          level: "error",
          code: "endscreen-pos",
          ch: ch.index,
          line: lineNo,
          message: `終了画面の台詞に位置表現（左/右）が含まれています`,
        });
      }

      const pages = l.pages ?? [];
      if (pages.length >= 2) {
        const lastLen = [...pages[pages.length - 1].text].length;
        if (lastLen <= 3) {
          issues.push({
            level: "warn",
            code: "trailing-short-page",
            ch: ch.index,
            line: lineNo,
            message: `最終字幕ページが${lastLen}文字だけ残っています（「${pages[pages.length - 1].text}」）`,
          });
        }
      }
      for (const p of pages) {
        const chars = [...p.text].length;
        if (chars > 48) {
          issues.push({
            level: "warn",
            code: "long-page",
            ch: ch.index,
            line: lineNo,
            message: `字幕ページが長めです（${chars}字 / 48字超）`,
          });
        }
        const cps = chars / Math.max(0.1, p.end - p.start);
        if (chars >= 8 && cps > 12) {
          issues.push({
            level: "warn",
            code: "fast-page",
            ch: ch.index,
            line: lineNo,
            message: `字幕が速すぎます（${cps.toFixed(1)}字/秒・12字超）`,
          });
        }
      }
    });
  }

  return issues;
}

export type CheckLogSummary = {
  durationSec?: number;
  sizeMb?: number;
  lufs?: number;
  tp?: number;
  lra?: number;
  endScreenStart?: string;
  endScreenEnd?: string;
};

export function parseCheckLog(text: string): CheckLogSummary | null {
  if (!text.trim()) return null;
  const out: CheckLogSummary = {};
  const dm = text.match(/長さ\s+([\d.]+)\s*秒.*?([\d.]+)\s*MB/);
  if (dm) {
    out.durationSec = Number(dm[1]);
    out.sizeMb = Number(dm[2]);
  }
  const vm = text.match(/音量\s+([-\d.]+)\s*LUFS・真のピーク\s+([-\d.]+)\s*dBTP・LRA\s+([-\d.]+)/);
  if (vm) {
    out.lufs = Number(vm[1]);
    out.tp = Number(vm[2]);
    out.lra = Number(vm[3]);
  }
  const em = text.match(/終了画面\s+(\d+:\d+)〜(\d+:\d+)/);
  if (em) {
    out.endScreenStart = em[1];
    out.endScreenEnd = em[2];
  }
  return Object.keys(out).length ? out : null;
}
