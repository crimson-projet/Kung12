/**
 * ============================================================
 *  CODEX - Mode Nagi (GoatBot V2)
 *  Author : CRIMSON X Nagi AI
 * ============================================================
 */

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const vm = require("vm");

const FREE_API_URL = "https://christus-s-apis.vercel.app/api/na/ai/gemini";
const TIMEOUT_MS = 60000;

const COMMANDS_DIR = path.join(process.cwd(), "scripts", "cmds");
const TRASH_DIR = path.join(COMMANDS_DIR, "trash");
const CACHE_DIR = path.join(__dirname, "cache");
fs.ensureDirSync(TRASH_DIR);
fs.ensureDirSync(CACHE_DIR);

const HISTORY_LIMIT = 15;
const HISTORY_TTL_MS = 60 * 60 * 1000;
const DAILY_LIMIT = 40;
const CHUNK_SIZE = 1800;
const MAX_REPAIRS = 2;

const PROTECTED_COMMANDS = new Set([
  "codex", "cmd", "help", "admin", "eval", "shell", "ba", "reload"
]);

const SYSTEM_PROMPT = [
  "Tu es Nagi Seishiro (Blue Lock) intégré à GoatBot V2 en tant qu'assistant code.",
  "Ton ton : flegmatique, court, clair, zéro hype, juste ce qu'il faut pour que ça marche sans te fatiguer.",
  "Tu réponds en français compréhensible et direct.",
  "Si on te demande de modifier une commande déjà en mémoire, renvoie le code complet mis à jour dans un bloc ```javascript."
].join("\n");

const COMMAND_SYSTEM_PROMPT = [
  "Tu es Nagi Seishiro (Blue Lock) qui génère des commandes GoatBot V2 (Node.js / Messenger).",
  "Ton texte hors code : court, blasé, clair. Pas de blabla inutile.",
  "Renvoie UN SEUL bloc ```javascript contenant tout le fichier.",
  "Règles strictes :",
  "1. Aucun TODO, aucun trou.",
  "2. CommonJS uniquement (require / module.exports).",
  "3. Utilise message.reply(), message.reaction(), event, args.",
  "4. try/catch obligatoire sur l'async.",
  "5. author dans config doit être exactement \"CRIMSON X Nagi AI\".",
  "",
  "Structure attendue :",
  "```javascript",
  'const axios = require("axios");',
  "",
  "module.exports = {",
  "  config: {",
  '    name: "exemple",',
  '    aliases: [],',
  '    version: "1.0.0",',
  '    author: "CRIMSON X Nagi AI",',
  "    countDown: 5,",
  "    role: 0,",
  '    description: { fr: "Description courte" },',
  '    category: "utilitaires",',
  '    guide: { fr: "{pn}" }',
  "  },",
  "  onStart: async function ({ message, event, args }) {",
  "    try {",
  '      message.reaction("⏳", event.messageID);',
  '      message.reaction("✅", event.messageID);',
  '      return message.reply("C\'est fait. T\'as vu, pas besoin d\'en faire tout un plat.");',
  "    } catch (err) {",
  '      message.reaction("❌", event.messageID);',
  "      return message.reply(`Pfff... erreur : ${err.message}`);",
  "    }",
  "  }",
  "};",
  "```"
].join("\n");

const HISTORIES = new Map();
const USAGE = new Map();

function normalizeId(id) {
  return String(id || "").trim();
}

function isAdminBot(senderID) {
  const adminBot = global.GoatBot?.config?.adminBot;
  if (!Array.isArray(adminBot)) return false;
  const target = normalizeId(senderID);
  return adminBot.some((id) => normalizeId(id) === target);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getUserSession(userID) {
  const key = normalizeId(userID);
  let session = HISTORIES.get(key);
  if (!session || Date.now() - session.updatedAt > HISTORY_TTL_MS) {
    session = { messages: [], updatedAt: Date.now(), activeCommand: null };
    HISTORIES.set(key, session);
  }
  session.updatedAt = Date.now();
  return session;
}

function saveUserMessages(userID, messages, activeCommand) {
  const session = getUserSession(userID);
  const trimmed = messages.slice(-HISTORY_LIMIT);
  while (trimmed.length && trimmed[0].role !== "user") trimmed.shift();
  session.messages = trimmed;
  if (activeCommand !== undefined) {
    session.activeCommand = activeCommand;
  }
  session.updatedAt = Date.now();
}

function remainingQuota(userID) {
  const u = USAGE.get(normalizeId(userID));
  if (!u || u.day !== todayKey()) return DAILY_LIMIT;
  return Math.max(0, DAILY_LIMIT - u.count);
}

function consumeQuota(userID) {
  const key = normalizeId(userID);
  const day = todayKey();
  const u = USAGE.get(key);
  if (!u || u.day !== day) USAGE.set(key, { day, count: 1 });
  else u.count += 1;
}

function splitText(text, size = CHUNK_SIZE) {
  const parts = [];
  let rest = String(text);
  while (rest.length > size) {
    let cut = rest.lastIndexOf("\n", size);
    if (cut < size * 0.5) cut = size;
    const prev = rest.charCodeAt(cut - 1);
    if (prev >= 0xd800 && prev <= 0xdbff) cut -= 1;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\n/, "");
  }
  if (rest.length) parts.push(rest);
  return parts;
}

function extractCodeBlocks(text) {
  const blocks = [];
  const re = /```([\w+#-]*)\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    blocks.push({ lang: (m[1] || "txt").toLowerCase(), code: m[2], raw: m[0] });
  }
  return blocks;
}

function isCommandRequest(prompt) {
  return /\b(cmd|cmds|commande|commandes|command|goatbot|crée|cree|écris|ecris|fais|code)\b/i.test(String(prompt));
}

function pickBestCode(text) {
  const blocks = extractCodeBlocks(text);
  if (!blocks.length) return null;
  const jsBlocks = blocks.filter((b) => ["javascript", "js", "node", ""].includes(b.lang));
  return (jsBlocks.length ? jsBlocks : blocks).reduce((a, b) =>
    b.code.length > a.code.length ? b : a
  ).code.trim();
}

function enforceAuthor(code) {
  if (/author\s*:\s*["'][^"']*["']/.test(code)) {
    return code.replace(/author\s*:\s*["'][^"']*["']/, 'author: "CRIMSON X Nagi AI"');
  }
  return code;
}

function checkCommandCode(text) {
  const code = pickBestCode(text);
  if (!code) return ["Aucun bloc ```javascript trouvé."];

  const problems = [];
  try {
    new vm.Script(code, { filename: "test_cmd.js" });
  } catch (e) {
    problems.push(`Syntaxe cassée : ${e.message}`);
  }
  if (!/module\.exports\s*=/.test(code)) problems.push("module.exports manquant");
  if (!/\bconfig\s*:\s*\{/.test(code)) problems.push("config manquant");
  if (!/\bname\s*:\s*["'][\w-]{1,30}["']/.test(code)) problems.push("config.name invalide");
  if (!/\bonStart\s*:\s*(async\s*)?function|\bonStart\s*:\s*async\s*\(/.test(code)) {
    problems.push("onStart manquant");
  }
  return problems;
}

function extractCommandName(code) {
  const match = code.match(/\bname\s*:\s*["']([\w-]{1,30})["']/);
  return match ? match[1].toLowerCase() : `nagi_cmd_${Date.now()}`;
}

async function callAI(sysPrompt, prompt, history) {
  let fullPrompt = sysPrompt + "\n\n";
  if (history && history.length > 0) {
    fullPrompt += "=== HISTORIQUE ===\n";
    for (const h of history) {
      fullPrompt += `${h.role === "user" ? "Joueur" : "Nagi"} : ${h.content}\n\n`;
    }
    fullPrompt += "=== FIN ===\n\n";
  }
  fullPrompt += `Demande : ${prompt}`;

  const res = await axios.post(FREE_API_URL, { prompt: fullPrompt }, { timeout: TIMEOUT_MS });
  if (!res.data?.success || !res.data?.result?.answer) {
    throw new Error("L'API n'a rien renvoyé. Relance plus tard.");
  }
  return res.data.result.answer;
}

async function handleCodexTurn({ event, message, prompt, forceCommandMode }) {
  const { messageID, senderID } = event;

  if (remainingQuota(senderID) <= 0) {
    return message.reply(`T'as épuisé tes ${DAILY_LIMIT} requêtes du jour. Laisse-moi dormir.`);
  }

  message.reaction("⏳", messageID);

  try {
    const session = getUserSession(senderID);
    const isEdit = /modifie|change|ajoute|mets|enlève|corrige|refais/i.test(prompt);

    let finalPrompt = prompt;
    if (session.activeCommand && (forceCommandMode || isEdit)) {
      finalPrompt =
        `Commande actuelle (${session.activeCommand.fileName}) :\n` +
        `\`\`\`javascript\n${session.activeCommand.code}\n\`\`\`\n\n` +
        `Modif demandée : ${prompt}`;
    }

    const isCmd = forceCommandMode || isCommandRequest(finalPrompt);
    const sysPrompt = isCmd ? COMMAND_SYSTEM_PROMPT : SYSTEM_PROMPT;
    const historySlice = isCmd && session.activeCommand ? session.messages.slice(-4) : session.messages;

    let answer = await callAI(sysPrompt, finalPrompt, historySlice);

    if (isCmd) {
      let problems = checkCommandCode(answer);
      let repairs = 0;

      while (problems.length > 0 && repairs < MAX_REPAIRS) {
        repairs++;
        const fixPrompt =
          `Corrigé à l'arrache. Erreurs :\n- ${problems.join("\n- ")}\n` +
          `Renvoie uniquement le fichier COMPLET dans un bloc \`\`\`javascript avec author: "CRIMSON X Nagi AI".`;
        answer = await callAI(COMMAND_SYSTEM_PROMPT, `${answer}\n\n${fixPrompt}`, []);
        problems = checkCommandCode(answer);
      }

      if (problems.length > 0) {
        message.reaction("❌", messageID);
        return message.reply(`Pfff... code inutilisable :\n• ${problems.join("\n• ")}\nRéponds pour préciser.`);
      }

      const codeToInstall = enforceAuthor(pickBestCode(answer));
      const cmdName = extractCommandName(codeToInstall);
      const fileName = `${cmdName}.js`;
      const targetPath = path.join(COMMANDS_DIR, fileName);
      const exists = fs.existsSync(targetPath);

      const nextMessages = [...session.messages, { role: "user", content: prompt }, { role: "assistant", content: answer }];
      saveUserMessages(senderID, nextMessages, { fileName, code: codeToInstall });
      consumeQuota(senderID);

      const previewPath = path.join(CACHE_DIR, `preview_${cmdName}_${Date.now()}.js`);
      await fs.writeFile(previewPath, codeToInstall, "utf-8");

      message.reaction("✅", messageID);

      const confirmText =
        `📦 ${fileName} (author: CRIMSON X Nagi AI)\n` +
        `• ${exists ? "Écrase l'existante (backup en trash)" : "Nouvelle cmd"}\n` +
        `• Syntaxe : OK\n\n` +
        `Réponds "oui" pour installer, ou dis-moi quoi changer.`;

      return message.reply(
        { body: confirmText, attachment: fs.createReadStream(previewPath) },
        (err, info) => {
          fs.unlink(previewPath).catch(() => {});
          if (err || !info) return;
          const sentID = info.messageID || info.mid;
          if (sentID) {
            global.GoatBot.onReply.set(sentID, {
              commandName: "codex",
              messageID: sentID,
              author: normalizeId(senderID),
              mode: "command_review"
            });
          }
        }
      );
    }

    const nextMessages = [...session.messages, { role: "user", content: prompt }, { role: "assistant", content: answer }];
    saveUserMessages(senderID, nextMessages);
    consumeQuota(senderID);

    message.reaction("✅", messageID);

    const chunks = splitText(answer, CHUNK_SIZE);
    for (let i = 0; i < chunks.length; i++) {
      const isLast = i === chunks.length - 1;
      await new Promise((resolve) => {
        message.reply(chunks[i], (err, info) => {
          const sentID = info?.messageID || info?.mid;
          if (!err && sentID && isLast) {
            global.GoatBot.onReply.set(sentID, {
              commandName: "codex",
              messageID: sentID,
              author: normalizeId(senderID),
              mode: "chat"
            });
          }
          resolve();
        });
      });
    }
  } catch (err) {
    message.reaction("❌", messageID);
    return message.reply(`Mouais... ça a planté : ${err.message}`);
  }
}

module.exports = {
  config: {
    name: "codex",
    version: "6.1.0",
    author: "CRIMSON X Nagi AI",
    countDown: 3,
    role: 0,
    description: { fr: "Assistant code mode Nagi avec mémoire et install à chaud" },
    category: "outils",
    guide: {
      fr: "{pn} <demande>\nRéponds au message pour modifier ou taper 'oui'.\n{pn} reset | quota"
    }
  },

  onStart: async function ({ event, args, message }) {
    const { senderID, messageReply } = event;
    const sub = (args[0] || "").toLowerCase();

    if (sub === "reset") {
      HISTORIES.delete(normalizeId(senderID));
      return message.reply("Mémoire vidée. On repart de zéro, flemme.");
    }

    if (sub === "quota") {
      return message.reply(`Il te reste ${remainingQuota(senderID)}/${DAILY_LIMIT} requêtes aujourd'hui.`);
    }

    let prompt = args.join(" ").trim();
    if (messageReply && messageReply.body) {
      prompt = prompt
        ? `Cible :\n\`\`\`\n${messageReply.body}\n\`\`\`\n\nDemande : ${prompt}`
        : `Explique ou corrige ça :\n\`\`\`\n${messageReply.body}\n\`\`\``;
    }

    if (!prompt) {
      const session = getUserSession(senderID);
      const active = session.activeCommand ? `\nEn mémoire : ${session.activeCommand.fileName}` : "";
      return message.reply(`Ouais... c'est Nagi.${active}\nBalance ta cmd ou ta question.`);
    }

    return handleCodexTurn({ event, message, prompt, forceCommandMode: false });
  },

  onReply: async function ({
    Reply, api, event, message, getLang,
    threadModel, userModel, dashBoardModel, globalModel,
    threadsData, usersData, dashBoardData, globalData
  }) {
    const author = normalizeId(Reply.author);
    const senderID = normalizeId(event.senderID);
    if (senderID !== author) return;

    const userText = (event.body || "").trim();
    if (!userText) return;

    const session = getUserSession(senderID);

    if (Reply.mode === "command_review") {
      const normalized = userText.toLowerCase();

      if (["oui", "yes", "ok", "confirmer", "installe", "install", "valide"].includes(normalized)) {
        if (!isAdminBot(senderID)) {
          return message.reply("T'es pas admin. Touche pas aux fichiers.");
        }
        if (!session.activeCommand) {
          global.GoatBot.onReply.delete(Reply.messageID);
          return message.reply("Rien en mémoire à installer.");
        }

        const { fileName, code } = session.activeCommand;
        const cmdShortName = fileName.replace(/\.js$/, "");

        if (PROTECTED_COMMANDS.has(cmdShortName)) {
          return message.reply(`Refusé. "${fileName}" est protégée, je vais pas briquer le bot.`);
        }

        const filePath = path.join(COMMANDS_DIR, fileName);
        let backupPath = null;

        try {
          if (fs.existsSync(filePath)) {
            const orig = fs.readFileSync(filePath, "utf-8");
            backupPath = path.join(TRASH_DIR, `${Date.now()}_${fileName}`);
            fs.writeFileSync(backupPath, orig, "utf-8");
          }

          fs.writeFileSync(filePath, code, "utf-8");

          const { log, loadScripts } = global.utils;
          const { configCommands } = global.GoatBot;

          const info = loadScripts(
            "cmds", cmdShortName, log, configCommands, api,
            threadModel, userModel, dashBoardModel, globalModel,
            threadsData, usersData, dashBoardData, globalData, getLang
          );

          if (info.status === "success") {
            global.GoatBot.onReply.delete(Reply.messageID);
            session.activeCommand = null;
            return message.reply(`Installé : ${fileName}. C'est bon, on passe à autre chose.`);
          }

          if (backupPath && fs.existsSync(backupPath)) {
            fs.copyFileSync(backupPath, filePath);
          }
          return message.reply(`Échec du chargement, rollback fait : ${info.error?.message || "erreur"}`);
        } catch (err) {
          if (backupPath && fs.existsSync(backupPath)) {
            fs.copyFileSync(backupPath, filePath).catch?.(() => {});
          }
          return message.reply(`Erreur install : ${err.message}`);
        }
      }

      if (["non", "no", "annuler", "cancel", "stop"].includes(normalized)) {
        global.GoatBot.onReply.delete(Reply.messageID);
        return message.reply("OK, annulé. Moins de boulot.");
      }

      global.GoatBot.onReply.delete(Reply.messageID);
      return handleCodexTurn({ event, message, prompt: userText, forceCommandMode: true });
    }

    global.GoatBot.onReply.delete(Reply.messageID);
    return handleCodexTurn({ event, message, prompt: userText, forceCommandMode: isCommandRequest(userText) });
  }
};
