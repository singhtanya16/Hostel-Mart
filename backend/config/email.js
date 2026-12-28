const sendEmail = async ({ to, subject, html }) => {
    try {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                from: "HostelMart <onboarding@resend.dev>",
                to: [to],
                subject,
                html
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("Resend Email Error:", data);
            throw new Error(data.message || "Email sending failed.");
        }

        console.log("Email sent successfully:", data.id);

        return data;

    } catch (error) {
        console.error("Email Sending Failed:", error);
        throw error;
    }
};

module.exports = { sendEmail };