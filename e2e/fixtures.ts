import { test as base, expect } from "@playwright/test";

export { expect };

// Minimal fixtures wrapper. Expand later when we have seeded test users
// (e.g. authenticated-page fixture, per-role contexts, etc.).
export const test = base.extend({});
