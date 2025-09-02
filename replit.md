# Overview

This is a web-based MAME (Multiple Arcade Machine Emulator) WebAssembly application that allows users to play classic arcade games directly in their browser. The project creates an authentic arcade cabinet experience with a retro-styled interface, complete with neon lighting effects, arcade-style controls, and drag-and-drop ROM loading functionality. The emulator uses WebAssembly to run the MAME 2003 Plus core for high-performance game emulation.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Single-page application** built with vanilla HTML, CSS, and JavaScript
- **Modular component structure** with separate classes for different functionalities:
  - `MAMEArcade` - Main application controller
  - `MAMEEmulator` - WebAssembly emulator interface
  - `ArcadeControls` - Input handling and virtual joystick
  - `ROMLoader` - File management and ROM loading
  - `ArcadeAudio` - Web Audio API integration
- **CSS-based theming** with arcade cabinet styling using CSS Grid and Flexbox
- **Responsive design** with mobile touch support for controls

## Emulation Core
- **WebAssembly-based emulation** using MAME 2003 Plus core
- **Canvas-based rendering** with 2D context for game display
- **Frame buffer management** for smooth 60fps gameplay
- **Real-time audio processing** through Web Audio API with gain control and analysis

## Input System
- **Dual input support** for keyboard and touch/mouse controls
- **Virtual joystick** with visual feedback and touch support
- **Configurable key mappings** for arcade-style controls (WASD/arrows, space/Z/X for actions)
- **System controls** for coin insertion, start buttons, and emulator functions

## File Management
- **Drag-and-drop ROM loading** with visual feedback
- **Multiple archive format support** (.zip, .7z, .rar)
- **Local storage integration** for ROM management and save states
- **File system abstraction** using Emscripten's file system for WASM compatibility

## Audio Architecture
- **Web Audio API integration** with volume control and muting
- **Real-time audio buffer processing** for MAME sound output
- **Audio analysis** for potential visualizations
- **Sound effect management** for UI interactions

## Memory Management
- **256MB initial memory allocation** with growth capability up to 512MB
- **File system virtualization** with directories for ROMs, saves, and configuration
- **Efficient buffer management** for frame rendering and audio processing

# External Dependencies

## Frontend Libraries
- **Font Awesome 6.0.0** - Icon library for UI elements
- **Google Fonts** - Orbitron and Share Tech Mono fonts for retro styling

## WebAssembly Core
- **MAME 2003 Plus Libretro Core** - The actual emulation engine (referenced but not included)
- **Emscripten Runtime** - WebAssembly module loader and file system

## Browser APIs
- **Web Audio API** - For real-time audio processing and output
- **Canvas API** - For game rendering and display
- **File API** - For drag-and-drop ROM loading
- **Local Storage API** - For ROM management and settings persistence
- **WebAssembly API** - For running the MAME emulation core

## Potential Integrations
- **CDN for WASM binaries** - Currently configured to load from jsdelivr CDN
- **Archive extraction libraries** - For handling .7z and .rar files (implementation pending)