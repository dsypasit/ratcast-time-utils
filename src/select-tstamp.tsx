import { Action, ActionPanel, Clipboard, Form, showHUD } from "@raycast/api";
import { useMemo, useState } from "react";

const pad = (n: number) => n.toString().padStart(2, "0");

function fmtLocal(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}:${pad(d.getSeconds())}`;
}
function fmtUTC(d: Date) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(
    d.getUTCMinutes(),
  )}:${pad(d.getUTCSeconds())}`;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const toNum = (s: string) => (s.trim() === "" ? NaN : Number(s));

export default function Command() {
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

    const ms = raw.trim().length === 10 ? n * 1000 : n; // sec → ms if 10 digits
    const d = new Date(ms);
    if (isNaN(d.getTime())) return;

    setYear(String(d.getFullYear()));
    setMonth(pad(d.getMonth() + 1));
    setDay(pad(d.getDate()));
    setHour(pad(d.getHours()));
    setMinute(pad(d.getMinutes()));
    setSecond(pad(d.getSeconds()));
  }

  const { preview, epochMs, startOfDayMs, endOfDayMs, unitHint } = useMemo(() => {
    const Y = toNum(year);
    const M = toNum(month);
    const D = toNum(day);
    const h = toNum(hour);
    const m = toNum(minute);
    const s = toNum(second);

    if ([Y, M, D, h, m, s].some((x) => !Number.isFinite(x))) {
      return {
        preview: "Fill all fields with numbers.",
        epochMs: NaN,
        startOfDayMs: NaN,
        endOfDayMs: NaN,
        unitHint: "",
      };
    }

    const _Y = Math.max(1970, Math.floor(Y));
    const _M = clamp(Math.floor(M), 1, 12);
    const _h = clamp(Math.floor(h), 0, 23);
    const _m = clamp(Math.floor(m), 0, 59);
    const _s = clamp(Math.floor(s), 0, 59);

    const maxDay = new Date(_Y, _M, 0).getDate();
    const _D = clamp(Math.floor(D), 1, maxDay);

    const dt = new Date(_Y, _M - 1, _D, _h, _m, _s);
    if (isNaN(dt.getTime())) {
      return {
        preview: "Invalid date/time combination.",
        epochMs: NaN,
        startOfDayMs: NaN,
        endOfDayMs: NaN,
        unitHint: "",
      };
    }

    const ms = dt.getTime();
    const local = fmtLocal(dt);
    const utc = fmtUTC(dt);

    // Local start/end of day
    const start = new Date(_Y, _M - 1, _D, 0, 0, 0, 0).getTime();
    const end = new Date(_Y, _M - 1, _D, 23, 59, 59, 999).getTime();

    const text =
      `Local: ${local}\n` +
      `UTC:   ${utc}\n` +
      `Epoch (ms): ${ms}\n` +
      `Epoch (s):  ${Math.floor(ms / 1000)}\n` +
      `Start of Day (ms, local): ${start}\n` +
      `End of Day (ms, local):   ${end}`;

    return {
      preview: text,
      epochMs: ms,
      startOfDayMs: start,
      endOfDayMs: end,
      unitHint: tsInput
        ? `Parsed "${tsInput}" as ${tsInput.trim().length === 10 ? "seconds → ms" : "milliseconds"}`
        : "",
    };
  }, [year, month, day, hour, minute, second, tsInput]);

  async function copyEpochMs() {
    if (!Number.isFinite(epochMs)) return;
    await Clipboard.copy(String(epochMs));
    await showHUD(`Copied epoch ms: ${epochMs}`);
  }

  async function copyStartOfDay() {
    if (!Number.isFinite(startOfDayMs)) return;
    await Clipboard.copy(String(startOfDayMs));
    await showHUD(`Copied start of day (ms): ${startOfDayMs}`);
  }

  async function copyEndOfDay() {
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
          <Action
            title="Copy Start of Day (Ms)"
            onAction={copyStartOfDay}
            shortcut={{ modifiers: ["cmd"], key: "s" }}
          />
          <Action title="Copy End of Day (Ms)" onAction={copyEndOfDay} shortcut={{ modifiers: ["cmd"], key: "e" }} />
        </ActionPanel>
      }
    >
      <Form.Description title="Preview" text={preview} />
      {unitHint ? <Form.Description title="Input Hint" text={unitHint} /> : null}

      <Form.Separator />

      <Form.TextField
        id="ts"
        title="Timestamp (sec or ms)"
        value={tsInput}
        placeholder="Paste 10-digit sec or 13-digit ms; auto-fills below"
        onChange={tryParseTimestampInput}
      />

      <Form.Separator />

      <Form.TextField id="year" title="Year" value={year} placeholder=">= 1970" onChange={setYear} />
      <Form.TextField id="month" title="Month" value={month} placeholder="1–12" onChange={setMonth} />
      <Form.TextField id="day" title="Day" value={day} placeholder="1–31" onChange={setDay} />
      <Form.TextField id="hour" title="Hour" value={hour} placeholder="0–23" onChange={setHour} />
      <Form.TextField id="minute" title="Minute" value={minute} placeholder="0–59" onChange={setMinute} />
      <Form.TextField id="second" title="Second" value={second} placeholder="0–59" onChange={setSecond} />

      <Form.Description
        title="Shortcuts"
        text="Enter: Copy Epoch (ms) • ⌘S: Copy Start of Day (ms) • ⌘E: Copy End of Day (ms)"
      />
    </Form>
  );
}
