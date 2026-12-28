const { google } = require("googleapis");

const sendEmail = async ({ to, subject, html }) => {
    try {
        const oauth2Client = new google.auth.OAuth2(
            process.env.GMAIL_CLIENT_ID,
            process.env.GMAIL_CLIENT_SECRET
        );

        oauth2Client.setCredentials({
            refresh_token: process.env.GMAIL_REFRESH_TOKEN
        });

        const gmail = google.gmail({
            version: "v1",
            auth: oauth2Client
        });

        const message = [
            `From: HostelMart <${process.env.EMAIL_USER}>`,
            `To: ${to}`,
            `Subject: ${subject}`,
            "MIME-Version: 1.0",
            'Content-Type: text/html; charset="UTF-8"',
            "",
            html
        ].join("\r\n");

        const encodedMessage = Buffer
            .from(message)
            .toString("base64url");

        const response = await gmail.users.messages.send({
            userId: "me",
            requestBody: {
                raw: encodedMessage
            }
        });

        console.log("Gmail email sent successfully:", response.data.id);

        return response.data;

    } catch (error) {
        console.error("Gmail API Email Error:", error);
        throw error;
    }
};

module.exports = { sendEmail };