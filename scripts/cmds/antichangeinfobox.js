const { getStreamFromURL, uploadImgbb } = global.utils;

module.exports = {
	config: {
		name: "antichangeinfobox",
		version: "2.0",
		author: "CRIMSON 🩵🪽",
		countDown: 5,
		role: 0,
		description: "Active ou désactive la protection des informations du groupe (mode Nagi).",
		category: "box chat",
		guide: {
			fr: "{pn} avt [on/off] : protéger l'avatar du groupe"
				+ "\n{pn} name [on/off] : protéger le nom du groupe"
				+ "\n{pn} nickname [on/off] : protéger les surnoms"
				+ "\n{pn} theme [on/off] : protéger le thème"
				+ "\n{pn} emoji [on/off] : protéger l'emoji du groupe"
		}
	},

	langs: {
		fr: {
			header: "💤 𝑺𝑬𝑰𝑺𝑯𝑰𝑹𝑶 𝑵𝑨𝑮𝑰\n━━━━━━━━━━━━━━━━━━━━━━",
			antiChangeAvatarOn: "😪 Protection de l'avatar activée... ok, qu'on me laisse tranquille.",
			antiChangeAvatarOff: "💤 Protection de l'avatar coupée... moins de trucs à surveiller.",
			missingAvt: "🥱 Y a même pas d'avatar sur ce groupe... j'ai pas la force de chercher.",
			antiChangeNameOn: "😪 Protection du nom activée... bref, touche pas au titre.",
			antiChangeNameOff: "💤 Protection du nom désactivée... fais ce que tu veux, j'ai la flemme.",
			antiChangeNicknameOn: "😪 Protection des surnoms activée... gardez vos noms tranquilles.",
			antiChangeNicknameOff: "💤 Protection des surnoms coupée... je retourne sur mon jeu.",
			antiChangeThemeOn: "😪 Protection du thème activée... le thème bouge plus.",
			antiChangeThemeOff: "💤 Protection du thème désactivée... ok, tant pis.",
			antiChangeEmojiOn: "😪 Protection de l'emoji activée... pas besoin de changer ça.",
			antiChangeEmojiOff: "💤 Protection de l'emoji coupée... je dors.",
			antiChangeAvatarAlreadyOn: "🥱 Quelqu'un a touché à l'avatar... pff, je remets ça vite fait.",
			antiChangeAvatarAlreadyOnButMissingAvt: "😪 Impossible de remettre l'avatar... y a aucune image de référence, j'ai pas l'énergie de deviner.",
			antiChangeNameAlreadyOn: "🥱 On a changé le nom du groupe... trop relou, je remets l'ancien.",
			antiChangeNicknameAlreadyOn: "😪 Un surnom a changé... bon, je remets comme avant, ça me fatigue.",
			antiChangeThemeAlreadyOn: "🥱 Quelqu'un a changé le thème... laisse-moi dormir, je remets.",
			antiChangeEmojiAlreadyOn: "😪 L'emoji a bougé... allez, je remets celui d'avant.",
			invalidType: "🥱 C'est quoi ce type... mets avt, name, nickname, theme ou emoji, j'ai la flemme de deviner.",
			invalidState: "😪 Mets on ou off... taper ce message m'a déjà fatigué."
		}
	},

	onStart: async function ({ message, event, args, threadsData, getLang }) {
		const { threadID } = event;
		const type = (args[0] || "").toLowerCase();
		const state = (args[1] || "").toLowerCase();

		if (!["on", "off"].includes(state))
			return message.reply(`${getLang("header")}\n${getLang("invalidState")}`);

		const keyMap = {
			avt: "avatar",
			avatar: "avatar",
			image: "avatar",
			name: "name",
			nickname: "nickname",
			theme: "theme",
			emoji: "emoji"
		};

		const key = keyMap[type];
		if (!key)
			return message.reply(`${getLang("header")}\n${getLang("invalidType")}`);

		const data = await threadsData.get(threadID, "data.antiChangeInfoBox", {});

		if (state === "off") {
			delete data[key];
			await threadsData.set(threadID, data, "data.antiChangeInfoBox");
			return message.reply(`${getLang("header")}\n${getLang(`antiChange${key[0].toUpperCase()}${key.slice(1)}Off`)}`);
		}

		let savedValue;

		switch (key) {
			case "avatar": {
				const { imageSrc } = await threadsData.get(threadID);
				if (!imageSrc)
					return message.reply(`${getLang("header")}\n${getLang("missingAvt")}`);

				const uploaded = await uploadImgbb(imageSrc);
				savedValue = uploaded.image.url;
				break;
			}
			case "name": {
				const { threadName } = await threadsData.get(threadID);
				savedValue = threadName;
				break;
			}
			case "nickname": {
				const { members } = await threadsData.get(threadID);
				savedValue = Object.fromEntries(
					members.map(user => [user.userID, user.nickname])
				);
				break;
			}
			case "theme": {
				const { threadThemeID } = await threadsData.get(threadID);
				savedValue = threadThemeID;
				break;
			}
			case "emoji": {
				const { emoji } = await threadsData.get(threadID);
				savedValue = emoji;
				break;
			}
		}

		data[key] = savedValue;
		await threadsData.set(threadID, data, "data.antiChangeInfoBox");

		return message.reply(
			`${getLang("header")}\n${getLang(`antiChange${key[0].toUpperCase()}${key.slice(1)}On`)}`
		);
	},

	onEvent: async function ({ message, event, threadsData, role, api, getLang }) {
		const { threadID, logMessageType, logMessageData, author } = event;

		const eventMap = {
			"log:thread-image": "avatar",
			"log:thread-name": "name",
			"log:user-nickname": "nickname",
			"log:thread-color": "theme",
			"log:thread-icon": "emoji"
		};

		const key = eventMap[logMessageType];
		if (!key)
			return;

		const data = await threadsData.get(threadID, "data.antiChangeInfoBox", {});
		if (!Object.prototype.hasOwnProperty.call(data, key))
			return;

		return async function () {
			const botID = api.getCurrentUserID();

			if (role >= 1 || author === botID) {
				switch (key) {
					case "avatar": {
						const imageSrc = logMessageData.url;
						if (!imageSrc) {
							await threadsData.set(threadID, "REMOVE", "data.antiChangeInfoBox.avatar");
							return;
						}
						const uploaded = await uploadImgbb(imageSrc);
						await threadsData.set(threadID, uploaded.image.url, "data.antiChangeInfoBox.avatar");
						break;
					}
					case "name":
						await threadsData.set(threadID, logMessageData.name, "data.antiChangeInfoBox.name");
						break;
					case "nickname":
						await threadsData.set(threadID, logMessageData.nickname, `data.antiChangeInfoBox.nickname.${logMessageData.participant_id}`);
						break;
					case "theme":
						await threadsData.set(threadID, logMessageData.theme_id, "data.antiChangeInfoBox.theme");
						break;
					case "emoji":
						await threadsData.set(threadID, logMessageData.thread_icon, "data.antiChangeInfoBox.emoji");
						break;
				}
				return;
			}

			message.reply(`${getLang("header")}\n${getLang(`antiChange${key[0].toUpperCase()}${key.slice(1)}AlreadyOn`)}`);

			try {
				switch (key) {
					case "avatar":
						if (data.avatar === "REMOVE")
							return message.reply(`${getLang("header")}\n${getLang("antiChangeAvatarAlreadyOnButMissingAvt")}`);
						await api.changeGroupImage(await getStreamFromURL(data.avatar), threadID);
						break;
					case "name":
						await api.setTitle(data.name, threadID);
						break;
					case "nickname": {
						const id = logMessageData.participant_id;
						const nickname = data.nickname[id];
						if (nickname !== undefined)
							await api.changeNickname(nickname, threadID, id);
						break;
					}
					case "theme":
						await api.changeThreadColor(data.theme || "196241301102133", threadID);
						break;
					case "emoji":
						await api.changeThreadEmoji(data.emoji, threadID);
						break;
				}
			}
			catch (error) {
				console.error("[antichangeinfobox] Erreur de restauration (flemme) :", error);
			}
		};
	}
};
