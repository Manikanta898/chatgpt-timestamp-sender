
const field = document.getElementById("targetUrl");

const status = document.getElementById("status");


// Load previously saved URL.
chrome.storage.sync.get(
  { targetUrl: "" },
  data => {
    field.value = data.targetUrl;
  }
);


// Save new URL.
document.getElementById("save").addEventListener(
  "click",
  async () => {

    try {

      const value = field.value.trim();

      const url = new URL(value);

      if (
        url.protocol !== "https:" ||
        url.hostname !== "chatgpt.com" ||
        !url.pathname.includes("/c/")
      ) {
        throw new Error(
          "Enter a valid ChatGPT conversation URL containing /c/."
        );
      }

      await chrome.storage.sync.set({
        targetUrl: value
      });

      status.textContent = "Saved successfully!";
      status.style.color = "green";

    } catch (error) {

      status.textContent =
        error.message || "Invalid URL";

      status.style.color = "red";
    }
  }
);
