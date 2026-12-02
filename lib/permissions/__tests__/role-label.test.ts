import { describe, expect, it } from "vitest";

import { roleLabelOf } from "../role-label";

describe("roleLabelOf", () => {
  it.each([
    [["project:manage"], "Project Manager"],
    [["project:all"], "Project Manager"],
    [["project.internal:view"], "Tim"],
    [["project.intake:manage"], "Marketing"],
    [["project.intake:manage", "project.internal:view"], "Tim"],
    [["project.intake:manage", "project.milestone:approve"], "Marketing"],
    [["project.milestone:approve"], "Klien"],
    [["project:view"], "Anggota"],
    [[], "Anggota"],
    [["project.milestone:approve", "project.internal:view"], "Tim"],
  ])("%j -> %s", (permissions, label) => {
    expect(roleLabelOf(permissions)).toBe(label);
  });
});
