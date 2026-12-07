(() => {
  // Stop page handlers while leaving the browser's default action available.
  const keepDefault = event => event.stopImmediatePropagation();
  const options = { capture: true, passive: true };
  for (const name of ["copy", "cut", "paste", "contextmenu", "selectstart"]) {
    window.addEventListener(name, keepDefault, options);
  }

  function keepShortcut(event) {
    if (event.altKey || event.isComposing) return;
    const key = event.key.toLowerCase();
    const primary = event.ctrlKey || event.metaKey;
    const clipboardShortcut = primary && (
      (!event.shiftKey && ["a", "c", "v", "x", "insert"].includes(key)) ||
      (event.shiftKey && key === "v")
    );
    const shiftShortcut = !primary && event.shiftKey && ["insert", "delete"].includes(key);
    if (clipboardShortcut || shiftShortcut) keepDefault(event);
  }

  for (const name of ["keydown", "keypress", "keyup"]) {
    window.addEventListener(name, keepShortcut, options);
  }
  window.addEventListener("beforeinput", event => {
    if (["insertFromPaste", "insertFromPasteAsQuotation", "deleteByCut"].includes(event.inputType)) {
      keepDefault(event);
    }
  }, options);
})();
