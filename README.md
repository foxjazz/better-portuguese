# PQuiz

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.0.1.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Mobile App (Capacitor)

This app is wrapped with [Capacitor](https://capacitorjs.com/) for iOS and Android deployment.

### Build and sync mobile apps

Build the web app and sync with native platforms:

```bash
npm run cap:build
```

### Open iOS in Xcode

```bash
npm run cap:ios
```

Requirements:
- macOS with Xcode installed
- iOS simulator or physical device

### Open Android in Android Studio

```bash
npm run cap:android
```

Requirements:
- Java Development Kit (JDK) 17+
- Android Studio installed
- Android SDK configured

### Manual sync (after code changes)

After making changes to your web code, sync them to native platforms:

```bash
npm run cap:sync
```

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Deployment

deploy using:
scp -r -P 2232 dist/p-quiz/* fly@web.foxjazz.net:/var/web/p-quiz/p-quiz