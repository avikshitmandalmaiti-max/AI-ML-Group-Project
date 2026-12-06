import hashlib, random, shutil
from pathlib import Path

# ====== EDIT THESE TWO LINES ======
PLANTVILLAGE = r"D:\Work\Sunny\AI-ML_project\archive\PlantVillage"
RICE_TRAIN   = r"D:\Work\Sunny\AI-ML_project\Rice\archive (1)\DataSet\Train"
# ==================================

OUT = Path("data")   # created next to this script
CAP = 800
random.seed(42)

# new label : (root folder, class folder name to look for)
MAP = {
  "potato__healthy":        (PLANTVILLAGE, "Potato___healthy"),
  "potato__early_blight":   (PLANTVILLAGE, "Potato___Early_blight"),
  "potato__late_blight":    (PLANTVILLAGE, "Potato___Late_blight"),
  "tomato__healthy":        (PLANTVILLAGE, "Tomato_healthy"),
  "tomato__early_blight":   (PLANTVILLAGE, "Tomato_Early_blight"),
  "tomato__late_blight":    (PLANTVILLAGE, "Tomato_Late_blight"),
  "tomato__leaf_mold":      (PLANTVILLAGE, "Tomato_Leaf_Mold"),
  "rice__healthy":          (RICE_TRAIN, "Rice Healthy"),
  "rice__blast":            (RICE_TRAIN, "Rice Blast"),
  "rice__brown_spot":       (RICE_TRAIN, "Rice Brown Spot"),
  "rice__hispa":            (RICE_TRAIN, "Rice Hispa"),
  "rice__scald":            (RICE_TRAIN, "Rice Scald"),
}

EXTS = {".jpg", ".jpeg", ".png"}

def find_dir(root, name):
    for d in Path(root).rglob("*"):
        if d.is_dir() and d.name == name:
            if any(f.suffix.lower() in EXTS for f in d.iterdir()):
                return d
    return None

rows = []
for label, (root, folder) in MAP.items():
    d = find_dir(root, folder)
    if d is None:
        print(f"!! NOT FOUND: {folder} under {root}")
        continue
    files = [f for f in d.iterdir() if f.suffix.lower() in EXTS]
    seen, uniq = set(), []
    for f in files:
        h = hashlib.md5(f.read_bytes()).hexdigest()
        if h not in seen:
            seen.add(h); uniq.append(f)
    random.shuffle(uniq)
    dest = OUT / label
    dest.mkdir(parents=True, exist_ok=True)
    keep = uniq[:CAP]
    for i, f in enumerate(keep):
        shutil.copy(f, dest / f"{i:04d}{f.suffix.lower()}")
    rows.append((label, len(files), len(uniq), len(keep)))
    print(f"{label}: found {len(files)}, unique {len(uniq)}, kept {len(keep)}")

with open("class_counts.csv", "w") as fh:
    fh.write("class,found,unique,kept\n")
    for r in rows:
        fh.write(",".join(map(str, r)) + "\n")
print("\nDone. Saved class_counts.csv")