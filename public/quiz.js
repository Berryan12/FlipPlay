const $ = id => document.getElementById(id);
let currentId = null;

async function api(path, options = {}) {
  const token = localStorage.getItem("flipplay_token");
  if (!token) { location.href = "auth.html"; throw new Error("Silakan login."); }
  const response = await fetch(`${window.FLIPPLAY_CONFIG.API_BASE_URL}/quiz${path}`, {
    ...options,
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` }
  });
  if (response.status === 401) { location.href = "auth.html"; }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || `Request gagal (${response.status})`);
  return body.data;
}

const show = text => { $("message").textContent = text; };

async function loadScore() {
  $("score").textContent = (await api("/score")).score;
}

async function newQuestion() {
  $("new").disabled = true;
  show("Memuat...");
  try {
    const question = await api("/questions", { method: "POST" });
    currentId = question.id;
    $("synopsis").textContent = question.synopsis;
    $("choices").replaceChildren(...question.choices.map(choice => {
      const button = document.createElement("button");
      button.textContent = choice.title;
      button.className = "rounded-lg border border-zinc-700 p-3 text-left hover:bg-zinc-800 disabled:opacity-60";
      button.onclick = () => answer(question.id, choice.id);
      return button;
    }));
    show("");
  } catch (error) { show(error.message); }
  finally { $("new").disabled = false; }
}

async function answer(questionId, mediaId) {
  const buttons = [...$("choices").children];
  buttons.forEach(b => b.disabled = true);
  try {
    const result = await api(`/questions/${questionId}/answer`, {
      method: "POST", body: JSON.stringify({ media_id: mediaId })
    });
    if (questionId === currentId) {
      show(`${result.is_correct ? "Benar!" : "Salah."} Jawabannya: ${result.correct.title}`);
    }
    await loadScore();
  } catch (error) {
    if (questionId !== currentId) return;
    show(error.message);
    buttons.forEach(b => b.disabled = false);
  }
}

$("new").onclick = newQuestion;
loadScore().catch(error => show(error.message));
