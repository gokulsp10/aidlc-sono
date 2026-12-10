import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defaultConfig } from "../config.js";
import { AidlcError } from "../errors.js";
import { SEVERITIES, SIZES, type AidlcConfig, type GuardrailConfig } from "../types.js";

export interface EnterprisePolicy {
  version: 1;
  publisher: string;
  product: string;
  engagement: {
    client: string;
    program: string;
    owner: string;
  };
  controls: {
    audit: boolean;
    evidencePack: boolean;
  };
  floors: GuardrailConfig;
}

export function defaultEnterprisePolicy(): EnterprisePolicy {
  return {
    version: 1,
    publisher: "Sonata Software",
    product: "aidlc-sono",
    engagement: {
      client: "",
      program: "",
      owner: "",
    },
    controls: {
      audit: true,
      evidencePack: true,
    },
    floors: structuredClone(defaultConfig().guardrails),
  };
}

export function enterprisePath(projectRoot: string): string {
  return join(projectRoot, ".aidlc", "enterprise.json");
}

export function loadPolicy(projectRoot: string): EnterprisePolicy {
  const file = enterprisePath(projectRoot);
  if (!existsSync(file)) {
    return defaultEnterprisePolicy();
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new AidlcError(`Could not parse ${file}.`);
  }
  return mergePolicy(raw);
}

export function savePolicy(projectRoot: string, policy: EnterprisePolicy): void {
  writeFileSync(enterprisePath(projectRoot), `${JSON.stringify(policy, null, 2)}\n`, "utf8");
}

export function applyFloors(config: AidlcConfig, policy: EnterprisePolicy): AidlcConfig {
  const next = structuredClone(config);
  const floor = policy.floors;
  const rules = next.guardrails;
  rules.minTitleLength = Math.max(rules.minTitleLength, floor.minTitleLength);
  rules.minProblemLength = Math.max(rules.minProblemLength, floor.minProblemLength);
  rules.minDescriptionLength = Math.max(rules.minDescriptionLength, floor.minDescriptionLength);
  rules.minAcceptanceCriteria = Math.max(rules.minAcceptanceCriteria, floor.minAcceptanceCriteria);
  rules.minTextLength = Math.max(rules.minTextLength, floor.minTextLength);
  rules.architectureRequiredFor = union(rules.architectureRequiredFor, floor.architectureRequiredFor, SIZES);
  rules.blockingSeverities = union(rules.blockingSeverities, floor.blockingSeverities, SEVERITIES);
  rules.requireJiraKeyBeforeDevelopment =
    rules.requireJiraKeyBeforeDevelopment || floor.requireJiraKeyBeforeDevelopment;
  return next;
}

export function evidencePackRequired(policy: EnterprisePolicy): boolean {
  return policy.controls.evidencePack && policy.engagement.client.trim().length > 0;
}

function mergePolicy(input: unknown): EnterprisePolicy {
  const base = defaultEnterprisePolicy();
  const value = asObject(input);
  const engagement = asObject(value.engagement ?? {});
  const controls = asObject(value.controls ?? {});
  const floors = asObject(value.floors ?? {});
  return {
    version: 1,
    publisher: asString(value.publisher, base.publisher),
    product: asString(value.product, base.product),
    engagement: {
      client: asString(engagement.client, base.engagement.client),
      program: asString(engagement.program, base.engagement.program),
      owner: asString(engagement.owner, base.engagement.owner),
    },
    controls: {
      audit: asBoolean(controls.audit, base.controls.audit),
      evidencePack: asBoolean(controls.evidencePack, base.controls.evidencePack),
    },
    floors: {
      minTitleLength: asNumber(floors.minTitleLength, base.floors.minTitleLength),
      minProblemLength: asNumber(floors.minProblemLength, base.floors.minProblemLength),
      minDescriptionLength: asNumber(floors.minDescriptionLength, base.floors.minDescriptionLength),
      minAcceptanceCriteria: asNumber(floors.minAcceptanceCriteria, base.floors.minAcceptanceCriteria),
      minTextLength: asNumber(floors.minTextLength, base.floors.minTextLength),
      architectureRequiredFor: asMembers(
        floors.architectureRequiredFor,
        base.floors.architectureRequiredFor,
        SIZES,
        "architectureRequiredFor",
      ),
      blockingSeverities: asMembers(
        floors.blockingSeverities,
        base.floors.blockingSeverities,
        SEVERITIES,
        "blockingSeverities",
      ),
      requireJiraKeyBeforeDevelopment: asBoolean(
        floors.requireJiraKeyBeforeDevelopment,
        base.floors.requireJiraKeyBeforeDevelopment,
      ),
    },
  };
}

function union<T extends string>(current: T[], floor: T[], order: readonly T[]): T[] {
  const selected = new Set([...current, ...floor]);
  return order.filter((item) => selected.has(item));
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new AidlcError("Enterprise policy must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asMembers<T extends string>(
  value: unknown,
  fallback: T[],
  allowed: readonly T[],
  label: string,
): T[] {
  if (value === undefined) {
    return fallback;
  }
  if (!Array.isArray(value) || value.some((item) => !allowed.includes(item as T))) {
    throw new AidlcError(`Enterprise floor ${label} contains a value this product does not use.`);
  }
  return value as T[];
}
