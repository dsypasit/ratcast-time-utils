import { Action, ActionPanel, Clipboard, Detail, Form, Grid, List, showHUD } from "@raycast/api";
import { useEffect, useMemo, useState } from "react";

// ---------- shared utils ----------
const pad = (n: number) => n.toString().padStart(2, "0");
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const toNum = (s: string) => (s.trim() === "" ? NaN : Number(s));

const fmtLocal = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}:${pad(d.getSeconds())}`;
const fmtUTC = (d: Date) =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(
    d.getUTCMinutes(),
  )}:${pad(d.getUTCSeconds())}`;

// ---------- NOW VIEW ----------
function NowView() {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  async function copyNow() {
    await Clipboard.copy(String(nowMs));
    await showHUD(`Copied epoch ms: ${nowMs}`);
  }

  return (
    <Detail
      markdown={`# Now\n\n**Epoch (ms):** ${nowMs}\n\n**Local:** ${fmtLocal(new Date(nowMs))}\n\n**UTC:** ${fmtUTC(
        new Date(nowMs),
      )}`}
      actions={
        <ActionPanel>
          <Action title="Copy Epoch (Ms)" onAction={copyNow} />
        </ActionPanel>
      }
    />
  );
}

// ---------- PARSE VIEW (calculator-style List) ----------
function ParseView() {
  const [query, setQuery] = useState("");
  const [ms, setMs] = useState<number | null>(null);
  const [local, setLocal] = useState("");
  const [utc, setUTC] = useState("");
  const [unit, setUnit] = useState<"ms" | "s" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setMs(null);
      setLocal("");
      setUTC("");
      setUnit(null);
      setError(null);
      return;
    }
    const n = Number(q);
    if (!Number.isFinite(n)) {
      setMs(null);
      setLocal("");
      setUTC("");
      setUnit(null);
      setError("Invalid number. Enter seconds (10 digits) or milliseconds.");
      return;
    }
    const detectedMs = n.toString().length === 10 ? n * 1000 : n;
    const d = new Date(detectedMs);
    if (isNaN(d.getTime())) {
      setMs(null);
      setLocal("");
      setUTC("");
      setUnit(null);
      setError("Invalid timestamp.");
      return;
    }
    setMs(detectedMs);
    setUnit(n.toString().length === 10 ? "s" : "ms");
    setLocal(fmtLocal(d));
    setUTC(fmtUTC(d));
    setError(null);
  }, [query]);

  const show = ms !== null && !error;

  return (
    <List
      isShowingDetail
      searchBarPlaceholder="Enter timestamp (sec or ms)"
      searchText={query}
      onSearchTextChange={setQuery}
      throttle
    >
      {!show ? (
        <List.EmptyView
          title={error ? error : "Type a timestamp to convert"}
          description="e.g., 1758797477 (sec) or 1758797477000 (ms)"
        />
      ) : (
        <List.Item
          title="Parsed Timestamp"
          subtitle={unit ? `Detected: ${unit === "s" ? "seconds" : "milliseconds"}` : ""}
          // no actions -> Enter does nothing
          detail={
            <List.Item.Detail
              metadata={
                <List.Item.Detail.Metadata>
                  <List.Item.Detail.Metadata.Label title="Input" text={query} />
                  <List.Item.Detail.Metadata.Label
                    title="Detected Unit"
                    text={unit === "s" ? "Seconds" : "Milliseconds"}
                  />
                  <List.Item.Detail.Metadata.Separator />
                  <List.Item.Detail.Metadata.Label title="Local" text={local} />
                  <List.Item.Detail.Metadata.Label title="UTC" text={utc} />
                  <List.Item.Detail.Metadata.Separator />
                  <List.Item.Detail.Metadata.Label title="Epoch (ms)" text={String(ms)} />
                  <List.Item.Detail.Metadata.Label title="Epoch (s)" text={String(Math.floor(ms! / 1000))} />
                </List.Item.Detail.Metadata>
              }
            />
          }
        />
      )}
    </List>
  );
}

// ---------- SELECT VIEW (Y/M/D/h/m/s + timestamp input) ----------
function SelectView() {
  const now = new Date();
  const [tsInput, setTsInput] = useState<string>("");
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(pad(now.getMonth() + 1));
  const [day, setDay] = useState(pad(now.getDate()));
  const [hour, setHour] = useState(pad(now.getHours()));
  const [minute, setMinute] = useState(pad(now.getMinutes()));
  const [second, setSecond] = useState(pad(now.getSeconds()));

  function tryParseTimestampInput(raw: string) {
    setTsInput(raw);
    const n = Number(raw.trim());
    if (!Number.isFinite(n)) return;
    const ms = raw.trim().length === 10 ? n * 1000 : n;
    const d = new Date(ms);
    if (isNaN(d.getTime())) return;
    setYear(String(d.getFullYear()));
    setMonth(pad(d.getMonth() + 1));
    setDay(pad(d.getDate()));
    setHour(pad(d.getHours()));
    setMinute(pad(d.getMinutes()));
    setSecond(pad(d.getSeconds()));
  }

  const { preview, epochMs, startOfDayMs, endOfDayMs } = useMemo(() => {
    const Y = toNum(year);
    const M = toNum(month);
    const D = toNum(day);
    const h = toNum(hour);
    const m = toNum(minute);
    const s = toNum(second);
    if ([Y, M, D, h, m, s].some((x) => !Number.isFinite(x))) {
      return { preview: "Fill all fields with numbers.", epochMs: NaN, startOfDayMs: NaN, endOfDayMs: NaN };
    }
    const _Y = Math.max(1970, Math.floor(Y));
    const _M = clamp(Math.floor(M), 1, 12);
    const _h = clamp(Math.floor(h), 0, 23);
    const _m = clamp(Math.floor(m), 0, 59);
    const _s = clamp(Math.floor(s), 0, 59);

    const maxDay = new Date(_Y, _M, 0).getDate();
    const _D = clamp(Math.floor(D), 1, maxDay);

    const dt = new Date(_Y, _M - 1, _D, _h, _m, _s);
    if (isNaN(dt.getTime())) return { preview: "Invalid date/time.", epochMs: NaN, startOfDayMs: NaN, endOfDayMs: NaN };

    const ms = dt.getTime();
    const start = new Date(_Y, _M - 1, _D, 0, 0, 0, 0).getTime();
    const end = new Date(_Y, _M - 1, _D, 23, 59, 59, 999).getTime();

    const text =
      `Local: ${fmtLocal(dt)}\n` +
      `UTC:   ${fmtUTC(dt)}\n` +
      `Epoch (ms): ${ms}\n` +
      `Epoch (s):  ${Math.floor(ms / 1000)}\n` +
      `Start of Day (ms, local): ${start}\n` +
      `End of Day (ms, local):   ${end}`;

    return { preview: text, epochMs: ms, startOfDayMs: start, endOfDayMs: end };
  }, [year, month, day, hour, minute, second]);

  async function copyEpochMs() {
    if (!Number.isFinite(epochMs)) return;
    await Clipboard.copy(String(epochMs));
    await showHUD(`Copied epoch ms: ${epochMs}`);
  }
  async function copyStart() {
    if (!Number.isFinite(startOfDayMs)) return;
    await Clipboard.copy(String(startOfDayMs));
    await showHUD(`Copied start of day (ms): ${startOfDayMs}`);
  }
  async function copyEnd() {
    if (!Number.isFinite(endOfDayMs)) return;
    await Clipboard.copy(String(endOfDayMs));
    await showHUD(`Copied end of day (ms): ${endOfDayMs}`);
  }

  return (
    <Form
      navigationTitle="Select Timestamp"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Copy Epoch (Ms)" onSubmit={copyEpochMs} />
          <Action title="Copy Start of Day (Ms)" onAction={copyStart} shortcut={{ modifiers: ["cmd"], key: "s" }} />
          <Action title="Copy End of Day (Ms)" onAction={copyEnd} shortcut={{ modifiers: ["cmd"], key: "e" }} />
        </ActionPanel>
      }
    >
      <Form.Description title="Preview" text={preview} />

      <Form.Separator />

      <Form.TextField
        id="ts"
        title="Timestamp (sec or ms)"
        value={tsInput}
        placeholder="Paste 10-digit sec or 13-digit ms; auto-fills below"
        onChange={tryParseTimestampInput}
      />

      <Form.Separator />

      <Form.TextField id="year" title="Year" value={year} onChange={setYear} />
      <Form.TextField id="month" title="Month" value={month} onChange={setMonth} />
      <Form.TextField id="day" title="Day" value={day} onChange={setDay} />
      <Form.TextField id="hour" title="Hour" value={hour} onChange={setHour} />
      <Form.TextField id="minute" title="Minute" value={minute} onChange={setMinute} />
      <Form.TextField id="second" title="Second" value={second} onChange={setSecond} />
    </Form>
  );
}

// ---------- ROOT: one command, three modes ----------
type Mode = "now" | "parse" | "select";

export default function TimeUtils() {
  const [mode, setMode] = useState<Mode>("parse");

  // For Parse mode: we need a search bar; for Now/Select: no search bar needed.
  if (mode === "now") {
    return (
      <List
        searchBarAccessory={
          <List.Dropdown tooltip="Mode" storeValue onChange={(v) => setMode(v as Mode)}>
            <List.Dropdown.Item title="Parse" value="parse" />
            <List.Dropdown.Item title="Now" value="now" />
            <List.Dropdown.Item title="Select" value="select" />
          </List.Dropdown>
        }
      >
        <List.Item
          title="Now"
          accessories={[{ text: "Press Enter to open" }]}
          actions={
            <ActionPanel>
              <Action.Push title="Open Now" target={<NowView />} />
              <Action title="Switch to Parse" onAction={() => setMode("parse")} />
              <Action title="Switch to Select" onAction={() => setMode("select")} />
            </ActionPanel>
          }
        />
      </List>
    );
  }

  if (mode === "select") {
    // Directly return the Form (no search bar). Provide a small list shell to switch if preferred.
    return <SelectView />;
  }

  // default: parse
  return (
    <List
      searchBarAccessory={
        <List.Dropdown tooltip="Mode" storeValue onChange={(v) => setMode(v as Mode)}>
          <List.Dropdown.Item title="Parse" value="parse" />
          <List.Dropdown.Item title="Now" value="now" />
          <List.Dropdown.Item title="Select" value="select" />
        </List.Dropdown>
      }
    >
      <List.Item
        title="Parse Timestamp"
        accessories={[{ text: "Type in the search bar" }]}
        actions={
          <ActionPanel>
            <Action.Push title="Open Parse" target={<ParseView />} />
            <Action title="Switch to Now" onAction={() => setMode("now")} />
            <Action title="Switch to Select" onAction={() => setMode("select")} />
          </ActionPanel>
        }
      />
    </List>
  );
}
