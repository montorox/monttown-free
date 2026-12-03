import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, getInputProps } from "remotion";
import { LAYOUTS, fmtFromSize } from "./layout";
import { Story } from "./plan";
import { Stage } from "./Stage";
import { Captions, FxLayer, Chunk } from "./Overlay";
import { useAssets } from "./assets";

export const Episode: React.FC<{ story: Story; chunks: Chunk[]; audio?: string; music?: string }> = ({ story, chunks, audio, music }) => {
  const { width, height } = useVideoConfig(); const f = useCurrentFrame();
  const L = LAYOUTS[fmtFromSize(width, height)];
  const hdr = useAssets();
  // captions are burned into 9:16 only; 16:9 gets an SRT for YouTube CC (inputProps caps: true forces them on)
  const ip = getInputProps() as { noCaps?: boolean; caps?: boolean };
  const noCaps = ip.noCaps || (L.fmt === "w" && !ip.caps);
  if (!hdr) return null;
  // MontTown Free makes Shorts up to 3 minutes; long form (8+ minutes, chapter by chapter) is MontTown Pro
  if (story.frames > 3 * 60 * 30 + 15) return <AbsoluteFill style={{ background: "#CFE3EE", justifyContent: "center", alignItems: "center", fontFamily: "Lilita One", fontSize: L.H * 0.035, color: "#1B1F3B", textAlign: "center", padding: "8%" }}>MontTown Free makes Shorts up to 3 minutes. Long form is in MontTown Pro.</AbsoluteFill>;
  const plan = story.plan(f, L);
  return (
    <AbsoluteFill style={{ background: "#CFE3EE" }}>
      <Stage story={story} L={L} hdr={hdr} />
      <FxLayer plan={plan} L={L} />
      {!noCaps && <Captions chunks={chunks} L={L} />}
      {plan.black && <AbsoluteFill style={{ background: "#000" }} />}
      {audio && <Audio src={staticFile(audio)} />}
      {music && <Audio src={staticFile(music)} />}
      {(story.sfx ?? []).map((s, i) => <Sequence key={i} from={Math.max(0, s.f)} durationInFrames={45} layout="none"><Audio src={staticFile(`sfx/${s.name}.wav`)} volume={s.vol ?? 0.5} /></Sequence>)}
    </AbsoluteFill>
  );
};
