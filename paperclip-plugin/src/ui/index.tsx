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
  borderRadius: 20,
  background: "linear-gradient(135deg, rgba(199, 210, 254, 0.35), rgba(255, 255, 255, 0.15))",
  border: "1px solid rgba(255, 255, 255, 0.7)",
  backdropFilter: "blur(16px) saturate(180%)",
  WebkitBackdropFilter: "blur(16px) saturate(180%)",
  boxShadow: "0 8px 32px rgba(31, 38, 135, 0.12), inset 0 1px 1px rgba(255, 255, 255, 0.8)",
  color: "#1d1d1f",
  fontWeight: 500,
  transition: "transform 0.2s ease, box-shadow 0.2s ease"
} as const;

const tileHoverStyle = {
  transform: "translateY(-2px)",
  boxShadow: "0 12px 36px rgba(31, 38, 135, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.9)"
} as const;

const pingButtonStyle = {
  padding: "0.55rem 1.3rem",
  fontSize: "0.9rem",
  fontWeight: 600,
  fontFamily: "inherit",
  color: "#1d1d1f",
  background: "linear-gradient(135deg, rgba(255, 255, 255, 0.75), rgba(199, 210, 254, 0.45))",
  border: "1px solid rgba(255, 255, 255, 0.8)",
  borderRadius: 999,
  backdropFilter: "blur(12px) saturate(180%)",
  WebkitBackdropFilter: "blur(12px) saturate(180%)",
  boxShadow: "0 4px 16px rgba(31, 38, 135, 0.15), inset 0 1px 1px rgba(255, 255, 255, 0.8)",
  cursor: "pointer",
  transition: "transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease"
} as const;

const pingButtonHoverStyle = {
  transform: "translateY(-1px)",
  boxShadow: "0 6px 20px rgba(31, 38, 135, 0.22), inset 0 1px 1px rgba(255, 255, 255, 0.9)"
} as const;

const pingButtonActiveStyle = {
  transform: "translateY(0)",
  background: "linear-gradient(135deg, rgba(199, 210, 254, 0.6), rgba(165, 180, 252, 0.45))",
  boxShadow: "0 2px 10px rgba(31, 38, 135, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.7)"
} as const;

export function DemoHomeWidget(_props: PluginWidgetProps) {
  const { data, loading, error } = usePluginData<HealthData>("health");
  const ping = usePluginAction("ping");
  const [lastPing, setLastPing] = useState<string | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isPressing, setIsPressing] = useState(false);
  const [hoveredTile, setHoveredTile] = useState<string | null>(null);

  async function onPing() {
    const result = (await ping()) as PingResult;
    setLastPing(result.at);
  }

  return (
    <section aria-label="Demo Home" style={{ display: "grid", gap: "0.75rem" }}>
      <strong>Home</strong>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
        {TILES.map((label) => (
          <div
            key={label}
            style={{ ...tileStyle, ...(hoveredTile === label ? tileHoverStyle : null) }}
            onMouseEnter={() => setHoveredTile(label)}
            onMouseLeave={() => setHoveredTile(null)}
          >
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
