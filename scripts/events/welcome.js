const { getTime, drive } = global.utils;

if (!global.temp.welcomeEvent) global.temp.welcomeEvent = {};

module.exports = {
	config: {
		name: "welcome",
		version: "2.2",
		author: " CRIMSON 🩵🪽",
		category: "events"
	},

	langs: {
		vi: {
			session1: "sáng",
			session2: "trưa",
			session3: "chiều",
			session4: "tối",
			welcomeMessage: "✨ Cảm ơn bạn đã mời tôi vào nhóm!\n⚡ Prefix bot: %1\n🔎 Để xem danh sách lệnh hãy nhập: %1help",
			multiple1: "mới",
			multiple2: "các tân binh",
			defaultWelcomeMessage: "{userName}"
		},
		en: {
			session1: "morning",
			session2: "noon",
			session3: "afternoon",
			session4: "evening",
			welcomeMessage: "Thank you for inviting me to the group!\nBot prefix: %1\nTo view the list of commands, please enter: %1help",
			multiple1: "newbie",
			multiple2: "newbies",
			defaultWelcomeMessage: "{userName}"
		},
		fr: {
			session1: "matin",
			session2: "midi",
			session3: "après-midi",
			session4: "soir",
			welcomeMessage: "✨ Merci de m'avoir ajouté au groupe !\n⚡ Préfixe bot: %1\n🔎 Pour voir les commandes: %1help",
			multiple1: "ce novice",
			multiple2: "ces novices",
			defaultWelcomeMessage: "{userNameTag}"
		}
	},

	onStart: async ({ threadsData, message, event, api, getLang }) => {
		if (event.logMessageType !== "log:subscribe") return;

		const { threadID, logMessageData } = event;
		const { addedParticipants } = logMessageData;
		const hours = getTime("HH");
		const prefix = global.utils.getPrefix(threadID);
		const nickNameBot = global.GoatBot.config.nickNameBot;

		if (addedParticipants.some(user => user.userFbId === api.getCurrentUserID())) {
			if (nickNameBot) api.changeNickname(nickNameBot, threadID, api.getCurrentUserID());
			return message.send(getLang("welcomeMessage", prefix));
		}

		if (!global.temp.welcomeEvent[threadID]) {
			global.temp.welcomeEvent[threadID] = { joinTimeout: null, dataAddedParticipants: [] };
		}

		global.temp.welcomeEvent[threadID].dataAddedParticipants.push(...addedParticipants);

		clearTimeout(global.temp.welcomeEvent[threadID].joinTimeout);

		global.temp.welcomeEvent[threadID].joinTimeout = setTimeout(async () => {
			const threadData = await threadsData.get(threadID);
			if (threadData.settings.sendWelcomeMessage === false) return;

			const dataAddedParticipants = global.temp.welcomeEvent[threadID].dataAddedParticipants;
			const bannedUsers = threadData.data.banned_ban || [];
			const threadName = threadData.threadName;

			let newMembers = [], mentions = [];
			let isMultiple = dataAddedParticipants.length > 1;

			for (const user of dataAddedParticipants) {
				if (bannedUsers.some(banned => banned.id === user.userFbId)) continue;
				newMembers.push(user.fullName);
				mentions.push({ tag: user.fullName, id: user.userFbId });
			}

			if (newMembers.length === 0) return;

			const adderID = event.author;
			const adderInfo = await api.getUserInfo(adderID);
			const adderName = adderInfo[adderID]?.name || "Quelqu'un";
			mentions.push({ tag: adderName, id: adderID });

			// Répliques d'accueil style Seishiro Nagi (flemme absolue, nonchalant, génie paresseux)
			const nagiWelcomeQuotes = [
				"😪 {userNameTag} vient d'arriver dans {boxName}... Quelle flemme de devoir accueillir quelqu'un.",
				"🎮 Salut {userNameTag}. Je jouais tranquillement sur mon téléphone, fais pas trop de bruit dans {boxName}.",
				"💤 Oh, {multiple} ({userNameTag})... Bienvenue dans {boxName}, je suppose. C'est fatiguant de parler.",
				"⚽ {userNameTag} entre dans {boxName}. Si tu joues, essaie de ne pas me faire courir pour rien.",
				"🥱 Il est {time}h ({session}) et je dois déjà dire bonjour à {userNameTag}... Quelle galère.",
				"📱 Bienvenue dans {boxName}, {userNameTag}. Reo m'a dit qu'il fallait être poli, alors... voilà.",
				"😪 Un nouveau ? {userNameTag}... J'espère que tu vas pas me donner trop de travail dans {boxName}.",
				"💤 {userNameTag} rejoint {boxName}. Bref, installe-toi, moi je retourne dormir.",
				"🎮 Hey {userNameTag}. {boxName} est plutôt calme, garde ton énergie, ça me fatigue rien que de te regarder.",
				"⚽ {userNameTag} débarque à {time}h. Fais comme chez toi dans {boxName}, c'est trop d'efforts d'expliquer les règles.",
				"🥱 Ah, {userNameTag}... Bienvenue. Faire un discours d'accueil, c'est vraiment trop relou.",
				"😪 {multiple} comme {userNameTag} arrive dans {boxName}. J'ai la flemme de bouger, alors considère ça comme un accueil.",
				"📱 Salut {userNameTag}. Si t'as besoin d'un truc dans {boxName}, demande à quelqu'un d'autre, j'ai pas la force.",
				"💤 {userNameTag} entre dans le groupe... *bâille*... Bienvenue dans {boxName}.",
				"⚽ T'as l'air motivé {userNameTag}... Rien que d'y penser, ça m'épuise. Bienvenue dans {boxName}.",
				"🥱 Encore une notification... Ah, c'est juste {userNameTag} qui rejoint {boxName}. Salut.",
				"😪 Bienvenue {userNameTag}. On fait le minimum syndical ici, pas besoin de se fatiguer pour rien.",
				"🎮 {userNameTag} vient d'intégrer {boxName}. Je te souhaite la bienvenue... voilà, c'est fait, je retourne sur mon jeu.",
				"💤 Il est {time}h ({session}), c'est pas une heure pour accueillir {userNameTag}... Enfin, bienvenue dans {boxName}.",
				"⚽ {userNameTag} arrive dans {boxName}. Passe-moi juste le ballon si t'es fort, j'ai la flemme de dribbler.",
				"🥱 Salut {userNameTag}. {adderName} t'a ramené ici, donc c'est lui qui gère, moi je fais une pause.",
				"😪 {userNameTag}... Bienvenue dans {boxName}. Désolé si j'ai l'air mort, j'ai juste zéro énergie.",
				"📱 Oh, {userNameTag} est là. Cool. Bienvenue dans {boxName}, maintenant laisse-moi finir ma partie.",
				"💤 {userNameTag} rejoint l'équipe. Pas besoin de faire compliqué, pose-toi juste dans {boxName}.",
				"⚽ Bienvenue dans {boxName}, {userNameTag}. Si c'est trop fatigant, je me casse."
			];

			const randomQuote = nagiWelcomeQuotes[Math.floor(Math.random() * nagiWelcomeQuotes.length)];

			const sessionName = hours <= 10 ?
				getLang("session1") :
				hours <= 12 ?
					getLang("session2") :
					hours <= 18 ?
						getLang("session3") :
						getLang("session4");

			const membersFormatted = newMembers.join(", ");

			let quoteFormatted = randomQuote
				.replace(/\{userNameTag\}|\{userName\}/g, membersFormatted)
				.replace(/\{boxName\}|\{threadName\}/g, threadName)
				.replace(/\{multiple\}/g, isMultiple ? getLang("multiple2") : getLang("multiple1"))
				.replace(/\{time\}/g, hours)
				.replace(/\{session\}/g, sessionName)
				.replace(/\{adderName\}/g, adderName);

			const endEmoji = isMultiple ? "💤" : "😪";

			// Encadrement nonchalant style Seishiro Nagi
			const welcomeMessage = `━━━ 💤 𝗦𝗘𝗜𝗦𝗛𝗜𝗥𝗢 𝗡𝗔𝗚𝗜 💤 ━━━\n\n${quoteFormatted}\n\n🥱 𝗔𝗷𝗼𝘂𝘁𝗲́ 𝗽𝗮𝗿: ${adderName}\n🕐 𝗛𝗲𝘂𝗿𝗲: ${hours}h (${sessionName})\n🎮 𝗚𝗿𝗼𝘂𝗽𝗲: ${threadName} ${endEmoji}\n\n━━━━━━━━━━━━━━━━━━━━━━━━`;

			let form = {
				body: welcomeMessage,
				mentions: mentions
			};

			if (threadData.data.welcomeAttachment) {
				const files = threadData.data.welcomeAttachment;
				const attachments = files.map(file => drive.getFile(file, "stream"));

				form.attachment = (await Promise.allSettled(attachments))
					.filter(({ status }) => status === "fulfilled")
					.map(({ value }) => value);
			}

			message.send(form);
			delete global.temp.welcomeEvent[threadID];
		}, 1500);
	}
};
