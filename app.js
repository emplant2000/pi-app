(() => {
  const status = document.getElementById("status");
  const identity = document.getElementById("identity");
  let sessionToken = null;

  function onIncompletePaymentFound(payment) {
    // Surface the incomplete payment for app-specific handling without trusting it as identity.
    console.info("Incomplete Pi payment found", payment);
  }

  async function signIn() {
    try {
      if (!window.Pi) {
        throw new Error("The Pi SDK did not load.");
      }

      await window.Pi.init({ version: "2.0" });
      const authResult = await window.Pi.authenticate(
        ["username"],
        onIncompletePaymentFound
      );
      const accessToken = authResult && authResult.accessToken;
      if (!accessToken) {
        throw new Error("Pi authentication did not return an access token.");
      }

      const response = await fetch(
        "https://backend.appstudio-u7cm9zhmha0ruwv8.piappengine.com/pi/auth/v1/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken })
        }
      );
      if (!response.ok) {
        throw new Error(`App Studio login failed (${response.status}).`);
      }

      const result = await response.json();
      if (!result.sessionToken || !result.user || !result.user.uid || !result.user.username) {
        throw new Error("App Studio returned an invalid login response.");
      }

      // Keep the session in memory only. Use this server-verified identity for authorization.
      sessionToken = result.sessionToken;
      identity.textContent = `Signed in as ${result.user.username}`;
      identity.hidden = false;
      status.textContent = "Signed in successfully.";
      window.dispatchEvent(new CustomEvent("pi-authenticated", {
        detail: { sessionToken, user: result.user }
      }));
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Pi sign-in failed.";
    }
  }

  window.addEventListener("DOMContentLoaded", signIn, { once: true });
})();
