const Group = require("../models/Group");
const Payment = require("../models/Payment");

let schedulerRunning = false;

// PROCESS EXPIRED PAYMENT ROUNDS
const processExpiredPaymentRounds = async () => {

    if (schedulerRunning) return;

    schedulerRunning = true;

    try {

        const now = new Date();

        const expiredGroups = await Group.find({
            status: "Payment",
            paymentDeadline: {
                $ne: null,
                $lte: now
            }
        });

        for (const group of expiredGroups) {

            const currentRoundPayments = await Payment.find({
                group: group._id,
                paymentCycleId: group.paymentCycleId,
                paymentRoundNumber: group.paymentRoundNumber
            });

            // MEMBERS WHO HAVE SUBMITTED OR COMPLETED PAYMENT
            const protectedMemberIds = new Set(
                currentRoundPayments
                    .filter(payment =>
                        ["Submitted", "Verified", "Settled"]
                            .includes(payment.status)
                    )
                    .map(payment =>
                        payment.member.toString()
                    )
            );

            const organiserId = group.createdBy.toString();

            const removedMemberIds = [];

            // REMOVE ONLY PENDING OR REJECTED MEMBERS
            group.members = group.members.filter(member => {

                const memberId = member.userId.toString();

                // ORGANISER MUST ALWAYS REMAIN
                if (memberId === organiserId) {
                    return true;
                }

                // KEEP SUBMITTED, VERIFIED AND SETTLED MEMBERS
                if (protectedMemberIds.has(memberId)) {
                    return true;
                }

                removedMemberIds.push(memberId);

                return false;

            });

            // CHECK WHETHER ANY SUBMITTED PAYMENTS STILL NEED REVIEW
            const submittedPaymentsRemain =
                currentRoundPayments.some(
                    payment => payment.status === "Submitted"
                );

            if (submittedPaymentsRemain) {

                // WAIT FOR ORGANISER TO REVIEW SUBMITTED PAYMENTS
                // KEEP PAYMENT STAGE ACTIVE
                // KEEP EXPIRED DEADLINE SO SCHEDULER CAN CHECK AGAIN

                await group.save();

            } else {

                // ALL SUBMITTED PAYMENTS HAVE BEEN REVIEWED

                group.paymentDeadline = null;
                group.paymentRoundStartedAt = null;

                // INVALIDATE OLD BILL
                group.actualExternalBill = null;
                group.verifiedProductSubtotal = null;
                group.billConfirmedAt = null;

                // RETURN GROUP TO OPEN
                group.status = "Open";

                // PRESERVE PAYMENT CYCLE
                await group.save();

            }

            console.log(
                `Payment round processed: ${group.groupCode}`
            );

            console.log(
                `Removed unpaid members: ${removedMemberIds.length}`
            );

            console.log(
                `Submitted payments awaiting review: ${submittedPaymentsRemain}`
            );

            console.log(
                `Remaining members: ${group.members.length}`
            );

            console.log(
                `Final status: ${group.status}`
            );

        }

    } catch (error) {

        console.error(
            "Payment Round Scheduler Error:",
            error
        );

    } finally {

        schedulerRunning = false;

    }

};   

// START SCHEDULER
const startPaymentRoundScheduler = () => {

    processExpiredPaymentRounds();

    setInterval(() => {
        processExpiredPaymentRounds();
    }, 10000);

    console.log("Payment Round Scheduler Started!");

};


module.exports = {
    startPaymentRoundScheduler,
    processExpiredPaymentRounds
};