# Font Replacer - Figma Plugin

A comprehensive Figma plugin for scanning and replacing fonts across your entire file, current page, or selected elements.

## Features

- **Flexible Scanning Scopes**
  - Scan entire file across all pages
  - Scan current page only
  - Scan selected nodes

- **Smart Font Detection**
  - Discovers all fonts used in the scope
  - Handles text nodes with mixed font styles
  - Shows font count after scanning

- **Easy Font Replacement**
  - Replace any font with another from your discovered fonts
  - Works across the same scope you scanned
  - Shows replacement count after operation

- **Clean, Minimal UI**
  - 600x600 pixel window
  - Modern, intuitive interface
  - Real-time status messages
  - Loading indicators for better UX

## Installation

1. Open Figma Desktop App
2. Go to **Plugins** → **Development** → **Import plugin from manifest**
3. Navigate to the `FontReplacer` folder and select `manifest.json`

## Usage

1. **Select Scope**: Choose whether to scan the entire file, current page, or your selection
2. **Scan Fonts**: Click "Scan Fonts" to discover all fonts in use
3. **Choose Fonts**: Select the source font (to replace) and target font (replacement)
4. **Replace**: Click "Replace Font" to apply changes

## Development

### Build the Plugin

The plugin is written in TypeScript. To compile:

```bash
# Install TypeScript if you haven't already
npm install -g typescript

# Compile the code
tsc
```

This will generate `code.js` from `code.ts`.

### File Structure

```
FontReplacer/
├── manifest.json   # Plugin configuration
├── code.ts         # Main plugin logic
├── ui.html         # Plugin interface
└── tsconfig.json   # TypeScript configuration
```

## Technical Details

- **API Version**: 1.0.0
- **Editor Type**: Figma
- **Window Size**: 600 × 600 pixels
- **Language**: TypeScript (ES2017)

## How It Works

1. **Scanning**: Recursively traverses the node tree based on selected scope
2. **Font Collection**: Extracts font family and style information from text nodes
3. **Mixed Fonts**: Handles character-level font detection for mixed-style text
4. **Replacement**: Loads required fonts and applies replacements node by node
5. **Feedback**: Provides real-time status updates and completion notifications

## Notes

- The plugin requires fonts to be available in Figma to perform replacements
- Mixed-style text nodes are handled at the character level for precise replacements
- All operations are performed within the selected scope for efficiency
