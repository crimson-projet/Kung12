const FRAME = "💤 𝑺𝑬𝑰𝑺𝑯𝑰𝑹𝑶 𝑵𝑨𝑮𝑰\n━━━━━━━━━━━━━━━━━━━━━━";

function nagi(title, body) {
	return `${FRAME}\n🥱 ${title}\n${body}`;
}

function sleep(time) {
	return new Promise((resolve) => setTimeout(resolve, time));
}

const frenchLang = {
	needAdmin: nagi(
		"ADMIN REQUIS (PAS LA FORCE)",
		"😪 Mets-moi admin du groupe d'abord... sinon j'ai aucun pouvoir pour virer qui que ce soit, et j'ai la flemme d'essayer pour rien."
	),
	menu: nagi(
		"MENU FILTERUSER (FLEMME)",
		"🥱 Tu veux faire du tri dans le groupe ? OK, fais vite :\n\n" +
			"👻 filteruser <nombre> : vire ceux qui ont moins de X messages (ex: filteruser 5)\n" +
			"💀 filteruser die : vire direct les comptes morts ou bloqués\n\n" +
			"💤 Pense à me mettre admin avant, sinon je bouge pas."
	),
	confirm: nagi(
		"CONFIRMATION DU TRI",
		"😪 T'es sûr que tu veux virer tous ceux qui ont moins de %1 message(s) ? Ça va me demander des efforts...\n\n💤 Réagis à ce message avec un emoji pour confirmer, sinon je reste couché."
	),
	kickByBlock: "🥱 Voilà, j'ai viré %1 compte(s) mort(s) ou bloqué(s)... c'était fatigant.",
	kickByMsg: "😪 Tri terminé... j'ai viré %1 fantôme(s) avec moins de %2 message(s). Je vais me reposer.",
	kickError: "💤 J'ai pas réussi à virer %1 membre(s) (trop d'efforts) :\n%2",
	noBlock: nagi(
		"RIEN À FAIRE",
		"😪 Aucun compte mort ou bloqué ici... tant mieux, j'ai rien eu à faire."
	),
	noMsg: nagi(
		"PERSONNE À VIRER",
		"💤 Zéro fantôme avec moins de %1 message(s)... parfait, je retourne dormir."
	)
};

module.exports = {
	config: {
		name: "filteruser",
		version: "1.6",
		author: "NTKhang",
		countDown: 5,
		role: 1,
		description: {
			fr: "Trie les membres du groupe selon leur nombre de messages ou les comptes bloqués, style Seishiro Nagi",
			en: "Trie les membres du groupe selon leur nombre de messages ou les comptes bloqués, style Seishiro Nagi"
		},
		category: "box chat",
		guide: {
			fr: "   {pn} [<nombre de messages> | die]",
			en: "   {pn} [<nombre de messages> | die]"
		}
	},

	langs: {
		fr: frenchLang,
		en: frenchLang
	},

	onStart: async function ({ api, args, threadsData, message, event, commandName, getLang }) {
		if (!args[0])
			return message.reply(getLang("menu"));

		const threadData = await threadsData.get(event.threadID);
		if (!threadData.adminIDs.includes(api.getCurrentUserID()))
			return message.reply(getLang("needAdmin"));

		if (!isNaN(args[0])) {
			message.reply(getLang("confirm", args[0]), (err, info) => {
				global.GoatBot.onReaction.set(info.messageID, {
					author: event.senderID,
					messageID: info.messageID,
					minimum: Number(args[0]),
					commandName
				});
			});
		}
		else if (args[0].toLowerCase() == "die") {
			const threadData = await api.getThreadInfo(event.threadID);
			const membersBlocked = threadData.userInfo.filter(user => user.type !== "User");
			const errors = [];
			const success = [];
			for (const user of membersBlocked) {
				if (user.type !== "User" && !threadData.adminIDs.some(id => id == user.id)) {
					try {
						await api.removeUserFromGroup(user.id, event.threadID);
						success.push(user.id);
					}
					catch (e) {
						errors.push(user.name);
					}
					await sleep(700);
				}
			}

			let msg = "";
			if (success.length > 0)
				msg += `${getLang("kickByBlock", success.length)}\n`;
			if (errors.length > 0)
				msg += `${getLang("kickError", errors.length, errors.join("\n"))}\n`;
			if (msg == "")
				return message.reply(getLang("noBlock"));
			message.reply(nagi("RÉSULTAT DU TRI", msg.trim()));
		}
		else
			return message.reply(getLang("menu"));
	},

	onReaction: async function ({ api, Reaction, event, threadsData, message, getLang }) {
		const { minimum = 1, author } = Reaction;
		if (event.userID != author)
			return;
		const threadData = await threadsData.get(event.threadID);
		const botID = api.getCurrentUserID();
		const membersCountLess = threadData.members.filter(member =>
			member.count < minimum
			&& member.inGroup == true
			&& member.userID != botID
			&& !threadData.adminIDs.some(id => id == member.userID)
		);
		const errors = [];
		const success = [];
		for (const member of membersCountLess) {
			try {
				await api.removeUserFromGroup(member.userID, event.threadID);
				success.push(member.userID);
			}
			catch (e) {
				errors.push(member.name);
			}
			await sleep(700);
		}

		let msg = "";
		if (success.length > 0)
			msg += `${getLang("kickByMsg", success.length, minimum)}\n`;
		if (errors.length > 0)
			msg += `${getLang("kickError", errors.length, errors.join("\n"))}\n`;
		if (msg == "")
			return message.reply(getLang("noMsg", minimum));
		message.reply(nagi("RÉSULTAT DU TRI", msg.trim()));
	}
};
