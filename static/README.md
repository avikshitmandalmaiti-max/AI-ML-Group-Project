# LeafGuard AI — Demo Website

A responsive HTML/CSS/JavaScript prototype for a crop disease and yield advisory student project.

## Run it

1. Extract `leafguard-ai.zip`.
2. Open the `leafguard-ai` folder.
3. Double-click `index.html` to open it in your browser.

For a better local development workflow, open the folder in Visual Studio Code and use the Live Server extension.

## Current demo functionality

- Responsive dashboard layout and navigation.
- Leaf image selection, drag-and-drop, preview, and basic file validation.
- Simulated screening flow that clearly states no real diagnosis is produced.
- General observation guidance and responsible-AI safety messaging.
- Farm profile inputs and illustrative grouping preview.
- No fake disease confidence scores or fake yield predictions.

## Current limitations

No trained CNN, treatment-rule engine, clustering model, regression model, database, or backend is connected. Farm group labels are simple illustrative UI logic and must not be presented as real ML output. The site does not upload images to a server.

## Suggested next steps

1. Choose an image dataset and define supported crops/disease classes.
2. Train and evaluate the CNN; save a model and class-label mapping.
3. Build a Flask API endpoint for image prediction.
4. Implement a reviewed, crop-specific expert rule base.
5. Prepare farm/weather/soil/yield data; fit and evaluate clustering and regression.
6. Connect the frontend to the API and test end-to-end.
