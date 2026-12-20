# ❄️ BlanketRun — Winter Relief Coordination Platform

**Warmth is more than a blanket.**

BlanketRun is a community-powered winter relief coordination platform. It connects donors, volunteers and communities that need winter essentials.

Built for the **WeMakeDevs Winter Hacks — Bharat Builds Tour 2026**.

## 🌍 Project Vision

BlanketRun aims to make winter relief more organized and transparent.

The platform helps communities register donations, coordinate volunteer missions and track relief contributions.

## ✨ Features

### Donation Management
- Register winter relief donations.
- Record donor name, item, quantity and location.
- Generate unique donation IDs.

### Volunteer Mission Board
- Display available donation missions.
- Allow volunteers to claim missions.
- Assign missions to volunteers.
- Track mission progress.

### Donation Tracking

| Status | Description |
|---|---|
| AVAILABLE | Ready for collection |
| COLLECTED | Pickup confirmed in demo |
| IN_TRANSIT | Marked as in transit |
| VERIFIED | Demo handover completed |

### Shelter Requests
- Register shelter supply requests.
- Record requested items and quantities.
- Set urgency levels.

### Impact Overview
- Total contributions.
- Total donated units.
- Verified demo contributions.
- Participating volunteers.


## 🏗️ Architecture

    BLANKETRUN
         |
   Frontend Dashboard
   HTML / CSS / JavaScript
         |
      HTTP API
         |
    Python Backend
         |
   AWS Lambda Handler
         |
    Storage Layer
      /       \
 Local Memory  DynamoDB

## 🌦️ ClimateWatch — Live Weather Intelligence

ClimateWatch is a planned interactive weather monitoring section.

Planned capabilities:
- Interactive map with real-world locations.
- Live weather conditions: sunny, cloudy, rainy and stormy.
- Temperature and rainfall visualization.
- Location-based weather details.
- Weather alerts to support winter relief coordination.

Planned technologies:
- Leaflet.js for interactive maps.
- OpenStreetMap for map tiles.
- Open-Meteo for weather data.

