const { getTime, drive } = global.utils;

module.exports = {
	config: {
		name: "leave",
		version: "1.7",
		author: "NTKhang",
		editor: "Camille Uchiha 🍓 x Seishiro Nagi",
		category: "events"
	},

	langs: {
		vi: {
			session1: "sáng",
			session2: "trưa",
			session3: "chiều",
			session4: "tối",
			leaveType1: "tự rời",
			leaveType2: "bị kick",
			defaultLeaveMessage: "{userName} đã {type} khỏi nhóm"
		},
		en: {
			session1: "morning",
			session2: "noon",
			session3: "afternoon",
			session4: "evening",
			leaveType1: "left",
			leaveType2: "was kicked from",
			defaultLeaveMessage: "{userName} {type} the group"
		},
		fr: {
			session1: "Matin",
			session2: "Midi",
			session3: "Après-midi",
			session4: "Soir",
			leaveType1: "a eu la flemme et est parti de",
			leaveType2: "s'est fait virer sans effort de",
			defaultLeaveMessage: `{userNameTag}`
		}
	},

	onStart: async ({ threadsData, message, event, api, usersData, getLang }) => {
		if (event.logMessageType == "log:unsubscribe") {
			const { threadID } = event;
			const threadData = await threadsData.get(threadID);
			
			if (!threadData.settings.sendLeaveMessage)
				return;

			const { leftParticipantFbId } = event.logMessageData;
			
			if (leftParticipantFbId == api.getCurrentUserID())
				return;

			const hours = getTime("HH");
			const threadName = threadData.threadName;
			const userName = await usersData.getName(leftParticipantFbId);

			const isSelfLeave = leftParticipantFbId == event.author;

			// 25 phrases pour départ volontaire (mode Seishiro Nagi)
			const selfLeaveQuotes = [
				"😪 {userNameTag} s'est barré de {boxName}. Honnêtement, je comprends, rester ici demande trop d'énergie.",
				"💤 Oh, {userNameTag} est parti... Bref, j'ai même pas la force de le retenir.",
				"🎮 {userNameTag} a quitté le groupe. Moins de notifications sur mon téléphone, c'est parfait.",
				"🥱 Il est {time}h ({session}) et {userNameTag} décide déjà d'abandonner {boxName}... Quelle flemme.",
				"📱 {userNameTag} est sorti tout seul. Au moins il m'a évité d'avoir à lui dire au revoir.",
				"😪 Salut {userNameTag}. Partir c'est fatiguant, mais rester dans {boxName} l'était sûrement encore plus.",
				"💤 {userNameTag} a déserté {boxName}. Pas grave, je retourne dormir.",
				"🥱 Un membre en moins ({userNameTag}). Ça fait moins de bruit, je valide.",
				"🎮 {userNameTag} a quitté la partie. Ragequit ou juste la flemme ? Perso, je vote pour la flemme.",
				"😪 Bon vent {userNameTag}. Courir après les gens qui partent de {boxName}, c'est pas mon truc.",
				"💤 {userNameTag} s'en va à {time}h. Je ferais bien pareil si j'avais pas la flemme de cliquer sur quitter.",
				"📱 Ah, {userNameTag} n'est plus dans {boxName}. Ok. Je reprends mon jeu.",
				"🥱 {userNameTag} a lâché l'affaire. De toute façon, faire des efforts dans {boxName} c'est épuisant.",
				"😪 {userNameTag} s'est tiré. Réveillez-moi si quelqu'un d'intéressant revient.",
				"💤 Bye {userNameTag}... *bâille*... Désolé, j'ai zéro énergie pour faire un discours d'adieu.",
				"🎮 {userNameTag} a déconnecté de {boxName}. Moins de monde à gérer, c'est reposant.",
				"🥱 {userNameTag} est parti sans rien dire. J'aime bien ce style, zéro effort inutile.",
				"😪 Encore un qui se barre... Salut {userNameTag}, repose-toi bien loin de {boxName}.",
				"💤 {userNameTag} quitte {boxName} à {time}h ({session}). Perso, j'aurais attendu demain, trop la flemme.",
				"📱 Notification inutile : {userNameTag} est parti. Bref.",
				"🥱 {userNameTag} n'avait plus de batterie sociale pour {boxName}. Je compatis.",
				"😪 Adieu {userNameTag}. Ne t'attends pas à ce que je te cherche, j'ai déjà mal aux jambes rien que d'y penser.",
				"💤 {userNameTag} s'est éclipsé de {boxName}. Cool, le groupe est plus calme maintenant.",
				"🎮 Game over pour {userNameTag} dans {boxName}. Pas besoin de faire tout un drame.",
				"🥱 {userNameTag} est parti. J'ai la flemme de comprendre pourquoi, bonne continuation."
			];

			// 25 phrases pour expulsion / KICK (mode Seishiro Nagi)
			const kickedQuotes = [
				"😪 {userNameTag} s'est fait virer de {boxName} à {time}h. Quelle galère de devoir faire le ménage...",
				"💤 On a sorti {userNameTag}. Quelqu'un a eu le courage de cliquer sur expulser, moi j'avais trop la flemme.",
				"🎮 {userNameTag} a été kick de {boxName}. Dommage, mais j'ai pas l'énergie de le défendre.",
				"🥱 Expulsion à {time}h ({session}) pour {userNameTag}. C'est fatiguant de voir autant d'agitation.",
				"📱 {userNameTag} est dehors. Voilà, problème réglé sans que j'aie à bouger le petit doigt.",
				"😪 Bye {userNameTag}. Te faire virer de {boxName}, c'était probablement le moyen le plus rapide de partir.",
				"💤 {userNameTag} a été éjecté de {boxName}. Maintenant on peut retrouver un peu de calme ?",
				"🥱 Quelqu'un a viré {userNameTag}... Tant mieux, il faisait trop de bruit.",
				"🎮 {userNameTag} s'est pris un kick. Retourne te reposer ailleurs, {boxName} est en mode sieste.",
				"😪 Dehors {userNameTag}. Faire un long message pour expliquer pourquoi t'es viré, c'est trop relou.",
				"💤 {userNameTag} a été sorti de {boxName} à {time}h. Bref, je retourne sur mon téléphone.",
				"📱 Oh, {userNameTag} s'est fait expulser. Reo m'aurait dit de réagir, mais j'ai la flemme.",
				"🥱 Carton rouge pour {userNameTag}. Allez, c'est fini, passe à autre chose.",
				"😪 {userNameTag} n'est plus là. Moins de drame dans {boxName}, plus de temps pour dormir.",
				"💤 Expulsé. {userNameTag} a dû fatiguer les admins de {boxName}.",
				"🎮 {userNameTag} s'est fait ban du terrain. C'est pas grave, le banc est confortable.",
				"🥱 {userNameTag} a été viré à {time}h ({session}). Fin de la discussion, je suis crevé.",
				"😪 On a dégagé {userNameTag} de {boxName}. Un souci en moins à gérer.",
				"💤 {userNameTag} s'est fait sortir. N'essaie pas de revenir, ce serait trop d'efforts pour tout le monde.",
				"📱 Alerte kick : {userNameTag} a quitté {boxName} de force. Ok, super.",
				"🥱 {userNameTag} s'est fait éjecter. Rien que de regarder ça, ça m'épuise.",
				"😪 Salut {userNameTag}. T'as réussi l'exploit de te faire virer de {boxName}, bravo pour l'effort.",
				"💤 {userNameTag} est out. On garde le silence dans {boxName} maintenant, merci.",
				"🎮 Kick propre et sans bavure pour {userNameTag}. J'aurais pas eu la patience de le faire moi-même.",
				"🥱 {userNameTag} a été expulsé de {boxName}. Allez, bonne nuit."
			];

			const quotesPool = isSelfLeave ? selfLeaveQuotes : kickedQuotes;
			const randomQuote = quotesPool[Math.floor(Math.random() * quotesPool.length)];

			const headerEmoji = isSelfLeave ? "💤" : "😪";
			const endEmoji = isSelfLeave ? "🥱" : "🎮";

			let leaveMessage = `━━━ ${headerEmoji} 𝗦𝗘𝗜𝗦𝗛𝗜𝗥𝗢 𝗡𝗔𝗚𝗜 ${headerEmoji} ━━━\n\n${randomQuote}\n\n🕐 𝗛𝗲𝘂𝗿𝗲: {time}h ({session})\n🎮 𝗚𝗿𝗼𝘂𝗽𝗲: {boxName} ${endEmoji}\n\n━━━━━━━━━━━━━━━━━━━━━━━━`;

			const form = {
				mentions: [{
					tag: userName,
					id: leftParticipantFbId
				}]
			};

			leaveMessage = leaveMessage
				.replace(/\{userName\}|\{userNameTag\}/g, userName)
				.replace(/\{type\}/g, isSelfLeave ? getLang("leaveType1") : getLang("leaveType2"))
				.replace(/\{threadName\}|\{boxName\}/g, threadName)
				.replace(/\{time\}/g, hours)
				.replace(/\{session\}/g, hours <= 10 ?
					getLang("session1") :
					hours <= 12 ?
						getLang("session2") :
						hours <= 18 ?
							getLang("session3") :
							getLang("session4")
				);

			form.body = leaveMessage;
			message.send(form);
		}
	}
};
