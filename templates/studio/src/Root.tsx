import React from "react";
import { Composition } from "remotion";
import { Episode } from "./engine/Episode";
import { lookdev } from "./videos/lookdev";
import { kitdev } from "./videos/kitdev";
import { chunkWords } from "./engine/Overlay";
import { story as costcoShort, WORDS as costcoShortW, TOTAL as costcoShortT } from "./videos/costco/short";
import { colorOf as costcoShortC } from "./videos/costco/common";

// One <Composition> per video and shape: <Name>V = 9:16 (1080x1920), <Name>W = 16:9 (1920x1080).
// scripts/new_video.py adds new videos here for you.
const demoChunks = chunkWords([{ w: "Ninety-five", s: 0, e: 0.6 }, { w: "stores.", s: 0.6, e: 1 }], () => undefined);
const KitComp: React.FC = () => <Episode story={kitdev} chunks={[]} />;
const LookdevComp: React.FC = () => <Episode story={lookdev} chunks={demoChunks} />;
const CostcoShort: React.FC = () => <Episode story={costcoShort} chunks={chunkWords(costcoShortW, costcoShortC)} audio="audio/costco_short_vo.mp3" music="audio/costco_short_music.mp3" />;

export const Root: React.FC = () => (
  <>
    <Composition id="LookdevV" component={LookdevComp} durationInFrames={lookdev.frames} fps={30} width={1080} height={1920} />
    <Composition id="LookdevW" component={LookdevComp} durationInFrames={lookdev.frames} fps={30} width={1920} height={1080} />
    <Composition id="KitV" component={KitComp} durationInFrames={200} fps={30} width={1080} height={1920} />
    <Composition id="KitW" component={KitComp} durationInFrames={200} fps={30} width={1920} height={1080} />
    <Composition id="CostcoShortV" component={CostcoShort} durationInFrames={costcoShortT} fps={30} width={1080} height={1920} />
    <Composition id="CostcoShortW" component={CostcoShort} durationInFrames={costcoShortT} fps={30} width={1920} height={1080} />
  </>
);
