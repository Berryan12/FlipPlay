const API = window.FLIPPLAY_CONFIG.API_BASE_URL;
const message = document.getElementById("auth-message");
function showMessage(text, error=false) {
  message.textContent = text; message.classList.remove("hidden","text-red-300","text-green-300");
  message.classList.add(error ? "text-red-300" : "text-green-300");
}
async function send(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST", headers: {"Accept":"application/json","Content-Type":"application/json"},
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) {
    const errors = data.errors ? Object.values(data.errors).flat().join(" ") : data.message;
    throw new Error(errors || `Request failed (${response.status})`);
  }
  return data;
}
function saveSession(data) {
  localStorage.setItem("flipplay_token", data.access_token);
  localStorage.setItem("flipplay_user", JSON.stringify(data.user));
}
document.getElementById("register-form").addEventListener("submit", async e => {
  e.preventDefault(); const button=e.submitter; button.disabled=true; button.textContent="Creating account...";
  try {
    const f=new FormData(e.currentTarget);
    const data=await send("/register",Object.fromEntries(f.entries()));
    saveSession(data); showMessage("Account created. Redirecting to FlipPlay...");
    location.href="index.html";
  } catch(err) { showMessage(err.message,true); }
  finally { button.disabled=false; button.textContent="Create account"; }
});
document.getElementById("login-form").addEventListener("submit", async e => {
  e.preventDefault(); const button=e.submitter; button.disabled=true; button.textContent="Signing in...";
  try {
    const f=new FormData(e.currentTarget);
    const data=await send("/login",Object.fromEntries(f.entries()));
    saveSession(data); showMessage("Login successful. Redirecting...");
    location.href="index.html";
  } catch(err) { showMessage(err.message,true); }
  finally { button.disabled=false; button.textContent="Sign in"; }
});
