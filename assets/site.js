// Night mode button. The saved choice is applied in the page's head.
{
  const root = document.documentElement;
  const button = document.getElementById("theme");
  const isDark = () => root.dataset.theme === "dark";
  const label = () => { button.textContent = isDark() ? "Day mode" : "Night mode"; };
  button.addEventListener("click", () => {
    if (isDark()) delete root.dataset.theme; else root.dataset.theme = "dark";
    try { localStorage.setItem("theme", isDark() ? "dark" : "light"); } catch {}
    label();
  });
  label();
  button.hidden = false;
}
