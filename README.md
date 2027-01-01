# Vector Clash — 2.5D/3D Stickman Fighter (PWA)

Ein schnelles 2.5D/3D-Stickman-Kampfspiel direkt im Browser — als **Progressive Web App (PWA)** installierbar, **100 % offline-fähig**, **ohne Anmeldung**, **ohne API-Keys** und **ohne Secrets**.

## Live spielen

👉 **https://revucio24-web.github.io/vector-clash/**

> Über das Browser-Menü („Zum Startbildschirm hinzufügen“ / „App installieren“) oder den **Installieren**-Button im Titelbildschirm lässt sich Vector Clash wie eine native App auf Desktop, Android und iOS installieren und offline spielen.

## Features

- **Kein Login, keine Keys, kein Backend**: Alle Spielstände, Freischaltungen und Einstellungen werden rein lokal im Browser (`localStorage`) gespeichert.
- **Offline-PWA**: Web-App-Manifest, App-Icons (inkl. Maskable- & Apple-Touch-Icon) und automatischer Precache-Service-Worker.
- **Mehrere Spielmodi**: Quick Match, Gauntlet-Kampagne, Speedrun-Arena und Training/Tutorial.
- **Desktop & Mobile**: Tastatur-Steuerung sowie Touch-Steuerung für Smartphones & Tablets.
- **Mehrsprachig**: Deutsch, Englisch, Arabisch (inkl. RTL) und weitere Sprachen.

## Lokal starten

**Voraussetzung:** Node.js (v20+)

```bash
npm install
npm run dev
```

## Build & Tests

```bash
npm run lint
npm test
npm run build
```
