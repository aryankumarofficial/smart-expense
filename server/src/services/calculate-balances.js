const maxPaymentPaise = BigInt(Number.MAX_SAFE_INTEGER);

export function calculateBalances({members = [], expenses = [], settlements = []}) {
    const byParticipant = new Map(members.map(({_id, displayName}) => {
        const participantId = String(_id);
        return [participantId, {
            participantId, displayName,
            paidPaise: 0n,
            sharePaise: 0n,
            repaymentsSentPaise: 0n,
            repaymentsReceivedPaise: 0n,
        }];
    }));

    let totalSpendingPaise = 0n;
    for (const expense of expenses) {
        const amount = BigInt(expense.amountPaise);
        totalSpendingPaise += amount;
        byParticipant.get(String(expense.payerParticipantId)).paidPaise += amount;
        for (const {participantId, sharePaise} of expense.splits) {
            byParticipant.get(String(participantId)).sharePaise += BigInt(sharePaise);
        }
    }
    for (const {fromParticipantId, toParticipantId, amountPaise} of settlements) {
        const amount = BigInt(amountPaise);
        byParticipant.get(String(fromParticipantId)).repaymentsSentPaise += amount;
        byParticipant.get(String(toParticipantId)).repaymentsReceivedPaise += amount;
    }

    const balances = [...byParticipant.values()].map(balance => {
        const {paidPaise, sharePaise, repaymentsSentPaise, repaymentsReceivedPaise} = balance;
        return {...balance, netPaise: paidPaise - sharePaise + repaymentsSentPaise - repaymentsReceivedPaise};
    });

    return {
        totalSpendingPaise: toJsonPaise(totalSpendingPaise),
        members: balances.map(balance => ({
            ...balance,
            paidPaise: toJsonPaise(balance.paidPaise),
            sharePaise: toJsonPaise(balance.sharePaise),
            repaymentsSentPaise: toJsonPaise(balance.repaymentsSentPaise),
            repaymentsReceivedPaise: toJsonPaise(balance.repaymentsReceivedPaise),
            netPaise: toJsonPaise(balance.netPaise),
        })),
        suggestedPayments: suggestPayments(balances),
    };
}

function suggestPayments(balances) {
    // Use the group's saved member order for a stable matching of debtors and creditors.
    const debtors = balances.filter(({netPaise}) => netPaise < 0n);
    const creditors = balances.filter(({netPaise}) => netPaise > 0n)
        .map(({participantId, netPaise}) => ({participantId, remaining: netPaise}));
    const payments = [];
    let creditorIndex = 0;

    for (const debtor of debtors) {
        let remaining = -debtor.netPaise;
        while (remaining > 0n) {
            const creditor = creditors[creditorIndex];
            const outstanding = remaining < creditor.remaining ? remaining : creditor.remaining;
            // Each suggestion must fit the amount accepted by the repayment endpoint.
            const amount = outstanding > maxPaymentPaise ? maxPaymentPaise : outstanding;
            payments.push({
                fromParticipantId: debtor.participantId,
                toParticipantId: creditor.participantId,
                amountPaise: Number(amount),
            });
            remaining -= amount;
            creditor.remaining -= amount;
            if (creditor.remaining === 0n) creditorIndex++;
        }
    }

    return payments;
}

function toJsonPaise(amount) {
    const number = Number(amount);
    // Aggregate totals can exceed the safe range even when every saved amount is safe.
    return Number.isSafeInteger(number) ? number : amount.toString();
}
