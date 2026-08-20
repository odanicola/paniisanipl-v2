import "server-only";

const OCR_SERVICE_URL = process.env.OCR_SERVICE_URL;

if (!OCR_SERVICE_URL) {
  throw new Error("OCR_SERVICE_URL is not configured.");
}

export async function analyzeReceipt(file: File) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(`${OCR_SERVICE_URL}/ocr`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(`OCR service failed: ${response.status} ${errorText}`);
  }

  return response.json();
}
