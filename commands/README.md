# ArchiVision Tools · Command reference

## Quick design briefs
- Apartment: 120 m², three bedrooms, living room, kitchen and two bathrooms.
- Main bedroom: 5 × 4 m, double bed, wardrobe, large window and side tables.
- Home office: 4 × 3 m, desk, ergonomic chair, bookcase, small lounge and daylight.

## Editing commands
- Select and move: choose **تحديد وتحريك**, then drag an item.
- Draw a partition: choose **جدار**, then drag horizontally or vertically.
- Add an item: choose the item tool, then click inside the room.
- Resize or reposition precisely: select an item and edit X, Y, width and depth.
- Undo/redo: toolbar or Ctrl/Cmd + Z and Ctrl/Cmd + Y.
- Save locally: toolbar or Ctrl/Cmd + S.
- Delete: select an item and press Delete/Backspace.
- Clear current selection/drawing: Escape.

## File commands
- Export SVG for a 2D plan.
- Export JSON for a portable editable project.
- Import JSON to restore a project. Imports are validated and capped at 5 MB.
- Export OBJ + MTL for a basic Blender blockout.
- Import GLB to preview a Blender model in the current browser session.

## Honest capability boundary
Text generation is local rule-based layout generation, not a generative AI model. 3D rendering uses Three.js and needs a modern browser, WebGL and internet access. Poly Haven PBR assets are optional and loaded on demand. This is a concept tool, not permit-ready CAD/BIM or engineering documentation.
