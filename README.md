# PROJECT: NEXUS CITY

An original third-person open-world action game prototype for Android, built with Unity 6 and URP.

## First prototype
- Runtime-generated greybox city with roads, building blocks and emissive accents.
- Third-person character controller with camera-relative movement, sprint and gravity.
- Touch controls: drag on the left half to move; drag on the right half to orbit the camera.
- Keyboard fallback for editor testing (WASD / arrows, Shift to sprint).

## Quick start
1. Install Unity Hub and Unity 6 (6000.x) with Android Build Support, Android SDK & NDK Tools, and OpenJDK.
2. Create a new **3D (URP)** project in Unity.
3. Copy this repository's `Assets/` folder into the project.
4. Create an empty GameObject named `WorldBootstrap` in a new scene and attach `Assets/Scripts/World/WorldBootstrap.cs`.
5. Press Play. The city and player are generated automatically.

## Android build target
Start with Android 8.0 / API 26 or newer, ARM64 and IL2CPP. Test Vulkan and OpenGL ES 3.1 on target devices and tune quality tiers for hardware.

## Roadmap
- [ ] High-quality licensed character, vehicle and environment assets.
- [ ] Vehicle driving, traffic and pedestrian AI.
- [ ] Mission framework, dialogue and save/load.
- [ ] Wanted level, police response and combat.
- [ ] Audio, weather, day/night and optimization.
- [ ] Mobile HUD, settings, accessibility and device quality presets.

## Scope
This repository contains the first playable foundation, not a finished GTA-scale game or APK. Art and audio assets must be added with appropriate licenses.
