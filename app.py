from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from predict import predict_image

app = FastAPI(title="Leaf Disease API")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    return predict_image(await file.read())

@app.get("/health")
def health():
    return {"message": "Leaf disease API is running. Supported crops: rice, potato, tomato."}

# Keep this LAST, after the API routes
app.mount("/", StaticFiles(directory="static", html=True), name="static")