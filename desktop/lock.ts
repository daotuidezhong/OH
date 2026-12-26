export {};

const SIZE = 6;
const lock = document.querySelector<HTMLElement>(".lock")!;
const note = document.getElementById("lock-note")!;
const dots = [...document.querySelectorAll(".lock-dots i")];
const keys = [...document.querySelectorAll<HTMLButtonElement>(".lock-keys button")];
const bridge = (window as unknown as { gameUpdater?: { lock?: { open: (code: string) => Promise<boolean> } } }).gameUpdater?.lock;
let code = "";
let busy = false;

const show = () => dots.forEach((dot, index) => dot.classList.toggle("on", index < code.length));

async function press(key: string) {
  if (busy) return;
  if (key === "back") { code = code.slice(0, -1); show(); return; }
  lock.classList.remove("is-wrong");
  note.textContent = "输入密码开门";
  code += key;
  show();
  if (code.length < SIZE) return;
  busy = true;
  lock.classList.add("is-checking");
  const right = await bridge?.open(code).catch(() => false);
  lock.classList.remove("is-checking");
  code = "";
  if (right) { lock.classList.add("is-open"); return; } // 门开了，主进程接着打开小屋
  lock.classList.add("is-wrong");
  note.textContent = "密码不对，再试一次";
  show();
  busy = false;
}

for (const button of keys) button.addEventListener("click", () => { void press("back" in button.dataset ? "back" : button.textContent!); });
window.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key === "Backspace" ? "back" : /^\d$/.test(event.key) ? event.key : "";
  if (!key || event.repeat && key !== "back") return;
  event.preventDefault();
  const button = keys.find((item) => (key === "back" ? "back" in item.dataset : item.textContent === key));
  button?.classList.add("down");
  window.setTimeout(() => button?.classList.remove("down"), 110);
  void press(key);
});
