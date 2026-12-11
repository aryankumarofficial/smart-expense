import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {test} from "node:test";

const apiUrl = process.env.SMARTEXPANSE_TEST_API_URL;

async function request(path, {method = "GET", body, cookie} = {}) {
    const response = await fetch(new URL(`/api${path}`, apiUrl), {
        method,
        headers: {
            ...(cookie && {Cookie: cookie}),
            ...(body && {"Content-Type": "application/json"}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
    });
    return {status: response.status, cookie: response.headers.get("set-cookie"), payload: await response.json()};
}

async function account() {
    const credentials = {email: `management-${randomUUID()}@example.test`, password: randomUUID()};
    const registration = await request("/auth/register", {
        method: "POST", body: {...credentials, name: "Management test"},
    });
    assert.equal(registration.status, 201);
    const login = await request("/auth/login", {method: "POST", body: credentials});
    assert.equal(login.status, 200);
    const cookie = login.cookie.split(";")[0];
    return async (path, method, body, expected = 200) => {
        const {status, payload} = await request(path, {method, body, cookie});
        assert.equal(status, expected, `${method ?? "GET"} ${path}: ${JSON.stringify(payload)}`);
        return payload.data;
    };
}

test("owner management preserves archived participants' ledger history", {
    skip: apiUrl ? false : "Set SMARTEXPANSE_TEST_API_URL to a running API backed by a test database",
}, async () => {
    const [owner, outsider] = await Promise.all([account(), account()]);
    const group = await owner("/groups", "POST", {name: "Trip"}, 201);
    const base = `/groups/${group._id}`;
    const asha = await owner(`${base}/members`, "POST", {displayName: "Asha"}, 201);
    const ravi = await owner(`${base}/members`, "POST", {displayName: "Ravi"}, 201);
    const raviPath = `${base}/members/${ravi.id}`;

    await outsider(base, "PATCH", {name: "Outsider"}, 404);
    await outsider(raviPath, "PATCH", {displayName: "Outsider"}, 404);
    await outsider(raviPath, "PATCH", {archived: true}, 404);
    await owner(base, "PATCH", {name: " "}, 400);
    await owner(base, "PATCH", {name: "x".repeat(101)}, 400);
    await owner(raviPath, "PATCH", {displayName: 5}, 400);
    await owner(raviPath, "PATCH", {archived: false}, 400);
    await owner(`${base}/members/invalid`, "PATCH", {archived: true}, 400);

    const renamedGroup = await owner(base, "PATCH", {name: "  Goa trip  "});
    assert.equal(renamedGroup._id, group._id);
    assert.equal(renamedGroup.name, "Goa trip");
    assert.equal((await owner("/groups"))[0].name, "Goa trip");
    const renamedMember = await owner(raviPath, "PATCH", {displayName: "  Ravi Kumar  "});
    assert.deepEqual(renamedMember, {id: ravi.id, displayName: "Ravi Kumar", archived: false});

    const expenseInput = {
        description: "Dinner", amountPaise: 10001, payerParticipantId: ravi.id,
        splits: [{participantId: asha.id, sharePaise: 4001}, {participantId: ravi.id, sharePaise: 6000}],
    };
    const repayment = {fromParticipantId: asha.id, toParticipantId: ravi.id, amountPaise: 1000};
    const expense = await owner(`${base}/expenses`, "POST", expenseInput, 201);
    const activeOnly = await owner(`${base}/expenses`, "POST", {
        description: "Tea", amountPaise: 500, payerParticipantId: asha.id, participantIds: [asha.id],
    }, 201);
    const priorRepayment = await owner(`${base}/settlements`, "POST", repayment, 201);
    const balancesBefore = await owner(`${base}/balances`);
    assert.deepEqual(balancesBefore.members.map(member => member.netPaise), [-3001, 3001]);

    const archived = await owner(raviPath, "PATCH", {archived: true});
    assert.deepEqual(archived, {...renamedMember, archived: true});
    assert.deepEqual(await owner(raviPath, "PATCH", {archived: true}), archived);
    assert.deepEqual(await owner(`${base}/members`), [asha, archived]);
    assert.deepEqual(await owner(`${base}/expenses`), {expenses: [activeOnly, expense], page: 1, totalPages: 1});
    assert.deepEqual((await owner(`${base}/expenses?payerParticipantId=${ravi.id}`)).expenses, [expense]);
    assert.deepEqual(await owner(`${base}/settlements`), [priorRepayment]);
    assert.deepEqual(await owner(`${base}/balances`), balancesBefore);

    await owner(`${base}/expenses`, "POST", {...expenseInput, payerParticipantId: asha.id}, 400);
    await owner(`${base}/expenses`, "POST", {
        description: "Lunch", amountPaise: 1000, payerParticipantId: ravi.id, participantIds: [asha.id],
    }, 400);
    await owner(`${base}/expenses/${activeOnly.id}`, "PATCH", {participantIds: [asha.id, ravi.id]}, 400);
    await owner(`${base}/expenses/${activeOnly.id}`, "PATCH", {payerParticipantId: ravi.id}, 400);
    const edited = await owner(`${base}/expenses/${expense.id}`, "PATCH", {description: "Group dinner"});
    assert.deepEqual(edited, {...expense, description: "Group dinner"});
    assert.deepEqual(await owner(`${base}/balances`), balancesBefore);

    await owner(`${base}/settlements`, "POST", {...repayment, amountPaise: 3001}, 201);
    const settled = await owner(`${base}/balances`);
    assert.deepEqual(settled.members.map(member => member.netPaise), [0, 0]);
    assert.deepEqual(settled.suggestedPayments, []);
});

test("owner expense history filters and pages through stable newest-first results", {
    skip: apiUrl ? false : "Set SMARTEXPANSE_TEST_API_URL to a running API backed by a test database",
}, async () => {
    const [owner, outsider] = await Promise.all([account(), account()]);
    const group = await owner("/groups", "POST", {name: "Travel"}, 201);
    const base = `/groups/${group._id}`;
    const history = `${base}/expenses`;
    const asha = await owner(`${base}/members`, "POST", {displayName: "Asha"}, 201);
    const ravi = await owner(`${base}/members`, "POST", {displayName: "Ravi"}, 201);
    const matches = [];

    for (let index = 0; index < 14; index++) {
        const expense = await owner(history, "POST", {
            description: index === 13 ? "Lunch" : `Taxi [trip] ${index}`,
            amountPaise: 1000,
            payerParticipantId: index === 12 ? ravi.id : asha.id,
            participantIds: [asha.id, ravi.id],
        }, 201);
        if (index < 12) matches.unshift(expense);
    }

    const balances = await owner(`${base}/balances`);
    assert.equal(balances.totalSpendingPaise, 14000);
    assert.equal(balances.suggestedPayments.length, 1);

    const query = new URLSearchParams({search: "  TAXI [TRIP] ", payerParticipantId: asha.id.toUpperCase()});
    const filtered = `${history}?${query}`;
    await outsider(filtered, "GET", undefined, 404);
    assert.deepEqual(await owner(filtered), {expenses: matches.slice(0, 10), page: 1, totalPages: 2});
    assert.deepEqual(await owner(`${filtered}&page=2`), {expenses: matches.slice(10), page: 2, totalPages: 2});
    assert.deepEqual(await owner(`${filtered}&page=99`), {expenses: matches.slice(10), page: 2, totalPages: 2});
    assert.deepEqual(await owner(`${history}?search=missing`), {expenses: [], page: 1, totalPages: 1});
    assert.deepEqual(await owner(`${base}/balances`), balances);

    for (const invalid of [
        "page=0", "page=1.5", "page=9007199254740992", "page=1&page=2",
        "payerParticipantId=invalid", "search=a&search=b", `search=${"x".repeat(201)}`,
    ]) {
        await owner(`${history}?${invalid}`, "GET", undefined, 400);
    }
});
