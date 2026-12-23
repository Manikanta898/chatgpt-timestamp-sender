
chrome.action.onClicked.addListener(async () => {
  // Remember the tab that was active when the extension was clicked.
  const activeTabs = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });

  const originalTab = activeTabs[0];

  try {
    const { targetUrl = "" } =
      await chrome.storage.sync.get("targetUrl");

    const target = normalizeUrl(targetUrl);

    if (!target) {
      await showStatus(
        "SET",
        "#b54708",
        "Configure your target ChatGPT conversation in Extension Options."
      );
      return;
    }

    const tabs = await chrome.tabs.query({
      url: "https://chatgpt.com/*"
    });

    const matches = tabs.filter(tab =>
      tab.id && normalizeUrl(tab.url) === target
    );

    if (matches.length === 0) {
      await showStatus(
        "NO",
        "#b42318",
        "Configured ChatGPT conversation is not currently open."
      );
      return;
    }

    matches.sort(
      (a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0)
    );

    const targetTab = matches[0];

    const results = await chrome.scripting.executeScript({
      target: { tabId: targetTab.id },
      func: insertTimestampAndSend
    });

    const result = results?.[0]?.result;

    if (!result?.ok) {
      throw new Error(
        result?.error || "Unable to send timestamp."
      );
    }

    await showStatus(
      "OK",
      "#16803c",
      `Timestamp sent: ${result.timestamp}`
    );

  } catch (error) {
    await showStatus(
      "ERR",
      "#b42318",
      error?.message || "Something went wrong."
    );

  } finally {
    // Restore the tab that was active before clicking the extension.
    if (originalTab?.id) {
      try {
        await chrome.tabs.update(originalTab.id, {
          active: true
        });

        await chrome.windows.update(originalTab.windowId, {
          focused: true
        });
      } catch (error) {
        console.error("Could not restore original tab:", error);
      }
    }
  }
});


function normalizeUrl(value) {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "chatgpt.com"
    ) {
      return "";
    }

    return (
      url.origin +
      url.pathname.replace(/\/+$/, "")
    );

  } catch {
    return "";
  }
}


async function showStatus(text, color, title) {
  await chrome.action.setBadgeText({ text });

  await chrome.action.setBadgeBackgroundColor({
    color
  });

  await chrome.action.setTitle({
    title
  });

  setTimeout(() => {
    chrome.action.setBadgeText({ text: "" });
  }, 2500);
}


async function insertTimestampAndSend() {
  const pad = n => String(n).padStart(2, "0");

  const now = new Date();

  const timestamp =
    `[${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}]`;

  const composer =
    document.querySelector("#prompt-textarea") ||
    document.querySelector('[contenteditable="true"][data-testid*="prompt"]') ||
    document.querySelector('[contenteditable="true"][role="textbox"]') ||
    document.querySelector("textarea");

  if (!composer) {
    return {
      ok: false,
      error: "Prompt box not found in configured conversation."
    };
  }

  composer.focus();

  if (
    composer instanceof HTMLTextAreaElement ||
    composer instanceof HTMLInputElement
  ) {
    const proto =
      composer instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;

    const setter =
      Object.getOwnPropertyDescriptor(proto, "value")?.set;

    const existing = composer.value || "";

    const next = existing
      ? existing + "\n" + timestamp
      : timestamp;

    if (setter) {
      setter.call(composer, next);
    } else {
      composer.value = next;
    }

    composer.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: timestamp
      })
    );

    composer.dispatchEvent(
      new Event("change", { bubbles: true })
    );

  } else {
    const existing = (
      composer.innerText ||
      composer.textContent ||
      ""
    ).trimEnd();

    const insertion = existing
      ? "\n" + timestamp
      : timestamp;

    const selection = window.getSelection();

    if (selection) {
      const range = document.createRange();

      range.selectNodeContents(composer);
      range.collapse(false);

      selection.removeAllRanges();
      selection.addRange(range);
    }

    const inserted = document.execCommand(
      "insertText",
      false,
      insertion
    );

    if (!inserted) {
      return {
        ok: false,
        error: "Could not insert timestamp into ChatGPT prompt."
      };
    }
  }

  const findSendButton = () =>
    document.querySelector('button[data-testid="send-button"]') ||
    document.querySelector('button[aria-label="Send prompt"]') ||
    document.querySelector('button[aria-label^="Send"]');

  const deadline = Date.now() + 3000;

  let sendButton;

  while (Date.now() < deadline) {
    sendButton = findSendButton();

    if (
      sendButton &&
      !sendButton.disabled &&
      sendButton.getAttribute("aria-disabled") !== "true"
    ) {
      break;
    }

    await new Promise(resolve => setTimeout(resolve, 100));
  }

  if (
    !sendButton ||
    sendButton.disabled ||
    sendButton.getAttribute("aria-disabled") === "true"
  ) {
    return {
      ok: false,
      error: "Timestamp inserted, but Send was unavailable."
    };
  }

  sendButton.click();

  return {
    ok: true,
    timestamp
  };
}