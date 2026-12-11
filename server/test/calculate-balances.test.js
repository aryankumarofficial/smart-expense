import assert from "node:assert/strict";
import {test} from "node:test";
import {calculateBalances} from "../src/services/calculate-balances.js";

const members = ["A", "B", "C"].map(displayName => ({_id: displayName, displayName}));

function equalExpense(amountPaise) {
    return {
        payerParticipantId: "A",
        amountPaise,
        splits: members.map(({_id}) => ({participantId: _id, sharePaise: amountPaise / members.length})),
    };
}

function payment(fromParticipantId, toParticipantId, amountPaise) {
    return {fromParticipantId, toParticipantId, amountPaise};
}

test("derives net balances and outstanding payments from the current records", () => {
    const repayment = payment("B", "A", 10_000);
    const cases = [
        [[equalExpense(90_000)], [], 90_000, [60_000, -30_000, -30_000], [payment("B", "A", 30_000), payment("C", "A", 30_000)]],
        [[equalExpense(90_000)], [repayment], 90_000, [50_000, -20_000, -30_000], [payment("B", "A", 20_000), payment("C", "A", 30_000)]],
        [[equalExpense(60_000)], [repayment], 60_000, [30_000, -10_000, -20_000], [payment("B", "A", 10_000), payment("C", "A", 20_000)]],
        [[], [repayment], 0, [-10_000, 10_000, 0], [payment("A", "B", 10_000)]],
    ];

    for (const [expenses, settlements, expectedSpending, expectedNets, expectedPayments] of cases) {
        const result = calculateBalances({members, expenses, settlements});
        assert.equal(result.totalSpendingPaise, expectedSpending);
        const netAmounts = result.members.map(({netPaise}) => netPaise);
        assert.deepEqual(netAmounts, expectedNets);
        assert.equal(netAmounts.reduce((total, net) => total + net, 0), 0);
        assert.deepEqual(result.suggestedPayments, expectedPayments);
    }
});

test("sums all expenses with exact paise beyond the safe integer range", () => {
    const amount = Number.MAX_SAFE_INTEGER;
    const expenses = [
        {payerParticipantId: "A", amountPaise: amount, splits: [{participantId: "A", sharePaise: amount}]},
        {payerParticipantId: "B", amountPaise: 2, splits: [{participantId: "B", sharePaise: 2}]},
    ];
    assert.equal(calculateBalances({members, expenses}).totalSpendingPaise, "9007199254740993");
});

test("keeps large aggregate paise exact and suggests individually recordable payments", () => {
    const max = Number.MAX_SAFE_INTEGER;
    const result = calculateBalances({members, settlements: [payment("B", "A", max), payment("B", "A", 2)]});
    assert.deepEqual(result.members.map(({netPaise}) => netPaise), ["-9007199254740993", "9007199254740993", 0]);
    assert.equal(result.members[0].repaymentsReceivedPaise, "9007199254740993");
    assert.equal(result.members[1].repaymentsSentPaise, "9007199254740993");
    assert.deepEqual(result.suggestedPayments, [payment("A", "B", max), payment("A", "B", 2)]);
});
