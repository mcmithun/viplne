import type { Anchor } from "../../src/schema/anchor";
import type { WhisperSegment, WhisperTranscript } from "./whisper";

interface IndexedWord {
  segId: number;
  norm: string;
  raw: string;
  start: number;
  end: number;
}

export function normalizeWord(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

export function tokenizePhrase(phrase: string): string[] {
  return phrase
    .split(/\s+/)
    .map(normalizeWord)
    .filter(Boolean);
}

function flattenSegmentWords(segments: WhisperSegment[]): IndexedWord[] {
  const out: IndexedWord[] = [];
  for (const seg of segments) {
    if (seg.words && seg.words.length > 0) {
      for (const w of seg.words) {
        const norm = normalizeWord(w.word);
        if (!norm) continue;
        out.push({
          segId: seg.id,
          norm,
          raw: w.word.trim(),
          start: w.start,
          end: w.end,
        });
      }
    } else {
      const toks = tokenizePhrase(seg.text);
      const step = toks.length > 0 ? (seg.end - seg.start) / toks.length : 0;
      toks.forEach((tok, idx) => {
        out.push({
          segId: seg.id,
          norm: tok,
          raw: tok,
          start: seg.start + idx * step,
          end: seg.start + (idx + 1) * step,
        });
      });
    }
  }
  return out;
}

interface MatchCandidate {
  segId: number;
  start: number;
  end: number;
  snippet: string;
}

function findPhraseMatches(
  words: IndexedWord[],
  tokens: string[],
): MatchCandidate[] {
  const matches: MatchCandidate[] = [];
  if (tokens.length === 0) return matches;

  for (let i = 0; i <= words.length - tokens.length; i++) {
    let ok = true;
    for (let j = 0; j < tokens.length; j++) {
      if (words[i + j].norm !== tokens[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      const startWord = words[i];
      const endWord = words[i + tokens.length - 1];
      const ctxStart = Math.max(0, i - 2);
      const ctxEnd = Math.min(words.length, i + tokens.length + 2);
      matches.push({
        segId: startWord.segId,
        start: startWord.start,
        end: endWord.end,
        snippet: words
          .slice(ctxStart, ctxEnd)
          .map((w) => w.raw)
          .join(" "),
      });
    }
  }
  return matches;
}

function suggestClosestSegments(
  segments: WhisperSegment[],
  tokens: string[],
): string[] {
  const tokenSet = new Set(tokens);
  const scored = segments.map((seg) => {
    const segTokens = tokenizePhrase(seg.text);
    let overlap = 0;
    for (const t of segTokens) {
      if (tokenSet.has(t)) overlap++;
    }
    return { seg, score: overlap };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => `seg ${s.seg.id}: "${s.seg.text.trim()}"`);
}

export function resolveAnchorSec(
  anchor: Anchor,
  transcript: WhisperTranscript,
  contextLabel = "anchor",
): number {
  if ("t" in anchor) {
    return anchor.t;
  }

  const edge = anchor.edge ?? "start";
  const offset = anchor.offset ?? 0;

  if (!anchor.phrase) {
    const seg = transcript.segments.find((s) => s.id === anchor.seg);
    if (!seg) {
      throw new Error(
        `[${contextLabel}] Segment ${anchor.seg} not found in transcript.`,
      );
    }
    const base = edge === "end" ? seg.end : seg.start;
    return Math.max(0, base + offset);
  }

  const tokens = tokenizePhrase(anchor.phrase);
  if (tokens.length === 0) {
    throw new Error(`[${contextLabel}] Anchor phrase "${anchor.phrase}" normalized to empty.`);
  }

  let searchSegments = transcript.segments;
  if (anchor.seg !== undefined) {
    const idx = transcript.segments.findIndex((s) => s.id === anchor.seg);
    if (idx === -1) {
      throw new Error(`[${contextLabel}] Segment ${anchor.seg} not found in transcript.`);
    }
    searchSegments = transcript.segments.slice(
      Math.max(0, idx - 2),
      Math.min(transcript.segments.length, idx + 3),
    );
  }

  const matches = findPhraseMatches(flattenSegmentWords(searchSegments), tokens);

  if (matches.length === 0) {
    const suggestions = suggestClosestSegments(transcript.segments, tokens);
    const hint =
      suggestions.length > 0
        ? ` Closest segments:\n  - ${suggestions.join("\n  - ")}`
        : "";
    throw new Error(
      `[${contextLabel}] Phrase "${anchor.phrase}" not found${anchor.seg !== undefined ? ` near seg ${anchor.seg}` : ""}.${hint}`,
    );
  }

  if (matches.length > 1 && anchor.occurrence === undefined) {
    const list = matches
      .map((m, idx) => `  ${idx + 1}) seg ${m.segId} @ ${m.start.toFixed(2)}s: "...${m.snippet}..."`)
      .join("\n");
    throw new Error(
      `[${contextLabel}] Phrase "${anchor.phrase}" matched ${matches.length} times. Specify \`seg\` or \`occurrence\` (1..${matches.length}):\n${list}`,
    );
  }

  const picked =
    anchor.occurrence !== undefined ? matches[anchor.occurrence - 1] : matches[0];

  if (!picked) {
    throw new Error(
      `[${contextLabel}] occurrence=${anchor.occurrence} out of range for phrase "${anchor.phrase}".`,
    );
  }

  const base = edge === "end" ? picked.end : picked.start;
  return Math.max(0, base + offset);
}
