/**
 * ============================================================
 *  UPTIME - Carte système & intégration Canva (GoatBot V2)
 *  Author : CRIMSON X Nagi AI
 * ============================================================
 */

const axios = require("axios");
const fs = require("fs-extra");
const os = require("os");
const path = require("path");

const CACHE_DIR = path.join(__dirname, "cache");
fs.ensureDirSync(CACHE_DIR);

const CANVA_API_BASE = "https://api.canva.com/rest/v1";
const CANVA_TIMEOUT_MS = 20000;
const HISTORY_LIMIT = 20;
const UPTIME_HISTORY = [];

const NAGI_LINES = [
  "Encore debout... quelle galère de tourner 24/7.",
  "Le serveur respire. Moi, j'aimerais juste dormir.",
  "Pas de crash pour l'instant. T'as de la chance.",
  "La RAM tient. C'est déjà plus stable que mon énergie.",
  "Tout est vert. On touche à rien, flemme."
];

function pickNagiLine(seed = 0) {
  return NAGI_LINES[Math.abs(seed) % NAGI_LINES.length];
}

function formatDuration(secondsTotal) {
  const sec = Math.max(0, Math.floor(secondsTotal));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}j`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(" ");
}

function formatBytes(bytes) {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

function getCanvaConfig() {
  const envCfg = global.GoatBot?.config?.canva || {};
  const token = process.env.CANVA_ACCESS_TOKEN || envCfg.accessToken || "";
  const designId = process.env.CANVA_UPTIME_DESIGN_ID || envCfg.uptimeDesignId || "";
  const exportType = (process.env.CANVA_EXPORT_TYPE || envCfg.exportType || "png").toLowerCase();
  return {
    token: String(token).trim(),
    designId: String(designId).trim(),
    exportType: ["png", "jpg", "pdf"].includes(exportType) ? exportType : "png"
  };
}

function collectSystemMetrics() {
  const procUptime = process.uptime();
  const osUptime = os.uptime();
  const memUsage = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memPercent = totalMem > 0 ? ((usedMem / totalMem) * 100).toFixed(1) : "0.0";

  const cpus = os.cpus() || [];
  const cpuModel = cpus[0]?.model ? cpus[0].model.trim() : "CPU inconnu";
  const loadAvg = os.loadavg ? os.loadavg() : [0, 0, 0];

  const snapshot = {
    timestamp: new Date().toISOString(),
    procUptimeSec: procUptime,
    osUptimeSec: osUptime,
    rssBytes: memUsage.rss,
    heapUsedBytes: memUsage.heapUsed,
    totalMemBytes: totalMem,
    usedMemBytes: usedMem,
    memPercent: Number(memPercent),
    cpuCount: cpus.length || 1,
    cpuModel,
    load1m: Number((loadAvg[0] || 0).toFixed(2)),
    nodeVersion: process.version,
    platform: `${os.platform()} (${os.arch()})`
  };

  UPTIME_HISTORY.push(snapshot);
  if (UPTIME_HISTORY.length > HISTORY_LIMIT) {
    UPTIME_HISTORY.shift();
  }

  return snapshot;
}

async function createCanvaExportJob(cfg, format) {
  const headers = {
    Authorization: `Bearer ${cfg.token}`,
    "Content-Type": "application/json"
  };

  const payload = {
    design_id: cfg.designId,
    format: { type: format }
  };

  const res = await axios.post(`${CANVA_API_BASE}/exports`, payload, {
    headers,
    timeout: CANVA_TIMEOUT_MS
  });

  const job = res.data?.job;
  if (!job?.id) {
    throw new Error("Canva n'a pas renvoyé d'ID d'export.");
  }
  return job;
}

async function waitForCanvaExport(cfg, jobId, maxAttempts = 8, delayMs = 1500) {
  const headers = { Authorization: `Bearer ${cfg.token}` };

  for (let i = 0; i < maxAttempts; i++) {
    const res = await axios.get(`${CANVA_API_BASE}/exports/${jobId}`, {
      headers,
      timeout: CANVA_TIMEOUT_MS
    });

    const job = res.data?.job;
    if (!job) throw new Error("Réponse d'export Canva vide.");

    if (job.status === "success") {
      const urls = job.urls || [];
      if (!urls.length) throw new Error("Export Canva réussi mais aucune URL fournie.");
      return urls[0];
    }

    if (job.status === "failed") {
      throw new Error(job.error?.message || "L'export Canva a échoué.");
    }

    await new Promise((r) => setTimeout(r, delayMs));
  }

  throw new Error("Timeout pendant l'export Canva.");
}

async function renderCanvaUptimeCard(metrics, pingMs) {
  const cfg = getCanvaConfig();
  if (!cfg.token || !cfg.designId) {
    return { ok: false, reason: "Token ou designId Canva absent" };
  }

  try {
    const job = await createCanvaExportJob(cfg, cfg.exportType);
    const downloadUrl =
      job.status === "success" && job.urls?.[0]
        ? job.urls[0]
        : await waitForCanvaExport(cfg, job.id);

    const imgRes = await axios.get(downloadUrl, {
      responseType: "arraybuffer",
      timeout: CANVA_TIMEOUT_MS
    });

    const ext = cfg.exportType === "jpg" ? "jpg" : cfg.exportType === "pdf" ? "pdf" : "png";
    const filePath = path.join(CACHE_DIR, `canva_uptime_${Date.now()}.${ext}`);
    await fs.writeFile(filePath, Buffer.from(imgRes.data));

    return {
      ok: true,
      source: "canva",
      filePath,
      meta: {
        designId: cfg.designId,
        pingMs,
        uptime: formatDuration(metrics.procUptimeSec)
      }
    };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

function buildFallbackSvg(metrics, pingMs, nagiLine) {
  const escapeXml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="600" viewBox="0 0 1080 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b0b0f"/>
      <stop offset="60%" stop-color="#170b10"/>
      <stop offset="100%" stop-color="#2b0b16"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="600" rx="28" fill="url(#bg)"/>
  <rect x="28" y="28" width="1024" height="544" rx="22" fill="none" stroke="#b91c3c" stroke-width="2" opacity="0.7"/>
  <text x="68" y="96" fill="#f4f4f5" font-family="sans-serif" font-size="40" font-weight="700">NAGI UPTIME // CANVA FALLBACK</text>
  <text x="68" y="136" fill="#fda4af" font-family="sans-serif" font-size="22">Author : CRIMSON X Nagi AI</text>
  <text x="68" y="220" fill="#e4e4e7" font-family="sans-serif" font-size="28">Bot Uptime : ${escapeXml(formatDuration(metrics.procUptimeSec))}</text>
  <text x="68" y="272" fill="#e4e4e7" font-family="sans-serif" font-size="28">OS Uptime  : ${escapeXml(formatDuration(metrics.osUptimeSec))}</text>
  <text x="68" y="324" fill="#e4e4e7" font-family="sans-serif" font-size="28">RAM Système : ${escapeXml(formatBytes(metrics.usedMemBytes))} / ${escapeXml(formatBytes(metrics.totalMemBytes))} (${metrics.memPercent}%)</text>
  <text x="68" y="376" fill="#e4e4e7" font-family="sans-serif" font-size="28">Ping API   : ${pingMs} ms | Load 1m : ${metrics.load1m}</text>
  <text x="68" y="428" fill="#a1a1aa" font-family="sans-serif" font-size="24">Node ${escapeXml(metrics.nodeVersion)} • ${escapeXml(metrics.platform)} • ${metrics.cpuCount} vCPU</text>
  <line x1="68" y1="472" x2="1012" y2="472" stroke="#3f3f46" stroke-width="1.5"/>
  <text x="68" y="520" fill="#fecdd3" font-family="sans-serif" font-size="24" font-style="italic">"${escapeXml(nagiLine)}"</text>
</svg>`;
}

async function createFallbackCard(metrics, pingMs, nagiLine) {
  const svgPath = path.join(CACHE_DIR, `uptime_card_${Date.now()}.svg`);
  await fs.writeFile(svgPath, buildFallbackSvg(metrics, pingMs, nagiLine), "utf-8");
  return svgPath;
}

module.exports = {
  config: {
    name: "uptime",
    aliases: ["up", "stats"],
    version: "2.0.0",
    author: "CRIMSON X Nagi AI",
    countDown: 5,
    role: 0,
    description: { fr: "Affiche l'uptime du bot avec export carte Canva" },
    category: "système",
    guide: {
      fr: "{pn}\n{pn} canva  -> force l'export Canva\n{pn} hist   -> historique récent"
    }
  },

  onStart: async function ({ event, args, message }) {
    const startTime = Date.now();
    const sub = (args[0] || "").toLowerCase();

    message.reaction("⏳", event.messageID);

    try {
      const metrics = collectSystemMetrics();
      const pingMs = Date.now() - startTime;
      const nagiLine = pickNagiLine(Math.floor(metrics.procUptimeSec) + UPTIME_HISTORY.length);

      if (sub === "hist" || sub === "history") {
        const recent = UPTIME_HISTORY.slice(-5)
          .map((s, i) => `${i + 1}. ${formatDuration(s.procUptimeSec)} | RAM ${s.memPercent}% | Load ${s.load1m}`)
          .join("\n");
        message.reaction("✅", event.messageID);
        return message.reply(
          `📊 Historique Nagi (${UPTIME_HISTORY.length}/${HISTORY_LIMIT})\n${recent}\n\n${nagiLine}`
        );
      }

      const canvaResult = await renderCanvaUptimeCard(metrics, pingMs);
      const canvaStatus = canvaResult.ok
        ? `Canva OK (${canvaResult.meta.designId})`
        : `Fallback local (${canvaResult.reason})`;

      const body = [
        `⚡ UPTIME // NAGI MODE`,
        `• Bot : ${formatDuration(metrics.procUptimeSec)}`,
        `• OS  : ${formatDuration(metrics.osUptimeSec)}`,
        `• RAM : ${formatBytes(metrics.usedMemBytes)} / ${formatBytes(metrics.totalMemBytes)} (${metrics.memPercent}%)`,
        `• RSS : ${formatBytes(metrics.rssBytes)}`,
        `• CPU : ${metrics.cpuCount} cœurs | Load ${metrics.load1m}`,
        `• Ping: ${pingMs} ms`,
        `• Carte: ${canvaStatus}`,
        ``,
        `💬 "${nagiLine}"`
      ].join("\n");

      let attachmentPath = null;
      if (canvaResult.ok) {
        attachmentPath = canvaResult.filePath;
      } else if (sub === "canva") {
        attachmentPath = await createFallbackCard(metrics, pingMs, nagiLine);
      }

      message.reaction("✅", event.messageID);

      if (!attachmentPath) {
        return message.reply(body);
      }

      return message.reply(
        { body, attachment: fs.createReadStream(attachmentPath) },
        () => {
          fs.unlink(attachmentPath).catch(() => {});
        }
      );
    } catch (err) {
      message.reaction("❌", event.messageID);
      return message.reply(`Pfff... uptime cassé : ${err.message}`);
    }
  }
};
