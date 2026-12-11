import assert from "node:assert/strict";
import {test} from "node:test";
import {splitEqual} from "../src/services/split-equal.js";

test("splits ₹900 into three shares of ₹300", () => {
    assert.deepEqual(splitEqual(90_000, ["a", "b", "c"]), [
        {participantId: "a", sharePaise: 30_000},
        {participantId: "b", sharePaise: 30_000},
        {participantId: "c", sharePaise: 30_000},
    ]);
});

test("splits ₹100 with the extra paise assigned to the first ID in sorted order", () => {
    const participants = ["c", "a", "b"];
    assert.deepEqual(splitEqual(10_000, participants), [
        {participantId: "a", sharePaise: 3_334},
        {participantId: "b", sharePaise: 3_333},
        {participantId: "c", sharePaise: 3_333},
    ]);
    assert.deepEqual(participants, ["c", "a", "b"]);
});

test("allows zero shares when there are fewer paise than participants", () => {
    const splits = splitEqual(2, ["c", "a", "b"]);
    assert.deepEqual(splits.map(({sharePaise}) => sharePaise), [1, 1, 0]);
});
