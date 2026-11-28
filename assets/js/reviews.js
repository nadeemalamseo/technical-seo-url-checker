/* MarketLatch Tool Reviews — public reader + moderated submission UI.
 * Review storage and moderation are handled by the companion WordPress plugin.
 * This script never stores review content in browser storage.
 */
(() => {
  "use strict";

  const endpoint = "/wp-json/marketlatch/v1/tool-reviews/technical-seo-url-checker";
  const form = document.querySelector("#tool-review-form");
  const userList = document.querySelector("#tool-user-review-list");
  const developerList = document.querySelector("#tool-developer-feedback-list");
  const developerWrap = document.querySelector("#developer-feedback-wrap");
  const summaryValue = document.querySelector("#review-average");
  const summaryCount = document.querySelector("#review-count");
  const summaryStars = document.querySelector("#review-summary-stars");
  const status = document.querySelector("#review-form-status");
  const submitButton = document.querySelector("#review-submit");
  const typeSelect = document.querySelector("#reviewer-type");
  const ratingFieldset = document.querySelector("#review-rating-field");
  const ratingInputs = form ? [...form.querySelectorAll('input[name="rating"]')] : [];
  let schemaScript = null;

  if (!form || !userList || !summaryValue || !summaryCount || !typeSelect) return;

  const setMessage = (message, kind) => {
    status.textContent = message;
    status.className = "review-form-status" + (kind ? " is-" + kind : "");
    status.hidden = false;
  };

  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    }).format(date);
  };

  const makeStars = (rating) => {
    const stars = document.createElement("span");
    stars.className = "review-card-stars";
    stars.setAttribute("aria-label", String(rating) + " out of 5 stars");
    stars.textContent = "★".repeat(Math.max(0, Math.min(5, Number(rating) || 0))) +
      "☆".repeat(5 - Math.max(0, Math.min(5, Number(rating) || 0)));
    return stars;
  };

  const makeReviewCard = (review, isDeveloper) => {
    const article = document.createElement("article");
    article.className = "review-card";

    const top = document.createElement("div");
    top.className = "review-card-top";

    const name = document.createElement("strong");
    name.className = "review-card-name";
    name.textContent = review.name || (isDeveloper ? "Developer / QA contributor" : "Tool user");
    top.append(name);

    if (isDeveloper) {
      const label = document.createElement("span");
      label.className = "review-role-label";
      label.textContent = "Developer / QA feedback";
      top.append(label);
    } else {
      top.append(makeStars(review.rating));
    }

    article.append(top);

    const body = document.createElement("p");
    body.className = "review-card-body";
    body.textContent = review.body || "";
    article.append(body);

    const dateText = formatDate(review.date);
    if (dateText) {
      const date = document.createElement("time");
      date.className = "review-card-date";
      date.dateTime = review.date;
      date.textContent = dateText;
      article.append(date);
    }

    return article;
  };

  const renderList = (container, items, isDeveloper, emptyMessage) => {
    container.replaceChildren();
    if (!Array.isArray(items) || !items.length) {
      const empty = document.createElement("p");
      empty.className = "review-empty";
      empty.textContent = emptyMessage;
      container.append(empty);
      return;
    }
    items.forEach((item) => container.append(makeReviewCard(item, isDeveloper)));
  };

  const installReviewSchema = (schema) => {
    if (schemaScript) {
      schemaScript.remove();
      schemaScript = null;
    }

    if (!schema || schema["@type"] !== "SoftwareApplication" ||
        !schema.aggregateRating || Number(schema.aggregateRating.ratingCount) < 1) {
      return;
    }

    schemaScript = document.createElement("script");
    schemaScript.type = "application/ld+json";
    schemaScript.dataset.marketlatchReviewSchema = "true";
    schemaScript.textContent = JSON.stringify(schema);
    document.head.append(schemaScript);
  };

  const loadReviews = async () => {
    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: { "Accept": "application/json" },
        credentials: "same-origin",
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Review service is not available.");
      const data = await response.json();
      if (!data || !data.summary || !Array.isArray(data.reviews) || !Array.isArray(data.developer_feedback)) {
        throw new Error("The review service response is incomplete.");
      }
      const count = Number(data.summary.count) || 0;
      const average = data.summary.average;
      form.hidden = false;

      if (count > 0 && Number.isFinite(Number(average))) {
        summaryValue.textContent = Number(average).toFixed(1) + " / 5";
        summaryStars.textContent = "★".repeat(Math.round(Number(average))) +
          "☆".repeat(5 - Math.round(Number(average)));
        summaryStars.hidden = false;
        summaryCount.textContent = "Based on " + count + " approved tool-user " +
          (count === 1 ? "review" : "reviews") + ". Developer feedback is shown separately.";
      } else {
        summaryValue.textContent = "Not rated yet";
        summaryStars.hidden = true;
        summaryCount.textContent = "No approved tool-user reviews yet. Developer feedback is shown separately.";
      }

      renderList(
        userList,
        data.reviews,
        false,
        "No published user reviews yet. You can be the first to share your experience."
      );

      const developerItems = Array.isArray(data.developer_feedback) ? data.developer_feedback : [];
      developerWrap.hidden = developerItems.length === 0;
      renderList(developerList, developerItems, true, "");

      installReviewSchema(data.schema || null);
    } catch (error) {
      form.hidden = true;
      summaryValue.textContent = "Reviews are being set up";
      summaryStars.hidden = true;
      summaryCount.textContent = "The review service is not connected yet. You can still use the checker.";
      renderList(userList, [], false, "Approved reviews will appear here when the review service is active.");
      developerWrap.hidden = true;
      installReviewSchema(null);
    }
  };

  const updateRatingVisual = () => {
    const selectedIndex = ratingInputs.findIndex((input) => input.checked);
    ratingInputs.forEach((input, index) => {
      const label = input.closest("label");
      if (label) label.classList.toggle("is-selected", selectedIndex >= 0 && index <= selectedIndex);
    });
  };

  const toggleRating = () => {
    const isUser = typeSelect.value === "tool_user";
    ratingFieldset.hidden = !isUser;
    ratingInputs.forEach((input) => {
      input.required = isUser;
      if (!isUser) input.checked = false;
    });
    updateRatingVisual();
  };

  ratingInputs.forEach((input) => input.addEventListener("change", updateRatingVisual));

  typeSelect.addEventListener("change", toggleRating);
  toggleRating();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.hidden = true;

    if (!form.reportValidity()) return;

    const selectedRating = form.querySelector('input[name="rating"]:checked');
    const payload = {
      name: form.elements.name.value.trim(),
      reviewer_type: typeSelect.value,
      rating: selectedRating ? Number(selectedRating.value) : 0,
      review: form.elements.review.value.trim(),
      consent: form.elements.consent.checked,
      company_website: form.elements.company_website.value,
    };

    submitButton.disabled = true;
    submitButton.textContent = "Submitting…";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        credentials: "same-origin",
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Your feedback could not be submitted. Please try again.");
      }

      form.reset();
      toggleRating();
      setMessage(data.message || "Thank you. Your feedback has been sent for moderation.", "success");
    } catch (error) {
      setMessage(error.message || "The review service could not be reached. Please try again later.", "error");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Submit for moderation";
    }
  });

  // The form is revealed only after the review endpoint returns the expected data contract.
  form.hidden = true;
  loadReviews();
})();
