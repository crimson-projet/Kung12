module.exports = {
	config: {
		name: "join",
		aliases: ["rejoindre"],
		version: "2.2.0",
		author: "Brayan Slyde",
		role: 2,
		countDown: 5,
		category: "admin",
		shortDescription: "Gérer les groupes du bot",
		longDescription: "Afficher les groupes du bot, ajouter un utilisateur à un groupe ou à tous les groupes, et faire quitter le bot d'un groupe.",
		guide: {
			fr:
				"{pn} : afficher les groupes\n" +
				"{pn} all : ajouter l'utilisateur à tous les groupes\n" +
				"{pn} del <numéro> : faire quitter le bot d'un groupe"
		}
	},

	onStart: async function ({ api, event, args, message }) {

		const header = "💤 𝑺𝑬𝑰𝑺𝑯𝑰𝑹𝑶 𝑵𝑨𝑮𝑰";
		const line = "━━━━━━━━━━━━━━━━━━━━━━";

		// ═════════════════════════════
		// 🗑️ FAIRE QUITTER LE BOT
		// ═════════════════════════════
		if (args[0]?.toLowerCase() === "del") {
			const targetNumber = parseInt(args[1]);

			if (!args[1] || isNaN(targetNumber)) {
				return message.reply(
					`${header}\n${line}\n` +
					`🥱 Numéro invalide... j'ai pas la force de deviner.\n\n` +
					`Utilisation : join del <numéro>\n` +
					`Exemple : join del 2\n` +
					`${line}`
				);
			}

			try {
				const inbox = await api.getThreadList(100, null, ["INBOX"]);

				const groupList = inbox.filter(
					group => group.isGroup && group.isSubscribed
				);

				const index = targetNumber - 1;

				if (index < 0 || index >= groupList.length) {
					return message.reply(
						`${header}\n${line}\n` +
						`😪 Le groupe numéro ${targetNumber} n'existe pas... regarde la liste au lieu de me fatiguer.\n` +
						`📊 Groupes disponibles : ${groupList.length}\n` +
						`${line}`
					);
				}

				const selectedGroup = groupList[index];
				const groupName =
					selectedGroup.name || "Groupe sans nom";

				await api.sendMessage(
					`😪 Bon, on m'a dit de partir... trop la flemme de rester de toute façon. Salut.`,
					selectedGroup.threadID
				);

				await api.removeUserFromGroup(
					api.getCurrentUserID(),
					selectedGroup.threadID
				);

				return message.reply(
					`${header}\n${line}\n` +
					`💤 𝐆𝐑𝐎𝐔𝐏𝐄 𝐐𝐔𝐈𝐓𝐓𝐄́ (𝐔𝐍 𝐒𝐎𝐔𝐂𝐈 𝐄𝐍 𝐌𝐎𝐈𝐍𝐒)\n\n` +
					`📌 Groupe : ${groupName}\n` +
					`🔢 Numéro : ${targetNumber}\n` +
					`${line}`
				);

			} catch (error) {
				console.error("[JOIN DEL]", error);

				return message.reply(
					`${header}\n${line}\n` +
					`🥱 J'ai pas réussi à quitter le groupe... même partir demande trop d'efforts.\n` +
					`${line}`
				);
			}
		}

		// ═════════════════════════════
		// 🌐 AJOUTER À TOUS LES GROUPES
		// ═════════════════════════════
		if (args[0]?.toLowerCase() === "all") {
			try {
				const inbox = await api.getThreadList(100, null, ["INBOX"]);

				const groupList = inbox.filter(
					group => group.isGroup && group.isSubscribed
				);

				if (groupList.length === 0) {
					return message.reply(
						`${header}\n${line}\n` +
						`💤 Aucun groupe disponible... tant mieux, rien à faire.\n` +
						`${line}`
					);
				}

				let success = 0;
				let failed = 0;

				for (const group of groupList) {
					try {
						await api.addUserToGroup(
							event.senderID,
							group.threadID
						);

						success++;
					} catch (error) {
						failed++;
					}
				}

				return message.reply(
					`${header}\n${line}\n` +
					`😪 𝐀𝐉𝐎𝐔𝐓 𝐆𝐋𝐎𝐁𝐀𝐋 (𝐂'𝐄́𝐓𝐀𝐈𝐓 𝐋𝐎𝐍𝐆)\n\n` +
					`👤 Utilisateur : ${event.senderID}\n` +
					`✅ Réussis : ${success}\n` +
					`🥱 Refusés : ${failed}\n` +
					`📊 Groupes traités : ${groupList.length}\n` +
					`${line}`
				);

			} catch (error) {
				console.error("[JOIN ALL]", error);

				return message.reply(
					`${header}\n${line}\n` +
					`😪 Ça a planté pendant l'ajout global... j'ai plus de batterie.\n` +
					`${line}`
				);
			}
		}

		// ═════════════════════════════
		// 📋 AFFICHER LES GROUPES
		// ═════════════════════════════
		try {
			const inbox = await api.getThreadList(100, null, ["INBOX"]);

			const groupList = inbox.filter(
				group => group.isGroup && group.isSubscribed
			);

			if (groupList.length === 0) {
				return message.reply(
					`${header}\n${line}\n` +
					`💤 Aucun groupe trouvé... je vais dormir.\n` +
					`${line}`
				);
			}

			let msg =
				`${header}\n` +
				`${line}\n` +
				`📋 𝐆𝐑𝐎𝐔𝐏𝐄𝐒 𝐃𝐈𝐒𝐏𝐎𝐍𝐈𝐁𝐋𝐄𝐒 (𝐅𝐀𝐈𝐒 𝐕𝐈𝐓𝐄)\n\n`;

			groupList.forEach((group, index) => {
				const name = group.name || "Groupe sans nom";

				const members = Array.isArray(group.participantIDs)
					? group.participantIDs.length
					: "?";

				msg +=
					`【 ${index + 1} 】 ${name}\n` +
					`     Membres : ${members}\n\n`;
			});

			msg +=
				`${line}\n` +
				`↳ Réponds avec le numéro du groupe si tu veux y aller.\n` +
				`↳ Exemple : 3\n\n` +
				`↳ ${getCommandExample("join all")}\n` +
				`${line}`;

			return message.reply(msg, (err, info) => {
				if (err) {
					console.error("[JOIN REPLY]", err);
					return;
				}

				global.GoatBot.onReply.set(info.messageID, {
					commandName: this.config.name,
					messageID: info.messageID,
					author: event.senderID,
					groupList: groupList.map(group => ({
						threadID: group.threadID,
						name: group.name || "Groupe sans nom"
					}))
				});
			});

		} catch (error) {
			console.error("[JOIN LIST]", error);

			return message.reply(
				`${header}\n${line}\n` +
				`🥱 Impossible de récupérer les groupes... bref, laisse tomber.\n` +
				`${line}`
			);
		}
	},

	// ═════════════════════════════
	// 💬 GESTION DE LA RÉPONSE
	// ═════════════════════════════
	onReply: async function ({ api, event, Reply, message }) {

		const { author, groupList } = Reply;

		const header = "💤 𝑺𝑬𝑰𝑺𝑯𝑰𝑹𝑶 𝑵𝑨𝑮𝑰";
		const line = "━━━━━━━━━━━━━━━━━━━━━━";

		if (event.senderID !== author) {
			return message.reply(
				`${header}\n${line}\n` +
				`🥱 Touche pas à ça, c'est pas ta sélection... j'ai pas envie de gérer deux personnes.\n` +
				`${line}`
			);
		}

		const choice = parseInt(
			(event.body || "").trim()
		);

		if (
			isNaN(choice) ||
			choice < 1 ||
			choice > groupList.length
		) {
			return message.reply(
				`${header}\n${line}\n` +
				`😪 Numéro invalide... mets un chiffre entre 1 et ${groupList.length}, fais un petit effort.\n` +
				`${line}`
			);
		}

		const targetGroup = groupList[choice - 1];
		const groupName = targetGroup.name || "Groupe sans nom";

		try {
			await api.addUserToGroup(
				event.senderID,
				targetGroup.threadID
			);

			await message.reply(
				`${header}\n${line}\n` +
				`😪 𝐀𝐉𝐎𝐔𝐓 𝐑𝐄́𝐔𝐒𝐒𝐈 (𝐕𝐎𝐈𝐋𝐀̀, 𝐂'𝐄𝐒𝐓 𝐅𝐀𝐈𝐓)\n\n` +
				`👤 Je t'ai mis dans :\n` +
				`「 ${groupName} 」\n\n` +
				`🔢 Groupe : ${choice}\n` +
				`${line}`
			);

		} catch (error) {
			console.error("[JOIN ADD]", error);

			await message.reply(
				`${header}\n${line}\n` +
				`🥱 Impossible de t'ajouter... j'ai pas la force de forcer Facebook.\n\n` +
				`Raisons probables :\n` +
				`• T'es déjà dedans\n` +
				`• Facebook bloque l'ajout\n` +
				`• Le groupe refuse les ajouts directs\n` +
				`• Le bot n'est plus dans le groupe\n` +
				`${line}`
			);
		}

		global.GoatBot.onReply.delete(Reply.messageID);
	}
};

function getCommandExample(command) {
	return `Utilise : ${command}`;
}
