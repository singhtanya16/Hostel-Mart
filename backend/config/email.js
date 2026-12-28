const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, "")
    }
});

const sendEmail = async ({ to, subject, html }) => {

    return await transporter.sendMail({
        from: `"HostelMart" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
    });

};

module.exports = {
    transporter,
    sendEmail
};