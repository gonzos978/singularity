# Firebase device testing

Firebase Hosting serves the compiled static game; no Firebase client SDK or API key is needed for this deployment.

Build with npm ci and npm run build. Then, while authenticated to an account that can deploy to the intended Firebase project, run:

    npx --yes firebase-tools@15.18.0 hosting:channel:deploy device-test --expires 7d --project YOUR_FIREBASE_PROJECT_ID

Use the returned HTTPS preview URL on the real device. The preview channel avoids replacing the live site. Upload only dist via firebase.json; game source and submission media remain outside hosting.

Deployment requested for app 1:576979666666:web:2e26a942a5474a9ac7b993. The currently signed-in account could not access project number 576979666666 (HTTP 403). Confirm the project ID and grant/use an authorized account before deployment.
