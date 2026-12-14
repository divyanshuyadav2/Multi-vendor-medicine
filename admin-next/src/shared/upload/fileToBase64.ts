/** Reads a picked file as base64 text, without the `data:...;base64,` prefix (what the API's `image_base64` expects). */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ""));
    reader.onerror = () => reject(new Error("Failed to process image"));
    reader.readAsDataURL(file);
  });
}
