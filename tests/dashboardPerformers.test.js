import test from "node:test";
import assert from "node:assert/strict";
import { mergePerformersWithRoster } from "../src/features/dashboard/dashboardPerformers.js";

test("mergePerformersWithRoster adds newly created salesperson even when server summary is cached", () => {
  const cachedServerPerformers = [
    {
      id: "rep-1",
      name: "Alice",
      email: "alice@example.com",
      role: "Sales Representative",
      assigned: 10,
      won: 5,
      callsMade: 20,
      conversionRate: 50,
      fwCompletionRate: 90,
      responseTime: "15 mins",
      activityScore: 66,
    },
  ];

  const refreshedAllUsers = [
    {
      id: "rep-1",
      name: "Alice",
      email: "alice@example.com",
      phone: "+919999999991",
      role: "Sales Representative",
    },
    {
      id: "rep-2",
      name: "Rachel Green",
      email: "rachel@example.com",
      phone: "+919999999992",
      role: "Sales Representative",
    },
  ];

  const computedPerformers = [
    {
      id: "rep-1",
      name: "Alice",
      email: "alice@example.com",
      role: "Sales Representative",
      assigned: 0,
      won: 0,
      callsMade: 0,
      conversionRate: 0,
      fwCompletionRate: 80,
      responseTime: "--",
      activityScore: 0,
    },
    {
      id: "rep-2",
      name: "Rachel Green",
      email: "rachel@example.com",
      phone: "+919999999992",
      role: "Sales Representative",
      assigned: 0,
      won: 0,
      callsMade: 0,
      conversionRate: 0,
      fwCompletionRate: 80,
      responseTime: "--",
      activityScore: 0,
    },
  ];

  const merged = mergePerformersWithRoster({
    serverPerformersList: cachedServerPerformers,
    computedPerformersList: computedPerformers,
    allUsers: refreshedAllUsers,
  });

  assert.equal(merged.length, 2);
  // Existing performer preserves server-side performance metrics
  assert.equal(merged[0].id, "rep-1");
  assert.equal(merged[0].assigned, 10);
  assert.equal(merged[0].won, 5);
  assert.equal(merged[0].callsMade, 20);
  assert.equal(merged[0].conversionRate, 50);
  assert.equal(merged[0].activityScore, 66);

  // Newly added salesperson appears immediately with zeroed metrics
  assert.equal(merged[1].id, "rep-2");
  assert.equal(merged[1].name, "Rachel Green");
  assert.equal(merged[1].email, "rachel@example.com");
  assert.equal(merged[1].assigned, 0);
  assert.equal(merged[1].won, 0);
});

test("mergePerformersWithRoster preserves server performersList when allUsers is empty (non-manager)", () => {
  const serverList = [
    { id: "rep-1", name: "Alice", won: 3, assigned: 6 },
  ];

  const merged = mergePerformersWithRoster({
    serverPerformersList: serverList,
    computedPerformersList: [],
    allUsers: [],
  });

  assert.deepEqual(merged, serverList);
});

test("mergePerformersWithRoster falls back to computedPerformersList when server summary is not loaded", () => {
  const computed = [{ id: "rep-1", name: "Alice", won: 0, assigned: 0 }];

  const merged = mergePerformersWithRoster({
    serverPerformersList: undefined,
    computedPerformersList: computed,
    allUsers: [{ id: "rep-1", name: "Alice", role: "Sales Representative" }],
  });

  assert.deepEqual(merged, computed);
});
