import {describe, it} from "./test-shim.ts";
import {checkpointFiles} from "../src/view/checkpoint-files.ts";
import type {Host} from "../src/view/run.ts";
// @ts-ignore Node built-ins are provided by the native test runner.
import assert from "node:assert/strict";

function fixture(guest = true) {
  const session = {public: {kind: guest ? "anonymous" : "registered"}};
  let current = session;
  const calls: string[] = [];
  const files = {
    owner: "test-owner",
    valid: () => session === current,
    storage: guest ? "temporary" : undefined,
  };
  const host = {
    session: () => current,
    w: {},
    desktop: {render: () => calls.push("render")},
    storage: {
      signedInSubject: () => guest ? null : "test-owner",
      workspaceOwner: () => "test-owner",
      workspaceMirrorContext: async () => { calls.push("temporary"); return files; },
      mirrorFileContext: async () => { calls.push("mirror"); return files; },
    },
  } as unknown as Host;
  return {host, files, calls, switchSession() { current = {...session}; }};
}

describe("Pocket Golf checkpoint location", () => {
  for (const guest of [true, false]) {
    const storage = guest ? "temporary" : "mirror";
    it("uses the current " + storage + " workspace and updates the title", async () => {
      const {host, calls, files} = fixture(guest);
      const round = checkpointFiles(host);
      assert.equal(await round.context(), files);
      round.bind("/Hole 2.game.json");
      assert.deepEqual(host.w?.launchContext, {version: 1, storage, owner: files.owner, path: "/Hole 2.game.json"});
      assert.equal(host.w?.title, "Hole 2.game.json — Pocket Golf");
      assert.deepEqual(calls, [storage, "render"]);
    });

    it("rejects a changed " + storage + " session even if the subject repeats", async () => {
      const {host, switchSession, calls} = fixture(guest);
      const round = checkpointFiles(host);
      const pending = round.context();
      switchSession();
      await assert.rejects(pending);
      assert.equal(round.valid(), false);
      await assert.rejects(round.context());
      round.bind("/stale.game.json");
      assert.equal(host.w?.launchContext, undefined);
      assert.deepEqual(calls, [storage]);
    });

    it("rejects mismatched " + storage + " owners, launch handles and storage", async () => {
      const {host, files} = fixture(guest);
      const round = checkpointFiles(host);
      files.owner = "other";
      await assert.rejects(round.context());
      files.owner = "test-owner";
      files.storage = guest ? undefined : "temporary";
      await assert.rejects(round.context());
      host.w!.launchContext = {version: 1, storage, owner: "other", path: "/wrong.game.json"};
      assert.throws(() => checkpointFiles(host));
      host.w!.launchContext = {version: 1, storage: guest ? "mirror" : "temporary", owner: "test-owner", path: "/wrong.game.json"};
      assert.throws(() => checkpointFiles(host));
    });
  }

  it("never falls back to server files for a guest", async () => {
    const {host, calls} = fixture();
    delete host.storage.workspaceMirrorContext;
    await assert.rejects(checkpointFiles(host).context());
    assert.deepEqual(calls, []);
  });
});
