const fs = require("fs-extra");
const { utils } = global;

const spamTracker = new Map();

// 25 phrases pour la première demande de préfixe (mode Nagi)
const normalNagiReplies = [
	"😪 Regarde juste là, %1... j'ai la flemme de te l'expliquer deux fois :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4. Maintenant laisse-moi dormir.",
	"🥱 Tu veux le préfixe, %1 ? Tiens, ça m'épuise de taper tout ça :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"💤 Sérieux %1, tu pouvais pas regarder plus haut ? Bref :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4. C'est bon, je retourne sur mon jeu.",
	"📱 Tiens %1, note-le quelque part, j'aurai pas la force de le redire :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"😪 Encore une question... Voilà les infos, %1 :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🥱 %1, tu me fais bouger les doigts pour rien. Tiens :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"💤 Pff... Tiens ton préfixe, %1. Faire un effort pour chercher c'est trop dur ?\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🎮 J'étais en pleine partie, %1... Voilà :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"😪 Tu demandes le préfixe alors que c'est tout simple, %1 :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🥱 C'est la dernière fois que je réponds aussi vite, %1 :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"💤 Réveille-toi un peu, %1. Voilà ce que tu cherches :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"📱 %1, regarde l'écran deux secondes et retiens :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4. Trop fatiguant.",
	"😪 Reo m'a dit qu'il fallait aider les gens, alors tiens, %1 :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🥱 Voilà les infos, %1. Me dis pas que t'as déjà oublié :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"💤 M'obliger à répondre pour ça, %1... quelle galère :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🎮 T'as zéro énergie pour chercher par toi-même, %1. Moi non plus, alors lis vite :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"😪 Service minimum accordé, %1. Lis et débrouille-toi :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🥱 %1, voilà de quoi lancer tes commandes sans me déranger :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"💤 Tiens %1. C'est fatiguant d'être un bot...\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"📱 C'est la base, %1, même en dormant je le sais :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"😪 Tu me réveilles juste pour ça, %1 ? Sérieux...\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🥱 Lève un peu les yeux, %1, tout est là :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"💤 Voilà la config, %1. N'espère pas un long discours, j'ai la flemme :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"🎮 %1, retiens ça une bonne fois pour toutes :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4.",
	"😪 Fin de la pause... Tiens, %1, et laisse-moi tranquille :\n➥ 🌐 Global : %2\n➥ 💬 Ce groupe : %3\nBot : %4."
];

// 50 phrases anti-spam (mode Nagi)
const nagiReplies = [
	"😪 %1, tu le fais exprès ou t'as la mémoire d'un poisson rouge ? Je viens de te le donner... j'ai trop la flemme de répéter.",
	"🥱 Encore toi, %1 ? Arrête de spammer, ça me fatigue rien que de voir les notifications.",
	"💤 %1, répéter le même mot en boucle ça demande trop d'énergie. Regarde juste au-dessus et dors.",
	"📱 T'as besoin que je te le dise combien de fois, %1 ? Lis le message d'avant, j'ai pas la force.",
	"😪 Incapable de retenir un seul caractère, %1... C'est épuisant de te parler.",
	"🥱 %1, ne me force pas à gaspiller ma batterie pour tes spams inutiles.",
	"💤 C'est censé être drôle, %1 ? Moi ça me donne juste envie de faire une sieste.",
	"🎮 %1, tu spammes parce que t'as rien à faire ? Joue à un jeu plutôt, laisse-moi tranquille.",
	"😪 T'as le cerveau en mode économie d'énergie ou quoi, %1 ? Lis plus haut.",
	"🥱 %1, pose ton téléphone deux minutes si c'est pour écrire la même chose en boucle.",
	"💤 Même en dormant j'aurais déjà compris, %1. Tu fais quoi là ?",
	"📱 Encore, %1 ? Ta présence dans mes notifs est déjà une corvée, n'en rajoute pas.",
	"😪 C'est bien %1, continue... moi je réponds plus après ça, trop relou.",
	"🥱 %1, t'as vraiment trop d'énergie à perdre pour taper 'prefix' autant de fois.",
	"💤 Le préfixe n'a pas changé depuis 5 secondes, %1. Lève les yeux.",
	"🎮 Je suis pas là pour faire la répétition générale, %1. Débrouille-toi avec le message au-dessus.",
	"😪 %1, tu crois vraiment que le préfixe va changer si tu spammes ? Quelle flemme...",
	"🥱 Zéro effort de lecture, %1. Tout est écrit juste au-dessus de ton message.",
	"💤 Garde ton énergie pour respirer, %1, arrête de spammer.",
	"📱 C'est fatigant à ce stade, %1. Arrête de faire vibrer le chat pour rien.",
	"😪 %1, tu me donnes mal à la tête avec tes répétitions.",
	"🥱 Je t'ai déjà répondu, %1. Si t'as la flemme de scroller, moi j'ai la flemme de t'aider.",
	"💤 Tu cherches quoi, %1 ? Parce que si c'est une discussion, j'ai pas le temps, je dors.",
	"🎮 Tes spams sont aussi lents que Reo quand il m'explique une tactique, %1.",
	"😪 %1, tu penses vraiment que je vais te le réécrire gentiment ? Non, trop dur.",
	"🥱 Regarde l'historique du chat au lieu de me fatiguer, %1.",
	"💤 T'as aucune patience, %1. Remonte d'un message, c'est pas si loin.",
	"📱 Encore un effort %1 et je me mets en mode avion.",
	"😪 Ton insistance m'épuise, %1. Le préfixe est toujours le même.",
	"🥱 %1, tu perds ton temps, et pire encore, tu me fais perdre mon temps de sieste.",
	"💤 Incapable de retenir un truc aussi court, %1... C'est triste.",
	"🎮 %1, tu fais exprès ou ton écran est cassé ?",
	"😪 Sérieusement %1 ? Tu comptes faire ça toute la journée ? Moi je décroche.",
	"🥱 Rien que de te voir spammer, ça me donne envie de bâiller, %1.",
	"💤 Fais un petit effort pour lire ce qui est déjà écrit, %1. Juste un tout petit.",
	"📱 Chaque 'prefix' que tu envoies me retire 1% de batterie sociale, %1.",
	"😪 %1, y a rien de nouveau. Lève les yeux et lis.",
	"🥱 Tu t'enfonces, %1. Arrête de taper 'prefix' et va te reposer.",
	"💤 %1, tu veux que je te fasse un dessin ? Parce que j'ai clairement pas la force.",
	"🎮 Inutile de forcer %1, je ne le réécrirai pas.",
	"😪 Si tu mettais autant d'énergie à lire qu'à spammer, %1, on gagnerait du temps.",
	"🥱 %1, t'es juste un générateur de notifications inutiles là.",
	"💤 Encore la même chose, %1... Quelle monotonie.",
	"📱 Je t'ai déjà donné l'info, %1. Fais l'effort de bouger ton pouce vers le haut.",
	"😪 Répéter sans lire, c'est vraiment trop fatiguant à regarder, %1.",
	"🥱 %1, tu fatigues tout le monde. Passe à autre chose.",
	"💤 Ton niveau d'attention est à plat, %1, exactement comme ma batterie.",
	"🎮 %1, tu spammes 'prefix' parce que t'as oublié comment on joue ?",
	"😪 Chut %1... et regarde le message juste au-dessus.",
	"🥱 J'abandonne avec toi, %1. Démerde-toi avec ce qu'il y a plus haut, je vais dormir."
];

function formatNagi(text) {
	return `💤 𝑺𝑬𝑰𝑺𝑯𝑰𝑹𝑶 𝑵𝑨𝑮𝑰
━━━━━━━━━━━━━━━━━━━━━━
${text}`;
}

module.exports = {
	config: {
		name: "prefix",
		version: "2.1",
		author: "CRIMSON 🩵🪽",
		countDown: 5,
		role: 0,
		description: "Changer le préfixe de commande du bot dans votre groupe ou dans tout le système",
		category: "config",
		guide: {
			fr: "   {pn} <nouveau préfixe> : change le préfixe dans votre groupe\n"
				+ "   {pn} <nouveau préfixe> -g : change le préfixe dans tout le système (admin bot)\n"
				+ "   {pn} reset : réinitialise le préfixe du groupe"
		}
	},

	langs: {
		vi: {
			reset: "Đã reset prefix của bạn về mặc định: %1",
			onlyAdmin: "Chỉ admin mới có thể thay đổi prefix hệ thống bot",
			confirmGlobal: "Vui lòng thả cảm xúc bất kỳ vào tin nhắn này để xác nhận thay đổi prefix của toàn bộ hệ thống bot",
			confirmThisThread: "Vui lòng thả cảm xúc bất kỳ vào tin nhắn này để xác nhận thay đổi prefix trong nhóm chat của bạn",
			successGlobal: "Đã thay đổi prefix hệ thống bot thành: %1",
			successThisThread: "Đã thay đổi prefix trong nhóm chat của bạn thành: %1"
		},
		en: {
			reset: "Your prefix reset to default: %1",
			onlyAdmin: "Only admin can change prefix of system bot",
			confirmGlobal: "Please react to this message to confirm change prefix of system bot",
			confirmThisThread: "Please react to this message to confirm change prefix in your box chat",
			successGlobal: "Changed prefix of system bot to: %1",
			successThisThread: "Changed prefix in your box chat to: %1"
		},
		fr: {
			reset: "😪 Préfixe réinitialisé : %1... voilà, c'est fait.",
			onlyAdmin: "🥱 Seul un admin bot peut toucher au préfixe système, j'ai pas la force de discuter.",
			confirmGlobal: "💤 Réagis à ce message pour confirmer le changement global (fais vite, j'ai la flemme).",
			confirmThisThread: "💤 Réagis à ce message pour confirmer le changement dans ce groupe.",
			successGlobal: "😪 Préfixe système changé en : %1",
			successThisThread: "😪 Préfixe du groupe changé en : %1"
		}
	},

	onStart: async function ({ message, role, args, commandName, event, threadsData, getLang }) {
		if (!args[0])
			return message.SyntaxError();

		if (args[0] === 'reset') {
			await threadsData.set(event.threadID, null, "data.prefix");
			return message.reply(getLang("reset", global.GoatBot.config.prefix));
		}

		const newPrefix = args[0];
		const formSet = {
			commandName,
			author: event.senderID,
			newPrefix
		};

		if (args[1] === "-g") {
			if (role < 2) return message.reply(getLang("onlyAdmin"));
			formSet.setGlobal = true;
		} else {
			formSet.setGlobal = false;
		}

		return message.reply(args[1] === "-g" ? getLang("confirmGlobal") : getLang("confirmThisThread"), (err, info) => {
			formSet.messageID = info.messageID;
			global.GoatBot.onReaction.set(info.messageID, formSet);
		});
	},

	onReaction: async function ({ message, threadsData, event, Reaction, getLang }) {
		const { author, newPrefix, setGlobal } = Reaction;
		if (event.userID !== author) return;

		if (setGlobal) {
			global.GoatBot.config.prefix = newPrefix;
			fs.writeFileSync(global.client.dirConfig, JSON.stringify(global.GoatBot.config, null, 2));
			return message.reply(getLang("successGlobal", newPrefix));
		} else {
			await threadsData.set(event.threadID, newPrefix, "data.prefix");
			return message.reply(getLang("successThisThread", newPrefix));
		}
	},

	onChat: async function ({ event, message, usersData }) {
		if (event.body && event.body.toLowerCase() === "prefix") {
			const userId = event.senderID;
			const key = `${event.threadID}_${userId}`;
			const userName = await usersData.getName(userId);

			const realBotName = global.GoatBot.config.nickNameBot || global.GoatBot.config.nameBot || "NAGI BOT";

			// Cas : SPAM
			if (spamTracker.has(key)) {
				const randomTemplate = nagiReplies[Math.floor(Math.random() * nagiReplies.length)];
				const rawReply = randomTemplate.replace(/%1/g, userName);
				return message.reply(formatNagi(rawReply));
			}

			// Tracker activé pour 30s
			spamTracker.set(key, true);
			setTimeout(() => spamTracker.delete(key), 30000);

			// Cas : PREMIÈRE DEMANDE
			const globalPrefix = global.GoatBot.config.prefix || "/";
			const threadPrefix = utils.getPrefix(event.threadID) || globalPrefix;

			const randomNormalTemplate = normalNagiReplies[Math.floor(Math.random() * normalNagiReplies.length)];
			
			const rawPrefixMsg = randomNormalTemplate
				.replace(/%1/g, userName)
				.replace(/%2/g, globalPrefix)
				.replace(/%3/g, threadPrefix)
				.replace(/%4/g, realBotName);

			return message.reply(formatNagi(rawPrefixMsg));
		}
	}
};
