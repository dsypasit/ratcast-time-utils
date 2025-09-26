import { List } from "@raycast/api";
import { useEffect, useState } from "react";

const pad = (n: number) => n.toString().padStart(2, "0");
const fmtLocal = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(
    d.getSeconds(),
  )}`;
const fmtUTC = (d: Date) =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(
    d.getUTCMinutes(),
  )}:${pad(d.getUTCSeconds())}`;

export default function Command() {
  const [query, setQuery] = useState("");
  const [ms, setMs] = useState<number | null>(null);
  const [local, setLocal] = useState<string>("");
  const [utc, setUTC] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState<"ms" | "s" | null>(null);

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

  const showResult = ms !== null && !error;

  return (
    <List
      isShowingDetail
      searchBarPlaceholder="Enter timestamp (sec or ms)"
      searchText={query}
      onSearchTextChange={setQuery}
      throttle
    >
      {!showResult ? (
        <List.EmptyView
          title={error ? error : "Type a timestamp to convert"}
          description="e.g., 1758797477 (sec) or 1758797477000 (ms)"
        />
      ) : (
        <List.Item
          title="Parsed Timestamp"
          subtitle={unit ? `Detected: ${unit === "s" ? "seconds" : "milliseconds"}` : ""}
          // No actions provided => pressing Enter does nothing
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
