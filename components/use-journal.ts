"use client";
import { useState, useRef, useEffect } from "react";
import { type Journal, blank } from "@/lib/journal";
import {
  type Envelope,
  type Vault,
  createVault,
  isEnvelope,
  rewrapPassphrase,
  unlock as unlockVault,
  unlockWithRecovery,
  vaultSupported,
} from "@/lib/vault";

const key = "upa-journal-v1";
// Lock after this much inactivity, or sooner if the page has been in the background.
const IDLE_LOCK_MS = 10 * 60_000;
const HIDDEN_LOCK_MS = 3 * 60_000;

type Doc = {
  revision?: number;
  envelope?: unknown;
  journal?: Journal;
  legacy?: Journal;
};

export type VaultState = "loading" | "setup" | "locked" | "open";

// Fills in fields that older saved journals did not have.
function normalize(input: Journal): Journal {
  const saved: Journal = input ?? blank();
  if (
    !saved.walks &&
    saved.prefs.categories.length === 4 &&
    !saved.prefs.categories.includes("Steps")
  ) {
    saved.prefs = {
      ...saved.prefs,
      categories: [...saved.prefs.categories, "Steps"],
    };
  }
  const allPrevious = ["Tasks", "Habits", "Gym", "Food", "Steps"] as const;
  if (
    !saved.water &&
    allPrevious.every((c) => saved.prefs.categories.includes(c))
  ) {
    saved.prefs = {
      ...saved.prefs,
      categories: [
        ...new Set([
          ...saved.prefs.categories,
          "Water",
          "Supplements",
        ] as const),
      ],
    };
  }
  return {
    ...saved,
    walks: saved.walks ?? [],
    water: saved.water ?? [],
    supplements: saved.supplements ?? [],
  };
}

export function useJournal() {
  const [j, set] = useState<Journal>(blank),
    [mode, setMode] = useState("loading"),
    [email, setEmail] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [vaultState, setVaultState] = useState<VaultState>("loading"),
    [recoveryKey, setRecoveryKey] = useState<string | null>(null),
    [vaultError, setVaultError] = useState(""),
    [hasLegacy, setHasLegacy] = useState(false);
  const revision = useRef(0),
    lock = useRef(false),
    modeRef = useRef("loading"),
    vault = useRef<Vault | null>(null),
    envelope = useRef<Envelope | null>(null),
    legacy = useRef<Journal | null>(null),
    activity = useRef(Date.now());

  async function load() {
    try {
      if (!vaultSupported())
        throw Error(
          window.isSecureContext
            ? "This browser does not provide the Web Crypto API required to encrypt your journal."
            : "Journal encryption requires a secure connection. Open UPA over HTTPS (or localhost on this same device); a local network address such as 192.168.x.x over HTTP cannot securely encrypt your journal.",
        );
      const r = await fetch("/api/journal", { cache: "no-store" });
      if (!r.ok) throw Error();
      const data = (await r.json()) as {
        mode: "local" | "account";
        email?: string;
        envelope?: unknown;
        legacy?: Journal;
        revision?: number;
      };
      const doc: Doc | null =
        data.mode === "local"
          ? (JSON.parse(localStorage.getItem(key) ?? "null") as Doc | null)
          : data;
      revision.current = doc?.revision ?? 0;
      modeRef.current = data.mode;
      setEmail(data.mode === "account" ? (data.email ?? null) : null);
      setMode(data.mode);
      setError("");
      const stored = doc?.envelope;
      if (isEnvelope(stored)) {
        envelope.current = stored;
        legacy.current = null;
        if (vault.current) {
          // Already unlocked in this tab: refresh from the newer saved copy.
          try {
            set(normalize((await vault.current.open(stored)) as Journal));
            setVaultState("open");
            return;
          } catch {
            vault.current = null;
          }
        }
        set(blank());
        setVaultState("locked");
      } else {
        envelope.current = null;
        vault.current = null;
        // An older plaintext journal is encrypted the first time a passphrase is set.
        legacy.current = (data.mode === "local" ? doc?.journal : doc?.legacy) ?? null;
        set(blank());
        setHasLegacy(!!legacy.current);
        setVaultState("setup");
      }
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : "Could not open your saved journal. Retry to load your records.",
      );
      setMode("error");
      setEmail(null);
    }
  }

  useEffect(() => {
    void load();
    const listener = (e: StorageEvent) => {
      if (e.key === key) void load();
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, []);

  // Auto-lock: forget the key after inactivity or time in the background.
  useEffect(() => {
    if (vaultState !== "open") return;
    const touch = () => {
      activity.current = Date.now();
    };
    const events = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    events.forEach((n) => window.addEventListener(n, touch, { passive: true }));
    let hiddenAt: number | null = null;
    const visibility = () => {
      if (document.hidden) hiddenAt = Date.now();
      else {
        if (hiddenAt && Date.now() - hiddenAt > HIDDEN_LOCK_MS) lockNow();
        hiddenAt = null;
        touch();
      }
    };
    document.addEventListener("visibilitychange", visibility);
    const timer = window.setInterval(() => {
      if (!document.hidden && Date.now() - activity.current > IDLE_LOCK_MS)
        lockNow();
    }, 15_000);
    return () => {
      events.forEach((n) => window.removeEventListener(n, touch));
      document.removeEventListener("visibilitychange", visibility);
      window.clearInterval(timer);
    };
  }, [vaultState]);

  function lockNow() {
    vault.current = null;
    set(blank());
    setVaultError("");
    setVaultState(envelope.current ? "locked" : "setup");
  }

  // Writes an already-encrypted envelope. The server and localStorage only ever see ciphertext.
  async function write(next: Envelope) {
    if (modeRef.current === "local") {
      const previous = JSON.parse(localStorage.getItem(key) ?? "null");
      if ((previous?.revision ?? 0) !== revision.current)
        throw Error(
          "Your journal changed in another tab. Reload your records before saving.",
        );
      localStorage.setItem(
        key,
        JSON.stringify({ revision: revision.current + 1, envelope: next }),
      );
    } else {
      const r = await fetch("/api/journal", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision: revision.current, envelope: next }),
      });
      if (r.status === 409)
        throw Error(
          "Another session changed this journal. Reload your records before saving.",
        );
      if (!r.ok)
        throw Error("Could not save. Your input is still here. Please retry.");
    }
    revision.current++;
    envelope.current = next;
  }

  async function commit(next: Journal) {
    if (
      lock.current ||
      !["local", "account"].includes(modeRef.current) ||
      !vault.current
    )
      return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await write(await vault.current.seal(next));
      set(next);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Save failed. Please retry.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function setup(passphrase: string) {
    if (lock.current) return false;
    lock.current = true;
    setVaultError("");
    try {
      const start = normalize(legacy.current ?? blank());
      const created = await createVault(passphrase, start);
      await write(created.envelope);
      vault.current = created.vault;
      legacy.current = null;
      setHasLegacy(false);
      set(start);
      setRecoveryKey(created.recoveryKey);
      activity.current = Date.now();
      return true;
    } catch (err) {
      setVaultError(
        err instanceof Error
          ? err.message
          : "Could not protect the journal. Please retry.",
      );
      return false;
    } finally {
      lock.current = false;
    }
  }

  // Called once the person confirms they stored the recovery key.
  function finishSetup() {
    setRecoveryKey(null);
    setVaultState("open");
  }

  async function unlock(passphrase: string) {
    if (!envelope.current) return false;
    setVaultError("");
    try {
      const opened = await unlockVault(envelope.current, passphrase);
      vault.current = opened.vault;
      set(normalize(opened.journal as Journal));
      activity.current = Date.now();
      setVaultState("open");
      return true;
    } catch {
      setVaultError("That passphrase did not unlock this journal.");
      return false;
    }
  }

  // Forgotten passphrase: the recovery key opens the journal and sets a new passphrase.
  async function recover(recovery: string, newPassphrase: string) {
    if (!envelope.current || lock.current) return false;
    lock.current = true;
    setVaultError("");
    try {
      const opened = await unlockWithRecovery(envelope.current, recovery);
      const re = await rewrapPassphrase(
        envelope.current,
        recovery,
        newPassphrase,
        opened.journal,
      );
      await write(re.envelope);
      vault.current = re.vault;
      set(normalize(opened.journal as Journal));
      activity.current = Date.now();
      setVaultState("open");
      return true;
    } catch (err) {
      setVaultError(
        err instanceof Error && /short|conflict|another|save/i.test(err.message)
          ? err.message
          : "That recovery key did not unlock this journal.",
      );
      return false;
    } finally {
      lock.current = false;
    }
  }

  return {
    j,
    mode,
    email,
    error,
    busy,
    commit,
    load,
    vaultState,
    recoveryKey,
    vaultError,
    hasLegacy,
    setup,
    finishSetup,
    unlock,
    recover,
    lockNow,
  };
}
