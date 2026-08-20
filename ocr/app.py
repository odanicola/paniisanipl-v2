from io import BytesIO

from fastapi import FastAPI, File, UploadFile, HTTPException
from PIL import Image
import pytesseract


app = FastAPI()


ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
}


@app.get("/health")
def health():
    return {
        "status": "ok",
    }


@app.post("/ocr")
async def ocr(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPG and PNG files are supported.",
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="File is empty.",
        )

    try:
        image = Image.open(BytesIO(content))

        text = pytesseract.image_to_string(
            image,
            lang="eng+ind",
        )

        return {
            "success": True,
            "text": text,
        }

    except Exception as error:
        print("OCR error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to process image.",
        )
