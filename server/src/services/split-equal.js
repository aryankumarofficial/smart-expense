// The request validator supplies positive integer paise and unique, nonempty participant IDs.
export function splitEqual(amountPaise, participantIds) {
    const remainder = amountPaise % participantIds.length;
    const baseShare = (amountPaise - remainder) / participantIds.length;

    // Assign the extra paise by ID so reordering the request leaves the shares the same.
    return [...participantIds].sort().map((participantId, index) => ({
        participantId,
        sharePaise: baseShare + (index < remainder ? 1 : 0),
    }));
}
