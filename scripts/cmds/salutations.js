const fs = require("fs");
const path = require("path");

let moduleStatus = true;

function formatNagi(text) {
  return `💤 𝑺𝑬𝑰𝑺𝑯𝑰𝑹𝑶 𝑵𝑨𝑮𝑰
━━━━━━━━━━━━━━━━━━━━━━
${text}`;
}

const responsesNagi = [
  "😪 Oh, un salut... quelle flemme de répondre. Fais vite si t'as un truc à dire.",
  "🥱 Il est quelle heure déjà... j'étais presque endormi. Salut, bref.",
  "💤 Bonjour... enfin, bonjour pour toi, moi je viens juste de fermer les yeux.",
  "🎮 J'étais en pleine partie... salut, mais fais pas trop de bruit.",
  "😪 Dire bonjour ça demande déjà trop d'énergie. Va à l'essentiel.",
  "🥱 Salut... j'ai même pas la force de lever la tête de mon coussin.",
  "💤 Encore un 'salut'... ok, salut. Maintenant laisse-moi tranquille.",
  "📱 Je regardais mon écran tranquillement... salut, mais me demande pas de courir.",
  "😪 T'as de l'énergie à revendre pour saluer comme ça... moi j'en ai zéro.",
  "🥱 Salut... si c'est pour un long discours, j'ai la flemme d'écouter.",
  "💤 Bref, salut. Je retourne sur ma sieste.",
  "🎮 Yo... fais comme si j'avais mis de l'enthousiasme, j'ai pas la force.",
  "😪 Tu me réveilles pour un 'coucou' ? Sérieux... salut quand même.",
  "🥱 Salut. Parler c'est fatiguant, alors sois rapide.",
  "💤 Reo m'aurait dit de répondre poliment... voilà, salut. Content ?",
  "📱 Oh, t'es là. Cool. Salut... je finis mon niveau.",
  "😪 Encore une notification... ah, c'est juste un salut. Bonjour.",
  "🥱 Salut. Si t'as besoin d'un truc, j'espère que ça demande pas trop d'efforts.",
  "💤 *Bâille*... salut. C'est épuisant d'exister aujourd'hui.",
  "🎮 Hey... j'ai la flemme de faire une grande phrase, alors juste : salut.",
  "😪 Tu salues tout le monde comme ça ? Ça me fatigue rien que de lire.",
  "🥱 Salut. Garde ton énergie, t'en auras besoin, moi je dors.",
  "💤 Bonsoir ou bonjour, j'ai plus la notion du temps... salut.",
  "📱 Salut... j'ai presque plus de batterie, fais court.",
  "😪 Ok, salut. Voilà, j'ai fait mon quota de politesse pour la journée.",
  "🥱 Un 'wsh' de plus... bon, wsh. Je retourne me coucher.",
  "💤 Salut... si tu veux discuter, faudra attendre que j'aie la force.",
  "🎮 Coucou... enfin, non, j'ai pas le niveau d'énergie pour 'coucou'. Salut.",
  "😪 Tu me parles à moi ? J'avais même pas envie de bouger un muscle... salut.",
  "🥱 Salut. Les banalités c'est vraiment trop lourd à porter.",
  "💤 Encore là... salut. Pas besoin de faire compliqué.",
  "📱 Salut. Laisse-moi juste finir ce que je fais pas.",
  "😪 Trop la flemme de te faire un accueil de ouf... salut, voilà.",
  "🥱 Salut... t'as l'air motivé, ça m'épuise d'avance.",
  "💤 Bon, salut. Fais pas de bruit, le groupe est calme.",
  "🎮 Yo... j'ai mis 10 secondes à me décider à taper ça. Salut.",
  "😪 Salut. Si c'est urgent, tant pis, j'ai la flemme de me presser.",
  "🥱 T'as dit bonjour... ok, bonjour. On peut passer à autre chose ?",
  "💤 Salut... je suis en mode économie d'énergie, sois bref.",
  "📱 Hey, salut. C'est déjà trop d'effort pour aujourd'hui.",
  "😪 Salut. Ne t'attends pas à ce que je me lève pour toi.",
  "🥱 Encore un message... salut. Bref.",
  "💤 Salut... j'ai envie de dormir, mais bon, te voilà.",
  "🎮 Salut. Passe-moi juste la manette imaginaire et tais-toi un peu.",
  "😪 Bonjour... *soupir*... voilà, c'est dit.",
  "🥱 Salut. Si t'as rien d'intéressant, je décroche.",
  "💤 Ok, salut. Je retourne dans mon coin.",
  "📱 Salut... même dire 'salut' ça me tire sur les épaules.",
  "😪 T'es encore là ? Bon, salut alors.",
  "🥱 Salut. C'est bon, j'ai répondu, je peux dormir maintenant ?"
];

module.exports = {
  config: {
    name: "salutations",
    aliases: ["salut", "yo", "bonjour", "cc", "wsh", "hey"],
    version: "1.0",
    author: "ᴄʀɪᴍsᴏɴ 🥷🪽",
    description: "Réponse nonchalante style Seishiro Nagi aux salutations.",
    category: "system",
    role: 0
  },

  onStart: async function ({ message, args }) {
    const state = args[0]?.toLowerCase();
    if (state === "on") {
      moduleStatus = true;
      return message.reply(formatNagi("😪 Mode salutations activé... ok, je vais répondre quand j'aurai la force."));
    }
    if (state === "off") {
      moduleStatus = false;
      return message.reply(formatNagi("💤 Mode salutations coupé... parfait, plus besoin de dire bonjour."));
    }
    return message.reply(formatNagi(`🥱 Statut : ${moduleStatus ? "ACTIVÉ 😪" : "DÉSACTIVÉ 💤"}\nUsage: salutations [on/off]`));
  },

  onChat: async function ({ message, event, api }) {
    if (!moduleStatus || !event.body || event.senderID === api.getCurrentUserID()) return;

    const text = event.body.toLowerCase();
    const isGreeting = /\b(salut|bonjour|coucou|cc|hey|hello|yo|wsh|slt)\b/i.test(text);

    if (isGreeting) {
      const rawMsg = responsesNagi[Math.floor(Math.random() * responsesNagi.length)];
      const formattedMsg = formatNagi(rawMsg);
      const randomIndex = Math.floor(Math.random() * 10) + 1;
      const imgPath = path.join(__dirname, "brayanImg", `kiyo${randomIndex}.jpg`);

      if (fs.existsSync(imgPath)) {
        return message.reply({
          body: formattedMsg,
          attachment: fs.createReadStream(imgPath)
        });
      }
      return message.reply(formattedMsg);
    }
  }
};
