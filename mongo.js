import { MongoClient } from "mongodb";
import { MONGO_URI, DB_NAME, FILES_COLLECTION } from "./config.js";

const client = new MongoClient(MONGO_URI);
await client.connect();
const db = client.db(DB_NAME);
const filesCol = db.collection(FILES_COLLECTION);


export async function insertFile(doc) {
    doc.uploadedAt = new Date();
    doc.downloads = 0;
    return await filesCol.insertOne(doc);
}

export async function getFileByHash(hash) {
    return await filesCol.findOne({ _id: hash });
}

export async function getFileNameById(hash) {
    try {
        const record = await filesCol.findOne(
            { _id: hash },
            { projection: { file_name: 1, _id: 0 } } // only return file_name
        );
        return record ? record.file_name : null;
    } catch (err) {
        console.error("Error fetching file name:", err);
        return null;
    }
}
