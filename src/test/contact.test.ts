import { describe, expect, it } from "vitest";

import { contactSchema } from "@/lib/contact";

const valid = { name: "Asha", email: "asha@example.com", program: "", message: "", trap: "" };

describe("enquiry form rules", () => {
  it("accepts a name and email with no program or message", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });

  it("requires a name", () => {
    expect(contactSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
  });

  it("requires a real email address", () => {
    expect(contactSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });

  it("accepts only the listed programs", () => {
    expect(contactSchema.safeParse({ ...valid, program: "Yoga & mobility" }).success).toBe(true);
    expect(contactSchema.safeParse({ ...valid, program: "Zumba" }).success).toBe(false);
  });
});
