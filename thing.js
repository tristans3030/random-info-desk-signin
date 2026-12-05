document.getElementById("openGame").addEventListener("click", function () {
  const doc = document.implementation.createHTMLDocument("Flappy Bird");
  doc.body.style.margin = "0";
  doc.body.style.overflow = "hidden";
  doc.body.style.background = "#000";

  const frame = doc.createElement("iframe");
  frame.src = "https://tristans3030.github.io/flappy-bird-godot-html/";
  frame.style.width = "100vw";
  frame.style.height = "100vh";
  frame.style.border = "none";
  frame.setAttribute("allow", "fullscreen");
  doc.body.appendChild(frame);

  const html = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
});