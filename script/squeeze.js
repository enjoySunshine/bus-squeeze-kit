"use strict";

const { RenderingAudioContext } = require("../src");

function setup(ctx, extra) {
  const src = ctx.createConstantSource();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -24;
  comp.knee.value = extra.knee || 0;
  comp.ratio.value = extra.ratio == null ? 4 : extra.ratio;
  comp.attack.value = extra.attack || 0;
  comp.release.value = extra.release || 0;
  if (extra.drop) {
    src.offset.setValueAtTime(1, 0);
    src.offset.setValueAtTime(0.01, 0.02);
  } else {
    src.offset.value = extra.level;
  }
  src.connect(comp);
  comp.connect(ctx.destination);
  src.start(0);
  return comp;
}

function render(extra) {
  const ctx = new RenderingAudioContext({
    sampleRate: 3000,
    numberOfChannels: 2,
    blockSize: 128,
  });
  const comp = setup(ctx, extra);
  ctx.processTo(0.05);
  const data = ctx.exportAsAudioData();
  let reduction = "NOT YET IMPLEMENTED";
  try {
    reduction = String(comp.reduction);
  } catch (e) {
    reduction = e.message;
  }
  return { data, reduction };
}

function pair(data, index) {
  return data.channelData[0][index] + " " + data.channelData[1][index];
}

function line(label, text) {
  process.stdout.write(label + " " + text + "\n");
}

const loud = render({ level: 1 });
line("顶满", pair(loud.data, 0));
line("顶满压", loud.reduction);
const quiet = render({ level: 0.01 });
line("轻声", pair(quiet.data, 0));
line("轻声压", quiet.reduction);
const kneeOff = render({ level: Math.pow(10, -24 / 20), knee: 0 });
line("膝关", pair(kneeOff.data, 0));
line("膝关压", kneeOff.reduction);
const kneeOn = render({ level: Math.pow(10, -24 / 20), knee: 30 });
line("膝开", pair(kneeOn.data, 0));
line("膝开压", kneeOn.reduction);
const unity = render({ level: 1, ratio: 1 });
line("不压", pair(unity.data, 0));
line("不压压", unity.reduction);
const rise = render({ level: 1, attack: 0.05, release: 0.25 });
line("起音", [0, 64, 128, 255].map((i) => rise.data.channelData[0][i]).join(" "));
line("起音右", [0, 64, 128, 255].map((i) => rise.data.channelData[1][i]).join(" "));
line("起音压", rise.reduction);
const letGo = render({ drop: true, attack: 0, release: 0.25 });
line("松开", [59, 60, 80, 128].map((i) => letGo.data.channelData[0][i]).join(" "));
line("松开右", [59, 60, 80, 128].map((i) => letGo.data.channelData[1][i]).join(" "));
line("松开压", letGo.reduction);
