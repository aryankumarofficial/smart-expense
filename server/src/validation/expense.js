import {z} from "zod";

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i);

const participantIdSchema = objectIdSchema.transform(id => id.toLowerCase());
const exactShareSchema = z.strictObject({
    participantId: participantIdSchema,
    sharePaise: z.int().nonnegative(),
});
const uniqueParticipants = {message: "Split participants must be unique"};
const expenseFields = z.strictObject({
    description: z.string().trim().min(1),
    amountPaise: z.int().positive(),
    payerParticipantId: participantIdSchema,
    participantIds: z.array(participantIdSchema).min(1).refine(
        ids => new Set(ids).size === ids.length,
        uniqueParticipants,
    ).optional(),
    splits: z.array(exactShareSchema).min(1).refine(
        splits => new Set(splits.map(({participantId}) => participantId)).size === splits.length,
        uniqueParticipants,
    ).optional(),
});

const splitChoiceMessage = "Provide either participantIds for equal splits or splits for exact amounts";

export const createExpenseSchema = expenseFields.refine(
    ({participantIds, splits}) => Boolean(participantIds) !== Boolean(splits),
    {message: splitChoiceMessage},
);

export const patchExpenseSchema = expenseFields.partial()
    .refine(fields => Object.keys(fields).length > 0, {message: "Provide at least one expense field"})
    .refine(({participantIds, splits}) => !(participantIds && splits), {message: splitChoiceMessage});
