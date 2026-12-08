import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loginSchema, signupSchema } from "../lib/validation";

const valid = {
  name: "Ali",
  email: "Ali@Example.com",
  password: "secret123",
  confirmPassword: "secret123",
};

describe("signupSchema", () => {
  it("accepts a valid sign-up and lowercases the email", () => {
    const result = signupSchema.safeParse(valid);
    assert.equal(result.success, true);
    assert.equal(result.data?.email, "ali@example.com");
  });

  it("rejects passwords that don't match", () => {
    const result = signupSchema.safeParse({ ...valid, confirmPassword: "other123" });
    assert.equal(result.success, false);
    assert.equal(result.error?.issues[0].path[0], "confirmPassword");
  });

  it("rejects a password without a number", () => {
    const result = signupSchema.safeParse({ ...valid, password: "onlyletters", confirmPassword: "onlyletters" });
    assert.equal(result.success, false);
  });

  it("rejects a short name", () => {
    assert.equal(signupSchema.safeParse({ ...valid, name: "A" }).success, false);
  });
});

describe("loginSchema", () => {
  it("rejects an invalid email", () => {
    assert.equal(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success, false);
  });
  it("requires a password", () => {
    assert.equal(loginSchema.safeParse({ email: "a@b.se", password: "" }).success, false);
  });
});
