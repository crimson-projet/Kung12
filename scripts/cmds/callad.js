const { getStreamsFromAttachment, log } = global.utils;
const mediaTypes = ["photo", "png", "animated_image", "video", "audio"];

function formatNagi(text) {
	return `💤 𝑺𝑬𝑰𝑺𝑯𝑰𝑹𝑶 𝑵𝑨𝑮𝑰
━━━━━━━━━━━━━━━━━━━━━━
${text}`;
}

module.exports = {
	config: {
		name: "callad",
		version: "1.8",
		author: "NTKhang",
		editor: "Camille Uchiha 🍓 x Seishiro Nagi",
		countDown: 5,
		role: 0,
		description: {
			vi: "gửi báo cáo, gop ý, báo lỗi,... của bạn về admin bot",
			en: "envoyer un rapport, des commentaires, un bug,... au bot d'administration",
			fr: "Envoyer un rapport, des commentaires ou un bug aux administrateurs du bot"
		},
		category: "info",
		guide: {
			vi: " {pn} <tin nhắn>",
			en: " {pn} <message>",
			fr: " {pn} <votre message>"
		}
	},

	languages: {
		vi: {
			missingMessage: "Vui lòng nhập tin nhắn bạn muốn gửi về admin",
			sendByGroup: "\n- Gửi từ nhóm: %1\n- Thread ID: %2",
			sendByUser: "\n- Gửi từ người dùng",
			content: "\n\nNội dung:\n─────────────────\n%1\n─────────────────\nPhản hồi tin nhắn này để chat tiếp với admin",
			success: "Đã gửi tin nhắn của bạn về %1 admin thành công!\n%2",
			failed: "Đã có lỗi xảy ra khi gửi tin nhắn của bạn về %1 admin\n%2",
			reply: "⌖ Phản hồi từ admin %1:\n─────────────────\n%2\n─────────────────\nPhản hồi tin nhắn này để chat tiếp với admin",
			replySuccess: "Đã gửi phản hồi của bạn về admin thành công!",
			feedback: "✎ Phản hồi từ người dùng %1:\n- User ID: %2%3\n\nNội dung:\n─────────────────\n%4\n─────────────────\nPhản hồi tin nhắn này để chat tiếp với người dùng",
			replyUserSuccess: "Đã gửi phản hồi về người dùng thành công!",
			noAdmin: "Bot hiện tại không có admin nào."
		},
		en: {
			missingMessage: "Please enter the message you want to send to admin",
			sendByGroup: "\n- Sent from group: %1\n- Thread ID: %2",
			sendByUser: "\n- Sent from user directly",
			content: "\n\nContent:\n─────────────────\n%1\n─────────────────\nReply to this message to continue chatting with admin",
			success: "Sent your message to %1 admin(s) successfully!\n%2",
			failed: "An error occurred while sending your message to %1 admin(s)\n%2",
			reply: "⌖ Reply from admin %1:\n─────────────────\n%2\n─────────────────\nReply to this message to continue chatting with admin",
			replySuccess: "Sent your reply to admin successfully!",
			feedback: "✎ Feedback from user %1:\n- User ID: %2%3\n\nContent:\n─────────────────\n%4\n─────────────────\nReply to this message to continue chatting with user",
			replyUserSuccess: "Sent reply to user successfully!",
			noAdmin: "This bot currently has no admin."
		},
		fr: {
			missingMessage: formatNagi("🥱 T'as oublié d'écrire ton message... j'ai pas la force de deviner ce que tu veux dire."),
			sendByGroup: `\n🎮 𝗚𝗿𝗼𝘂𝗽𝗲: %1\n🆔 𝗜𝗗: %2`,
			sendByUser: `\n📱 𝗠𝗣: Message privé`,
			content: `\n\n📝 𝗧𝗥𝗨𝗖 𝗘́𝗖𝗥𝗜𝗧:\n─────────────────\n%1\n─────────────────\n💬 Réponds à ce message si t'as vraiment l'énergie de continuer`,
			success: formatNagi("😪 Bon, c'est envoyé à %1 admin(s)... j'ai fait mon boulot, je retourne dormir.\n%2"),
			failed: formatNagi("🥱 Ça a foiré pour %1 admin(s)... trop la flemme de réessayer tout de suite.\n%2"),
			reply: formatNagi("⌖ 𝗥𝗘́𝗣𝗢𝗡𝗦𝗘 𝗔𝗗𝗠𝗜𝗡 %1\n─────────────────\n%2\n─────────────────\n💬 Réponds si tu veux, moi ça me fatigue déjà"),
			replySuccess: formatNagi("😪 Réponse envoyée à l'admin... bref, c'est fait."),
			feedback: formatNagi("✎ 𝗠𝗘𝗦𝗦𝗔𝗚𝗘 𝗨𝗦𝗘𝗥 %1\n- 𝗜𝗗: %2%3\n\n📝 𝗧𝗥𝗨𝗖 𝗘́𝗖𝗥𝗜𝗧:\n─────────────────\n%4\n─────────────────\n💬 Réponds si t'as la force"),
			replyUserSuccess: formatNagi("😪 Réponse envoyée au gars... ok, pause."),
			noAdmin: formatNagi("💤 Y a même pas d'admin ici... tant mieux, moins de monde pour me casser les pieds.")
		}
	},

	onStart: async function ({ args, message, event, usersData, threadsData, api, commandName, getLang }) {
		const { config } = global.GoatBot;

		if (!args || args.length === 0) return message.reply(getLang("missingMessage"));

		const { senderID, threadID, isGroup } = event;

		if (!config.adminBot || config.adminBot.length == 0) return message.reply(getLang("noAdmin"));

		const senderName = await usersData.getName(senderID);
		let groupDetails = "";

		if (isGroup) {
			const threadInfo = await threadsData.get(threadID) || {};
			groupDetails = getLang("sendByGroup", threadInfo.threadName || "Groupe sans nom", threadID);
		} else {
			groupDetails = getLang("sendByUser");
		}

		const msg = formatNagi(`📨 𝗔𝗣𝗣𝗘𝗟 𝗔𝗗𝗠𝗜𝗡 (𝗣𝗔𝗦 𝗟𝗔 𝗙𝗢𝗥𝗖𝗘)\n👤 𝗚𝗮𝗿𝘀/𝗙𝗶𝗹𝗹𝗲: ${senderName}\n🆔 𝗜𝗗: ${senderID}` + groupDetails);

		const attachments = await getStreamsFromAttachment(
			[...event.attachments, ...(event.messageReply?.attachments || [])]
				.filter(item => mediaTypes.includes(item.type))
		);

		const formMessage = {
			body: msg + getLang("content", args.join(" ")),
			mentions: [{ id: senderID, tag: senderName }],
			attachment: attachments
		};

		const successIDs = [];
		const failedIDs = [];
		const adminNames = [];

		for (const uid of config.adminBot) {
			try {
				const name = await usersData.getName(uid);
				adminNames.push({ id: uid, name: name });

				const messageSend = await api.sendMessage(formMessage, uid);
				successIDs.push(uid);

				global.GoatBot.onReply.set(messageSend.messageID, {
					commandName,
					messageID: messageSend.messageID,
					threadID,
					messageIDSender: event.messageID,
					type: "userCallAdmin"
				});
			} catch (err) {
				failedIDs.push({ adminID: uid, error: err });
			}
		}

		let msg2 = "";
		if (successIDs.length > 0) {
			msg2 += getLang("success", successIDs.length,
				adminNames.filter(item => successIDs.includes(item.id)).map(item => ` • ${item.name} (${item.id})`).join("\n")
			);
		}
		if (failedIDs.length > 0) {
			msg2 += (msg2 ? "\n" : "") + getLang("failed", failedIDs.length,
				failedIDs.map(item => ` • ${item.adminID}`).join("\n")
			);
			log.err("APPEL ADMIN EN ÉCHEC", failedIDs);
		}

		return message.reply({
			body: msg2,
			mentions: adminNames.map(item => ({ id: item.id, tag: item.name }))
		});
	},

	onReply: async ({ args, event, api, message, Reply, usersData, commandName, getLang }) => {
		const { type, threadID, messageIDSender } = Reply;
		const senderName = await usersData.getName(event.senderID);
		const { isGroup } = event;

		const attachments = await getStreamsFromAttachment(
			event.attachments.filter(item => mediaTypes.includes(item.type))
		);

		switch (type) {
			case "userCallAdmin": {
				const formMessage = {
					body: getLang("reply", senderName, args.join(" ")),
					mentions: [{ id: event.senderID, tag: senderName }],
					attachment: attachments
				};

				api.sendMessage(formMessage, threadID, (err, info) => {
					if (err) return message.reply(formatNagi("🥱 Erreur d'envoi... trop la flemme de vérifier : " + JSON.stringify(err)));
					message.reply(getLang("replyUserSuccess"));
					global.GoatBot.onReply.set(info.messageID, {
						commandName,
						messageID: info.messageID,
						messageIDSender: event.messageID,
						threadID: event.threadID,
						type: "adminReply"
					});
				}, messageIDSender);
				break;
			}
			case "adminReply": {
				let sendByGroup = "";
				if (isGroup) {
					try {
						const threadInfo = await api.getThreadInfo(event.threadID);
						sendByGroup = getLang("sendByGroup", threadInfo.threadName || "Groupe inconnu", event.threadID);
					} catch (e) {
						sendByGroup = getLang("sendByGroup", "Inconnu", event.threadID);
					}
				}

				const formMessage = {
					body: getLang("feedback", senderName, event.senderID, sendByGroup, args.join(" ")),
					mentions: [{ id: event.senderID, tag: senderName }],
					attachment: attachments
				};

				api.sendMessage(formMessage, threadID, (err, info) => {
					if (err) return message.reply(formatNagi("🥱 Ça a pas pu partir... bref : " + JSON.stringify(err)));
					message.reply(getLang("replySuccess"));
					global.GoatBot.onReply.set(info.messageID, {
						commandName,
						messageID: info.messageID,
						messageIDSender: event.messageID,
						threadID: event.threadID,
						type: "userCallAdmin"
					});
				}, messageIDSender);
				break;
			}
			default:
				break;
		}
	}
};
						
