import fs from "fs";
import axios from "axios";
import FormData from "form-data"; // important

import { BOT_TOKEN, TELEGRAM_CHAT_ID } from "./config.js";

const BASE_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

export async function sendDocument(filePath, caption) {
    const form = new FormData();
    form.append("chat_id", TELEGRAM_CHAT_ID);
    form.append("document", fs.createReadStream(filePath)); // read file as stream
    if (caption) form.append("caption", caption);

    const response = await axios.post(`https://api.telegram.org/bot${BOT_TOKEN}/sendDocument`, form, {
        headers: form.getHeaders(), // Node-compatible headers
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
    });

    return response.data; // contains message_id, document.file_id, etc.
}

export async function downloadFile(fileId) {
    // Step 1: Get file path
    console.log("File Downloaded at fileId: ", fileId)
    const res1 = await axios.get(`${BASE_URL}/getFile`, { params: { file_id: fileId } });
    const filePath = res1.data.result.file_path;

    // Step 2: Download file from Telegram
    const downloadUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${filePath}`;
    return downloadUrl; // frontend can download directly
}
