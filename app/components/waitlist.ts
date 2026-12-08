const unlockKey = "feefact-pro-waitlist-unlocked";
const apiBase = process.env.NEXT_PUBLIC_FEEFACT_API_BASE ?? "https://feefact-api.yixinyiyigaoqian.workers.dev";
const submissionError = "Could not join the waitlist. Please try again.";
const emailPattern = new RegExp(String.raw`^[^\s@,]+@(?:[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?\.)+(?:(?:\p{L}\p{M}*){2,}|xn--[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)$`, "iu");

export function hasWaitlistUnlock() {
  try {
    return window.localStorage.getItem(unlockKey) === "true";
  } catch {
    return false;
  }
}

export async function submitWaitlist(input: string, source: string) {
  const email = input.trim();
  if (email.length > 254 || !emailPattern.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  try {
    const response = await fetch(`${apiBase.replace(/\/$/, "")}/api/waitlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.toLowerCase(), source }),
    });
    if (!response.ok) throw new Error(submissionError);
  } catch {
    throw new Error(submissionError);
  }

  try {
    window.localStorage.setItem(unlockKey, "true");
  } catch {
    // A successful submission still unlocks this view if browser storage is unavailable.
  }
}
