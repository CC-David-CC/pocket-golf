import {describe, it} from "./test-shim.ts";
import {checkpointFiles} from "../src/view/checkpoint-files.ts";
import type {Host} from "../src/view/run.ts";
// @ts-ignore Node built-ins are provided by the native test runner.
import assert from "node:assert/strict";

function fixture(guest = true) {
  const session = {public: {kind: guest ? "anonymous" : "registered"}};
  let current = session;
  const calls: string[] = [];
  const stored = {data: new Uint8Array([42]), sha256: "a".repeat(64), version: "one", status: "synced"};
  const files = {
    owner: "test-owner",
    valid: () => session === current,
    storage: guest ? "temporary" : undefined,
    path: (value: string) => value.startsWith("/") ? value : "/" + value,
    files: {
      readBounded: async (path: string, limit: number) => {
        assert.equal(path, "/Hole 2.game.json");
        assert.equal(limit, 2 * 1024 * 1024);
        return stored;
      },
    },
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
  return {host, files, stored, calls, switchSession() { current = {...session}; }};
}

describe("Pocket Golf checkpoint location", () => {
  for (const guest of [true, false]) {
    const storage = guest ? "temporary" : "mirror";
    it("uses the current " + storage + " workspace and updates the title", async () => {
      const {host, calls, files} = fixture(guest);
      const round = checkpointFiles(host);
      assert.equal(await round.context(), files);
      const sha256 = "a".repeat(64);
      round.bind("/Hole 2.game.json", sha256);
      assert.deepEqual(host.w?.launchContext, {version: 1, storage, owner: files.owner, path: "/Hole 2.game.json", sha256});
      assert.equal(host.w?.title, "Hole 2.game.json — Pocket Golf");
      assert.deepEqual(calls, [storage, "render"]);
    });

    it("opens only the selected " + storage + " revision and rejects conflicts", async () => {
      const {host, stored} = fixture(guest);
      const round = checkpointFiles(host);
      assert.equal((await round.read("/Hole 2.game.json", stored.sha256)).file, stored);
      await assert.rejects(round.read("/Hole 2.game.json", "b".repeat(64)), /checkpoint changed/);
      stored.status = "conflict";
      await assert.rejects(round.read("/Hole 2.game.json"), /Resolve the conflict in Files/);
    });

    it("rejects a changed " + storage + " session even if the subject repeats", async () => {
      const {host, switchSession, calls} = fixture(guest);
      const round = checkpointFiles(host);
      const pending = round.context();
      switchSession();
      await assert.rejects(pending);
      assert.equal(round.valid(), false);
      await assert.rejects(round.context());
      round.bind("/stale.game.json", "a".repeat(64));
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
