(() => {
  const storageKey = "deltalab.theme";
  const validThemes = ["system", "light", "dark"];
  const root = document.documentElement;

  function readTheme() {
    try {
      const savedTheme = localStorage.getItem(storageKey);
      return validThemes.includes(savedTheme) ? savedTheme : "system";
    } catch {
      return "system";
    }
  }

  root.dataset.theme = readTheme();

  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.getElementById("theme");
    picker.value = root.dataset.theme;
    picker.closest(".theme-picker").hidden = false;

    picker.addEventListener("change", () => {
      root.dataset.theme = picker.value;

      try {
        localStorage.setItem(storageKey, picker.value);
      } catch {
        // The selected theme still applies when storage is unavailable.
      }
    });

    function syncTheme() {
      const theme = readTheme();
      root.dataset.theme = theme;
      picker.value = theme;
    }

    window.addEventListener("storage", (event) => {
      if (event.key === storageKey || event.key === null) syncTheme();
    });

    window.addEventListener("pageshow", (event) => {
      if (event.persisted) syncTheme();
    });
  });
})();
