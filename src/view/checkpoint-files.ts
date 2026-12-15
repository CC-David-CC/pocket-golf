import type {Host} from "./run.ts";

// Bind a round to the session that opened it. A fresh guest session can reuse
// a subject, but must never inherit the previous tab's checkpoint handles.
export function checkpointFiles(host: Host) {
  const session = host.session?.();
  const guest = session?.public.kind === "anonymous";
  const storage = guest ? "temporary" : "mirror";
  const subject = () => guest ? host.storage.workspaceOwner?.() : host.storage.signedInSubject();
  const owner = subject();
  const launch = host.w?.launchContext;
  if (!owner || (launch && (launch.owner !== owner || launch.storage !== storage))) {
    throw new Error("Reopen Pocket Golf in the current session.");
  }
  const valid = () => host.session?.() === session && subject() === owner;
  async function context() {
    if (!valid()) throw new Error("The session changed. Reopen Pocket Golf.");
    const files = guest ? await host.storage.workspaceMirrorContext?.() : await host.storage.mirrorFileContext();
    if (!files || !valid() || !files.valid() || files.owner !== owner ||
        (files.storage ?? "mirror") !== storage) {
      throw new Error("Checkpoint files are unavailable in this session.");
    }
    return files;
  }
  const bind = (path: string) => {
    if (!valid() || !host.w) return;
    host.w.launchContext = Object.freeze({version: 1, storage, path, owner});
    host.w.title = path.split("/").pop() + " — Pocket Golf";
    host.desktop?.render();
  };
  return {owner, guest, valid, context, bind};
}
