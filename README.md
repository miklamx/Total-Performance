# Total-Performance

GlideTrack is a React app for planning gliding-board workouts and tracking training history.

## Run locally

Install Node.js 22 or newer, then run:

```sh
npm install
npm run dev
```

Vite prints a local URL to open in your browser. To create and preview a production build:

```sh
npm run build
npm run preview
```

Every push to `main` builds the app and deploys it to [GitHub Pages](https://miklamx.github.io/Total-Performance/).

## Move your exercise library to another device

1. On the device with your exercises, open the **Pick** tab and choose **Export Library**.
2. Move the downloaded JSON file to the other device (for example, with AirDrop or iCloud Drive).
3. On the other device, open the **Pick** tab, choose **Import Library**, and select that JSON file.

Import adds exercises to the current library without replacing it. Re-importing the same clips skips duplicates.
