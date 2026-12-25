import { z } from "zod";

const ruleIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Rule id must be a slug");

const ruleNameSchema = z.string().min(1).max(80);
const ruleDescriptionSchema = z.string().max(500);
const ruleSeveritySchema = z.enum(["WARNING", "CRITICAL"]);
const numericOperatorSchema = z.enum(["lt", "lte", "gt", "gte"]);

const ruleBaseFields = {
  id: ruleIdSchema,
  name: ruleNameSchema,
  description: ruleDescriptionSchema.optional(),
  severity: ruleSeveritySchema,
  enabled: z.boolean(),
};

const fuelRuleSchema = z.strictObject({
  ...ruleBaseFields,
  field: z.literal("fuelPct"),
  operator: numericOperatorSchema,
  value: z.number().min(0).max(100),
});

const daysSinceServiceRuleSchema = z.strictObject({
  ...ruleBaseFields,
  field: z.literal("daysSinceService"),
  operator: numericOperatorSchema,
  value: z.number().int().min(0),
});

const faultCodesRuleSchema = z.strictObject({
  ...ruleBaseFields,
  field: z.literal("faultCodes"),
  operator: z.literal("notEmpty"),
});

export const ruleSchema = z.discriminatedUnion("field", [
  fuelRuleSchema,
  daysSinceServiceRuleSchema,
  faultCodesRuleSchema,
]);

export const ruleCreateSchema = ruleSchema;

export const ruleDeleteSchema = z.strictObject({
  version: z.number().int().min(1),
});

export const rulePatchSchema = z
  .strictObject({
    version: z.number().int().min(1),
    name: ruleNameSchema.optional(),
    description: ruleDescriptionSchema.optional(),
    field: z.enum(["fuelPct", "daysSinceService", "faultCodes"]).optional(),
    operator: z.enum(["lt", "lte", "gt", "gte", "notEmpty"]).optional(),
    value: z.number().optional(),
    severity: ruleSeveritySchema.optional(),
    enabled: z.boolean().optional(),
  })
  .refine(
    (patch) =>
      patch.name !== undefined ||
      patch.description !== undefined ||
      patch.field !== undefined ||
      patch.operator !== undefined ||
      patch.value !== undefined ||
      patch.severity !== undefined ||
      patch.enabled !== undefined,
    "A rule update must change at least one field",
  );

export const rulesCollectionSchema = z
  .array(ruleSchema)
  .min(1, "A rules configuration must contain at least one rule")
  .superRefine((rules, context) => {
    const seenIds = new Set<string>();

    for (const [index, rule] of rules.entries()) {
      if (seenIds.has(rule.id)) {
        context.addIssue({
          code: "custom",
          message: `Duplicate rule id: ${rule.id}`,
          path: [index, "id"],
        });
        continue;
      }

      seenIds.add(rule.id);
    }
  });

export type Rule = z.infer<typeof ruleSchema>;
export type RulesCollection = z.infer<typeof rulesCollectionSchema>;
export type RulePatch = z.infer<typeof rulePatchSchema>;
export type RuleDelete = z.infer<typeof ruleDeleteSchema>;
