Project Name: LeafGuard AI
Subject: An AI based software that takes the image of a diseased leaf and predicts possible disease and provides treatment and prevention advisory
Instructions to run:
    1. Download the zip file and extract the files to a folder on your device.
    2. Open command prompt in the folder
    3. Run the command pip install -r requirements.txt
    4. Run the command uvicorn app:app --port 8000
    5. Open the link http://localhost:8000
    6. Upload images from the sample_images to observe result
Classes: Potato Healthy, Potato Early Blight, Potato Late Blight, Tomato Early Blight, Tomato Late Blight, Tomato Bacterial Spot, Tomato Leaf Mold, Tomato Healthy, Rice Healthy, Rice Blast, Rice Brown Spot, Rice Hispa, Rice Scald
Datasets: PlantVillage Dataset (Kaggle, emmarex)
          URL: https://www.kaggle.com/datasets/emmarex/plantdisease
          Used for: potato and tomato classes
          RiceLeafDisease Dataset (Kaggle, tairoo)
          https://www.kaggle.com/datasets/tairoooo/rice-leaf-disease-dataset
          Used for: rice classes
Uses: It provides farmers a real time idea of what particular disease is affecting their crops. It also provides advisory on steps needed to be taken to prevent the spread of the disease.

Contributors are added.
More Contributors are added