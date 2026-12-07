const { config } = global.GoatBot;
const { writeFileSync } = require("fs-extra");

if (!global.whitelistTimers) {
  global.whitelistTimers = new Map();
}

/**
 * Parse une durée avec ou sans espace (ex: "2 s", "2m", "1 h", "3d")
 */
function parseDuration(args) {
  if (!args || args.length === 0) return null;

  const lastTwo = args.slice(-2).join(" ").toLowerCase();
  const matchTwo = lastTwo.match(/^(\d+)\s*([s|m|h|d])$/i);

  if (matchTwo) {
    const val = parseInt(matchTwo[1]);
    const unit = matchTwo[2];
    const ms = unit === "s" ? val * 1000 : unit === "m" ? val * 60000 : unit === "h" ? val * 3600000 : val * 86400000;
    return { ms, str: `${val}${unit}`, consumedArgs: 2 };
  }

  const lastOne = args[args.length - 1]?.toLowerCase();
  const matchOne = lastOne?.match(/^(\d+)([s|m|h|d])$/i);

  if (matchOne) {
    const val = parseInt(matchOne[1]);
    const unit = matchOne[2];
    const ms = unit === "s" ? val * 1000 : unit === "m" ? val * 60000 : unit === "h" ? val * 3600000 : val * 86400000;
    return { ms, str: `${val}${unit}`, consumedArgs: 1 };
  }

  return null;
}

/**
 * Formate le temps restant en d, h, m, s
 */
function formatRemainingTime(expireTimestamp) {
  const remaining = expireTimestamp - Date.now();
  if (remaining <= 0) return "Expiré (comme ma batterie)";

  const s = Math.floor((remaining / 1000) % 60);
  const m = Math.floor((remaining / (1000 * 60)) % 60);
  const h = Math.floor((remaining / (1000 * 60 * 60)) % 24);
  const d = Math.floor(remaining / (1000 * 60 * 60 * 24));

  let res = [];
  if (d > 0) res.push(`${d}d`);
  if (h > 0) res.push(`${h}h`);
  if (m > 0) res.push(`${m}m`);
  if (s > 0 || res.length === 0) res.push(`${s}s`);

  return res.join(" ");
}

module.exports = {
  config: {
    name: "whitelist",
    aliases: ["wl"],
    version: "3.6",
    author: "CRIMSON 🪽",
    countDown: 5,
    role: 2,
    description: {
      en: "Gère la whitelist avec compte à rebours (mode Nagi)"
    },
    category: "owner",
    guide: {
      en: "💤 WHITELIST (FLEMME EDITION):\n" +
        "   {pn} user add <uid | @tag> <durée> (ex: 2 s, 2 m, 1 h, 3 d)\n" +
        "   {pn} user remove <uid | @tag>\n" +
        "   {pn} user list"
    }
  },

  onStart: async function ({ message, args, usersData, threadsData, event, role }) {
    if (!config.whiteListMode) config.whiteListMode = { enable: false, whiteListIds: [] };
    if (!config.whiteListModeThread) config.whiteListModeThread = { enable: false, whiteListThreadIds: [] };

    const saveConfig = () => writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));

    const subCommand = args[0]?.toLowerCase();
    const action = args[1]?.toLowerCase();

    switch (subCommand) {
      case "user":
      case "u": {
        switch (action) {
          case "add":
          case "-a": {
            if (role < 3) return message.reply("🥱 T'as pas le niveau pour ça... laisse faire les grands patrons, j'ai la flemme de discuter.");

            let uids = [];
            const parsed = parseDuration(args);

            if (Object.keys(event.mentions).length > 0) {
              uids = Object.keys(event.mentions);
            } else if (event.messageReply) {
              uids.push(event.messageReply.senderID);
            } else {
              const sliceEnd = parsed ? args.length - parsed.consumedArgs : args.length;
              uids = args.slice(2, sliceEnd).filter(arg => !isNaN(arg));
            }

            if (uids.length === 0) {
              return message.reply("😪 Mentionne quelqu'un ou mets un UID... taper ce message m'a déjà fatigué.");
            }

            const added = [];
            const alreadyExists = [];

            for (const uid of uids) {
              const uidStr = String(uid);
              if (config.whiteListMode.whiteListIds.map(String).includes(uidStr)) {
                alreadyExists.push(uidStr);
              } else {
                config.whiteListMode.whiteListIds.push(uidStr);
                added.push(uidStr);

                if (parsed) {
                  const expireAt = Date.now() + parsed.ms;

                  if (global.whitelistTimers.has(uidStr)) {
                    clearTimeout(global.whitelistTimers.get(uidStr).timer);
                  }

                  const timer = setTimeout(async () => {
                    const idx = config.whiteListMode.whiteListIds.map(String).indexOf(uidStr);
                    if (idx !== -1) {
                      config.whiteListMode.whiteListIds.splice(idx, 1);
                      saveConfig();
                      global.whitelistTimers.delete(uidStr);

                      try {
                        const userName = await usersData.getName(uidStr);
                        message.reply(
                          `💤━━━━━━━━━━━━━━━━━━━━━━━━💤\n` +
                          `⏰ 𝗙𝗜𝗡 𝗗𝗨 𝗧𝗘𝗠𝗣𝗦 (𝗣𝗔𝗦 𝗟𝗔 𝗙𝗢𝗥𝗖𝗘)\n\n` +
                          `😪 Le chrono est fini pour ${userName} (${uidStr})... Bref, l'accès VIP est coupé.\n` +
                          `💤━━━━━━━━━━━━━━━━━━━━━━━━💤`
                        );
                      } catch (e) {}
                    }
                  }, parsed.ms);

                  global.whitelistTimers.set(uidStr, { timer, expireAt });
                }
              }
            }

            saveConfig();

            const addedNames = await Promise.all(added.map(async u => `• ${await usersData.getName(u)} (${u})`));
            const alreadyNames = await Promise.all(alreadyExists.map(async u => `• ${await usersData.getName(u)} (${u})`));

            let msg = "";
            if (added.length > 0) {
              if (parsed) {
                msg += `💤━━━━━━━━━━━━━━━━━━━━━━━━💤\n` +
                       `🎮 𝗩𝗜𝗣 𝗧𝗘𝗠𝗣𝗢𝗥𝗔𝗜𝗥𝗘 (𝗢𝗞, 𝗕𝗥𝗘𝗙)\n\n` +
                       `😪 ${added.length} personne(s) ajoutée(s)... faites pas trop de bruit.\n` +
                       `⏳ Durée : ${parsed.str}\n\n` +
                       `👤 𝗠𝖾𝗆𝖻𝗋𝖾(𝗌) :\n${addedNames.join("\n")}\n\n` +
                       `🥱 À la fin du chrono ça coupe tout seul, j'aurai rien à faire.\n` +
                       `💤━━━━━━━━━━━━━━━━━━━━━━━━💤`;
              } else {
                msg += `💤━━━━━━━━━━━━━━━━━━━━━━━━💤\n` +
                       `🎮 𝗩𝗜𝗣 𝗜𝗟𝗟𝗜𝗠𝗜𝗧𝗘́ (𝗧𝗥𝗢𝗣 𝗟𝗔 𝗙𝗟𝗘𝗠𝗠𝗘 𝗗𝗘 𝗖𝗢𝗠𝗣𝗧𝗘𝗥)\n\n` +
                       `😪 ${added.length} personne(s) ajoutée(s) sans limite de temps :\n${addedNames.join("\n")}\n` +
                       `💤━━━━━━━━━━━━━━━━━━━━━━━━💤`;
              }
            }

            if (alreadyExists.length > 0) {
              msg += `\n\n🥱 Déjà sur la liste (j'ai pas vérifié deux fois exprès) :\n${alreadyNames.join("\n")}`;
            }

            return message.reply(msg);
          }

          case "remove":
          case "-r": {
            if (role < 3) return message.reply("🥱 Non, t'as pas l'autorisation. Laisse-moi dormir.");

            let uids = Object.keys(event.mentions).length > 0 
              ? Object.keys(event.mentions) 
              : event.messageReply 
              ? [event.messageReply.senderID] 
              : args.slice(2).filter(arg => !isNaN(arg));

            if (uids.length === 0) return message.reply("😪 Donne un UID ou mentionne quelqu'un... j'ai pas envie de deviner.");

            const removed = [];
            for (const uid of uids) {
              const uidStr = String(uid);
              const idx = config.whiteListMode.whiteListIds.map(String).indexOf(uidStr);
              if (idx !== -1) {
                config.whiteListMode.whiteListIds.splice(idx, 1);
                removed.push(uidStr);

                if (global.whitelistTimers.has(uidStr)) {
                  clearTimeout(global.whitelistTimers.get(uidStr).timer);
                  global.whitelistTimers.delete(uidStr);
                }
              }
            }

            saveConfig();
            const removedNames = await Promise.all(removed.map(async u => `• ${await usersData.getName(u)} (${u})`));

            return message.reply(
              `💤━━━━━━━━━━━━━━━━━━━━━━━━💤\n` +
              `😪 𝗥𝗘𝗧𝗥𝗔𝗜𝗧 𝗩𝗜𝗣 (𝗭𝗘́𝗥𝗢 𝗘𝗙𝗙𝗢𝗥𝗧)\n\n` +
              `Retiré(s) de la liste :\n${removedNames.join("\n")}\n` +
              `💤━━━━━━━━━━━━━━━━━━━━━━━━💤`
            );
          }

          case "list":
          case "-l": {
            const list = config.whiteListMode.whiteListIds;
            if (list.length === 0) return message.reply("💤 Personne dans la whitelist... tant mieux, moins de monde à gérer.");

            const formattedList = await Promise.all(
              list.map(async (uid, index) => {
                const name = await usersData.getName(uid);
                const timerData = global.whitelistTimers.get(String(uid));

                if (timerData) {
                  const remainingStr = formatRemainingTime(timerData.expireAt);
                  return ` ${index + 1}. ${name} (${uid})\n    └─ 🥱 Reste : ${remainingStr}`;
                }
                return ` ${index + 1}. ${name} (${uid}) — [𝗜𝗅𝗅𝗂𝗆𝗂𝗍é, 𝗽𝗮𝘀 𝗹𝗮 𝗳𝗼𝗿𝗰𝗲]`;
              })
            );

            return message.reply(
              `💤━━━━━━━━━━━━━━━━━━━━━━━━💤\n` +
              `📋 𝗟𝗜𝗦𝗧𝗘 𝗩𝗜𝗣 (${list.length}) — 𝗝'𝗔𝗜 𝗟𝗔 𝗙𝗟𝗘𝗠𝗠𝗘\n\n` +
              `${formattedList.join("\n")}\n` +
              `💤━━━━━━━━━━━━━━━━━━━━━━━━💤`
            );
          }

          case "on":
            config.whiteListMode.enable = true;
            saveConfig();
            return message.reply("😪 Mode whitelist activé... ok, on filtre.");

          case "off":
            config.whiteListMode.enable = false;
            saveConfig();
            return message.reply("💤 Mode whitelist coupé... plus tranquille comme ça.");

          default:
            return message.reply("🥱 Sous-commande bizarre (add, remove, list, on, off)... j'ai pas envie de chercher plus loin.");
        }
      }

      default:
        return message.reply("😪 Utilise `wl user`... écrire ça m'a déjà épuisé.");
    }
  }
};
