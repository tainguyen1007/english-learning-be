const { configured } = require("../config/cloudinary");
const { randomUUID } = require("node:crypto");
async function upload(buffer, kind, ownerId) {
  const client = configured();
  const root = process.env.CLOUDINARY_FOLDER || "english-learning";
  try {
    return await new Promise((resolve, reject) => {
      const stream = client.uploader.upload_stream(
        {
          resource_type: "image",
          public_id: `${root}/${kind}/${ownerId}/${randomUUID()}`,
          overwrite: false,
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          timeout: 60000,
        },
        (error, result) => {
          if (error) return reject(error);
          if (!result?.secure_url || !result?.public_id)
            return reject(new Error("Missing upload result"));
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        },
      );
      stream.on("error", reject);
      stream.end(buffer);
    });
  } catch {
    throw Object.assign(
      new Error("Cloudinary could not upload image; please try again"),
      { status: 502, expose: true },
    );
  }
}
async function remove(publicId) {
  if (!publicId) return;
  const result = await configured().uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
  if (!["ok", "not found"].includes(result.result))
    throw new Error("Image cleanup failed");
}

async function cleanup(publicId) {
  if (!publicId) return true;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await remove(publicId);
      return true;
    } catch {}
  }

  console.error("Cloudinary cleanup required:", publicId);
  return false;
}
module.exports = { upload, remove, cleanup };
