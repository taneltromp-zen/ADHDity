export const BUY_URL = "https://adhdity.gumroad.com/l/meal-rescue";
let active = false;
export async function refreshPremium() {
  try {
    const r = await fetch("/api/premium/", {
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    active = r.ok && (await r.json()).premium === true;
  } catch {
    active = false;
  }
  return active;
}
function notify() {
  window.dispatchEvent(new Event("adhdity-premium-change"));
}
export async function activatePremium(code) {
  const r = await fetch("/api/premium/", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Activation failed. Please try again.");
  active = data.premium === true;
  notify();
  return active;
}
export async function signOutPremium() {
  const r = await fetch("/api/premium/", {
    method: "DELETE",
    credentials: "same-origin",
  });
  if (!r.ok) throw Error("Could not sign out. Try again.");
  active = false;
  notify();
}
export function showPaywall(reason = "planner") {
  if (document.getElementById("adhdity-paywall-modal")) return;
  const previous = document.activeElement;
  const modal = document.createElement("dialog");
  modal.id = "adhdity-paywall-modal";
  modal.className = "adp-pw";
  modal.setAttribute("aria-labelledby", "adpPwTitle");
  const title =
    reason === "saves" ? "Keep all your safe foods" : "Let us plan your week";
  modal.innerHTML = `<div class="adp-pw__card"><button class="adp-pw__close" type="button" aria-label="Close">×</button><div class="adp-pw__emoji" aria-hidden="true">🗓️</div><h2 class="adp-pw__title" id="adpPwTitle">${title}</h2><p class="adp-pw__text">Save your safe foods, plan five dinners and get your grocery list.</p><div class="adp-pw__box"><p class="adp-pw__price">$5 <small>/ month</small></p><ul class="adp-pw__list"><li>Unlimited saved meals</li><li>Plan my week in one tap</li><li>Grocery list to copy, share or email</li></ul></div><a class="adp-pw__buy" href="${BUY_URL}" target="_blank" rel="noopener">Get Premium on Gumroad</a><form><label class="adp-pw__label" for="premium-access-code">Already paid? Enter your access code</label><div class="adp-pw__row"><input class="adp-pw__input" type="password" id="premium-access-code" aria-describedby="premium-code-status" autocomplete="current-password" required maxlength="256" placeholder="Code from your Gumroad purchase"><button class="adp-pw__unlock" type="submit">Unlock Premium</button></div><p id="premium-code-status" class="adp-pw__msg" role="status" aria-live="polite"></p></form><p class="adp-pw__help"><a href="https://app.gumroad.com/library" target="_blank" rel="noopener">Find your purchase and access code</a></p><a class="adp-pw__game" href="/games/foureyes/" target="_blank" rel="noopener">🥚 Play Four Eyes</a></div>`;
  document.body.append(modal);
  modal.querySelector(".adp-pw__close").onclick = () => modal.close();
  modal.addEventListener("close", () => {
    modal.remove();
    previous?.focus();
  });
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });
  modal.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = modal.querySelector("[type=submit]"),
      message = modal.querySelector("[role=status]");
    button.disabled = true;
    message.textContent = "Checking your access code…";
    try {
      await activatePremium(modal.querySelector("input").value.trim());
      modal.close();
    } catch (error) {
      message.textContent = error.message;
      button.disabled = false;
      modal.querySelector("input").setAttribute("aria-invalid", "true");
      modal.querySelector("input").focus();
    }
  });
  modal.showModal();
  modal.querySelector("input").focus();
}
export async function initializePremium() {
  window.ADHdityPremium = {
    isPremium: () => active,
    showPaywall,
    trackMeal: () => true,
  };
  await refreshPremium();
  notify();
}
