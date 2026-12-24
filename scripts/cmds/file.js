const fs = require("fs-extra");
const path = require("path");

const CACHE_DIR = path.join(__dirname, "cache");
fs.ensureDirSync(CACHE_DIR);

module.exports = {
	config: {
		name: "file",
		aliases: [],
		version: "1.3",
		author: "CRIMSON X Nagi AI",
		countDown: 5,
		role: 2,
		description: {
			fr: "Affiche le code source d'une commande",
			vi: "Xem mã nguồn của một lệnh cụ thể",
			en: "View the source code of a specific command"
		},
		category: "system",
		guide: {
			fr: "   {pn} <nom_commande> : voir le code source",
			vi: "   {pn} <tên lệnh>: xem mã nguồn của lệnh",
			en: "   {pn} <command name>: view source code of the command"
		}
	},

	onStart: async function ({ args, message }) {
		if (!args.length) {
			return message.SyntaxError();
		}

		const query = String(args[0]).toLowerCase().trim();
		const allCommands = global.GoatBot?.commands;
		if (!allCommands) {
			return message.reply("Pfff... registre des commandes introuvable.");
		}

		let command = allCommands.get(query);
		if (!command) {
			command = [...allCommands.values()].find((c) =>
				(c?.config?.aliases || []).some((a) => String(a).toLowerCase() === query)
			);
		}

		if (!command) {
			return message.reply("Introuvable. T'as inventé le nom ?");
		}

		const actualCommandName = String(command?.config?.name || "").trim();
		if (!/^[a-zA-Z0-9_-]+$/.test(actualCommandName)) {
			return message.reply("Nom de commande invalide. Trop risqué.");
		}

		const allowedDir = path.resolve(__dirname);
		const filePath = path.resolve(allowedDir, `${actualCommandName}.js`);
		const relative = path.relative(allowedDir, filePath);

		if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
			return message.reply("Accès refusé. Chemin hors dossier.");
		}

		try {
			if (!await fs.pathExists(filePath)) {
				return message.reply("Fichier absent sur le disque. Flemme de deviner.");
			}

			const content = await fs.readFile(filePath, "utf-8");

			if (content.length > 3500) {
				const tempPath = path.join(CACHE_DIR, `${actualCommandName}_${Date.now()}.txt`);
				await fs.writeFile(tempPath, content, "utf-8");
				return message.reply(
					{
						body: `Trop long (${content.length} chars). Tiens le fichier, lis-le toi-même.`,
						attachment: fs.createReadStream(tempPath)
					},
					() => {
						fs.unlink(tempPath).catch(() => {});
					}
				);
			}

			return message.reply(content);
		} catch (err) {
			return message.reply(`Erreur lecture : ${err.message}`);
		}
	}
};
