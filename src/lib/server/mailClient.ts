/** @format */

import {
	createTestAccount,
	createTransport,
	type SMTPSentMessageInfo,
	type Transporter,
	getTestMessageUrl,
} from "nodemailer";
import type { Id } from "#gtypes";
import { v4 as uuid } from "uuid";
import { db } from "./postgresClient";
import { readFile } from "fs";
import { MAIL_HOST, MAIL_PASSWORD, MAIL_PORT, MAIL_USER } from "$app/env/private";
import { __envDir } from "#lib/utils.js";
import { logger } from "./logger";
import { building } from "$app/env";

let transporter: Transporter<SMTPSentMessageInfo>;
let ethereal = false;

async function preloadTransporter() {
	//The !building trick prevent call to env ($env/dynamic/private) while doing prerendering and building, thus preventing a crash.
	if (building) return;

	if (process.env.MAIL_DISABLED === "true") {
		logger.info("Mail delivery disabled by MAIL_DISABLED, not creating a transporter");
		return;
	}

	if (import.meta.env.PROD) {
		const testTransporter = createTransport({
			host: MAIL_HOST,
			port: parseInt(MAIL_PORT || "465"),
			secure: MAIL_PORT === "465" || MAIL_PORT === undefined,
			auth: {
				user: MAIL_USER,
				pass: MAIL_PASSWORD,
			},
		});
		testTransporter.verify(async (error) => {
			if (!error) {
				transporter = testTransporter;
				logger.info("Email transporter is correctly linked");
			} else {
				logger.error(error);
				transporter = await generateEtheralTransporter();
				logger.info(
					"Etheral email transporter was linked after proper mail host could not be linked.",
				);
			}
		});
	} else {
		if (transporter == undefined) {
			transporter = await generateEtheralTransporter();
			logger.info("Etheral email transporter is correctly linked");
		}
	}
}

async function sendMail(to: string, subject: string, html: string): Promise<SMTPSentMessageInfo | Error> {
	if (process.env.MAIL_DISABLED === "true") {
		logger.info(`Mail delivery disabled, skipping "${subject}" to ${to}`);
		return { accepted: [to], rejected: [] } as unknown as SMTPSentMessageInfo;
	}

	try {
		const result = await transporter.sendMail({
			from: '"JDR-Poly Info" <no-reply@jdrpoly.ch>',
			to: to,
			subject: subject,
			html: html,
		});
		if (ethereal) logger.info(`Preview Mail: ${getTestMessageUrl(result)}`);
		else {
			logger.info(`Mail ${subject} to ${to}`);
		}
		return result;
	} catch (err: any) {
		logger.error(err);
		return new Error(err.message);
	}
}

async function sendMailValidationToken(userId: Id, mail: string, origin: string) {
	const emailValidationToken = uuid();

	await db.none(DB_EMAIL_VALIDATION_TOKEN, {
		table: "email_validation",
		id: userId,
		validation_token: emailValidationToken,
	});
	readFile(__envDir + "mails/mailValidationToken.html", function (err, data) {
		let html = data.toString();
		html = html.replace("%ORIGIN%", origin);
		html = html.replace("%TOKEN%", emailValidationToken);
		sendMail(mail, "JDR-Poly: Validez votre mail", html);
	});
}

async function generateEtheralTransporter(): Promise<Transporter<SMTPSentMessageInfo>> {
	const testAccount = await createTestAccount(); //Generate email using ethereal
	transporter = createTransport({
		host: "smtp.ethereal.email",
		port: 587,
		secure: false,
		auth: {
			user: testAccount.user, // generated ethereal user
			pass: testAccount.pass, // generated ethereal password
		},
	});
	ethereal = true;
	return transporter;
}

export { sendMailValidationToken, sendMail, preloadTransporter };

const DB_EMAIL_VALIDATION_TOKEN =
	"INSERT INTO $[table:name](user_id, validation_token) VALUES($[id],$[validation_token])" +
	"ON CONFLICT (user_id) DO UPDATE SET validation_token=$[validation_token]";
