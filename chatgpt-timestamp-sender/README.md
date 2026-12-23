# ChatGPT Timestamp Sender

A minimal Chrome Manifest V3 extension. Clicking its toolbar icon on any `https://chatgpt.com/` conversation inserts the current computer-local timestamp into the prompt and clicks Send.

Timestamp format: `[YYYY-MM-DD HH:mm:ss]`

If the prompt already contains text, the timestamp is appended on a new line. The extension does not read or transmit chat content; it only interacts with the active ChatGPT tab after your toolbar click.

## Install in Chrome

1. Extract `chatgpt-timestamp-sender.zip`.
2. Open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked**.
5. Select the extracted `chatgpt-timestamp-sender` folder (the folder containing `manifest.json`).
6. Pin the extension using Chrome's puzzle-piece menu if needed.
7. Open any ChatGPT conversation and click the extension icon.

## Notes

- Works on the currently active ChatGPT tab, so the conversation URL can change.
- Uses `activeTab` and `scripting`; it does not request permanent access to all websites.
- The extension must be clicked while a ChatGPT tab is active.
- If ChatGPT changes its prompt/send-button markup, the selectors may need updating.
- If the timestamp is inserted but sending fails, the extension shows an error badge and leaves the text in the prompt for manual sending.
