(() => {
  "use strict";

  const urlForm = document.querySelector("#url-form");
  const urlInput = document.querySelector("#target-url");
  const urlStatus = document.querySelector("#url-status");
  const clearButton = document.querySelector("#clear-url");
  const htmlForm = document.querySelector("#html-form");
  const htmlInput = document.querySelector("#html-source");
  const htmlStatus = document.querySelector("#html-status");
  const fileInput = document.querySelector("#html-file");
  const fileName = document.querySelector("#file-name");
  const clearHtmlButton = document.querySelector("#clear-html");

  function showStatus(element, message, kind = "info") {
    element.textContent = message;
    element.dataset.kind = kind;
    element.classList.add("is-visible");
  }

  function hideStatus(element) {
    element.textContent = "";
    element.classList.remove("is-visible");
    delete element.dataset.kind;
  }

  urlForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!urlInput.value.trim()) {
      showStatus(urlStatus, "Enter one page URL to continue.", "warning");
      urlInput.focus();
      return;
    }
    showStatus(
      urlStatus,
      "The application shell is ready, but live URL analysis is not implemented yet. No network request was made. Live checking is scheduled for Phase 3.",
      "info"
    );
  });

  clearButton.addEventListener("click", () => {
    urlInput.value = "";
    hideStatus(urlStatus);
    urlInput.focus();
  });

  htmlForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!htmlInput.value.trim() && !fileInput.files.length) {
      showStatus(htmlStatus, "Paste HTML or choose an HTML file first.", "warning");
      htmlInput.focus();
      return;
    }
    showStatus(
      htmlStatus,
      "HTML analysis is not implemented yet. This preview has not read, uploaded, or processed your supplied HTML. Local HTML parsing will be added in Phase 4.",
      "info"
    );
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    fileName.textContent = file ? file.name : "No file selected";
    hideStatus(htmlStatus);
  });

  clearHtmlButton.addEventListener("click", () => {
    htmlInput.value = "";
    fileInput.value = "";
    fileName.textContent = "No file selected";
    hideStatus(htmlStatus);
    htmlInput.focus();
  });
})();
