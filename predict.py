import json, io, base64
import numpy as np
import torch, timm
import torch.nn.functional as F
from PIL import Image
from torchvision import transforms
from matplotlib import colormaps

CLASSES = json.load(open("models/classes.json"))

TF = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

model = timm.create_model("efficientnet_b0", pretrained=False, num_classes=len(CLASSES))
model.load_state_dict(torch.load("models/best.pt", map_location="cpu"))
model.eval()

JET = colormaps["jet"]


def make_heatmap(img, cam):
    """Overlay the Grad-CAM map on the photo and return a base64 PNG string."""
    img224 = img.resize((224, 224))
    cam_img = Image.fromarray((cam * 255).astype("uint8")).resize((224, 224), Image.BILINEAR)
    cam_arr = np.array(cam_img) / 255.0
    colored = (JET(cam_arr)[:, :, :3] * 255).astype("uint8")
    blended = (0.55 * np.array(img224) + 0.45 * colored).astype("uint8")
    buf = io.BytesIO()
    Image.fromarray(blended).save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def predict_image(image_bytes, threshold=0.6):
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    x = TF(img).unsqueeze(0)

    # Forward pass in two parts so we can grab the last feature maps for Grad-CAM
    model.zero_grad()
    feats = model.forward_features(x)
    feats.retain_grad()
    out = model.forward_head(feats)
    p = F.softmax(out, 1)[0].detach()

    # Gradient of the top class score with respect to the feature maps
    idx = out.argmax(1).item()
    out[0, idx].backward()
    w = feats.grad.mean(dim=(2, 3), keepdim=True)
    cam = F.relu((w * feats).sum(1))[0].detach().numpy()
    cam = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)

    top = torch.topk(p, 3)
    results = [{"label": CLASSES[i], "probability": round(float(s), 3)}
               for s, i in zip(top.values, top.indices)]
    first, second = results[0], results[1]

    if first["probability"] < threshold:
        status = "uncertain: try a clearer photo"
    elif {first["label"], second["label"]} == {"rice__healthy", "rice__hispa"} \
            and second["probability"] > 0.25:
        status = "uncertain: healthy and hispa look alike"
    elif first["label"].endswith("__healthy") and first["probability"] < 0.8:
        status = "uncertain: not sure the leaf is healthy"
    else:
        status = "confident"

    return {"status": status, "top3": results, "heatmap": make_heatmap(img, cam)}