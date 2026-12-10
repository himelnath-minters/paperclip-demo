import { useState } from "react";
import { usePluginAction, usePluginData, type PluginWidgetProps } from "@paperclipai/plugin-sdk/ui";

type HealthData = {
  status: "ok" | "degraded" | "error";
  checkedAt: string;
};

type PingResult = { pong: boolean; at: string };

const TILES = ["Tile One", "Tile Two", "Tile Three", "Tile 4", "About Us"];

const tileStyle = {
  width: 160,
  height: 100,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid #ccc",
  borderRadius: 8,
  background: "#f5f5f5",
  color: "#222"
} as const;

const pingButtonStyle = {
  padding: "0.5rem 1rem",
  fontSize: "0.9rem",
  fontWeight: 600,
  color: "#fff",
  background: "#2563eb",
  border: "1px solid #1d4ed8",
  borderRadius: 6,
  cursor: "pointer"
} as const;

const pingButtonHoverStyle = {
  background: "#1d4ed8"
} as const;

const pingButtonActiveStyle = {
  background: "#1e40af",
  borderColor: "#1e3a8a"
} as const;

export function DemoHomeWidget(_props: PluginWidgetProps) {
  const { data, loading, error } = usePluginData<HealthData>("health");
  const ping = usePluginAction("ping");
  const [lastPing, setLastPing] = useState<string | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isPressing, setIsPressing] = useState(false);

  async function onPing() {
    const result = (await ping()) as PingResult;
    setLastPing(result.at);
  }

  return (
    <section aria-label="Demo Home" style={{ display: "grid", gap: "0.75rem" }}>
      <strong>Home</strong>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        {TILES.map((label) => (
          <div key={label} style={tileStyle}>
            {label}
          </div>
        ))}
      </div>
      <div>
        Worker:{" "}
        {loading ? "checking..." : error ? `error (${error.message})` : (data?.status ?? "unknown")}
      </div>
      <div>
        <button
          onClick={() => void onPing()}
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => {
            setIsHovering(false);
            setIsPressing(false);
          }}
          onMouseDown={() => setIsPressing(true)}
          onMouseUp={() => setIsPressing(false)}
          style={{
            ...pingButtonStyle,
            ...(isHovering ? pingButtonHoverStyle : null),
            ...(isPressing ? pingButtonActiveStyle : null)
          }}
        >
          Ping worker
        </button>
        {lastPing ? <span> Last reply: {lastPing}</span> : null}
      </div>
    </section>
  );
}
