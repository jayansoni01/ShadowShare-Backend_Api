import express from "express";
import multer from "multer";
import fs from "fs";
import { insertFile, getFileByHash, getFileNameById } from "./mongo.js";
import { sendDocument, downloadFile } from "./telegram.js";
import crypto from "crypto";
import os from "os"; // 🆕 to fetch your local network IP

function generateHash(length = 8) {
  return crypto.randomBytes(length / 2).toString("hex");
}

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(express.json());

// Upload endpoint
app.post("/upload", upload.single("file"), async (req, res) => {

  if (!req.file) {
    return res.status(400).json({ success: false, error: "No file received" });
  }

  console.log("Received file:", req.file);

  let telegramRes;
  try {
    telegramRes = await sendDocument(req.file.path, req.file.originalname);
    console.log("Telegram response:", telegramRes);
  } catch (tErr) {
    console.error("Telegram upload failed:", tErr.response?.data || tErr.message);
    return res.status(500).json({ success: false, error: "Telegram upload failed" });
  }

  let dbRes;
  try {
    dbRes = await insertFile({
      _id: generateHash(),
      message_id: telegramRes.result.message_id,
      telegram_file_id: telegramRes.result.document.file_id,
      file_name: req.file.originalname,
    });

    console.log("MongoDB insert Successful, result:", dbRes);
  } catch (mErr) {
    console.error("MongoDB insert failed:", mErr.message);
    return res.status(500).json({ success: false, error: "MongoDB insert failed" });
  }

  res.json({ success: true, hashCode: dbRes.insertedId });
});

// Download endpoint
app.get("/download/:hash", async (req, res) => {
  try {
    const hash = req.params.hash;
    const record = await getFileByHash(hash);
    if (!record) return res.status(404).json({ success: false, error: "Not found" });

    const name = await getFileNameById(hash);
    const downloadUrl = await downloadFile(record.telegram_file_id);
    res.json({ success: true, file_name: name, downloadUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = 3000;
const HOST = "0.0.0.0"; // 🆕 allows access from local + Wi-Fi

// 🆕 Optional: get your local Wi-Fi IP address to display
function getLocalIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address; // returns something like 192.168.1.105
      }
    }
  }
  return "localhost";
}

app.listen(PORT, HOST, () => {
  const localIp = getLocalIp();
  console.log(`✅ Server running locally: http://localhost:${PORT}`);
  console.log(`🌐 Accessible on Wi-Fi: http://${localIp}:${PORT}`);
});
