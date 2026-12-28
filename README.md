# ArchiVision AI

An Arabic-first, responsive standalone architectural concept editor, extracted from the ArchiVision module in AI Company HQ.

## Current capabilities
- Arabic design brief parser that distinguishes explicit room dimensions (for example 10 × 12 m) from area values (for example 120 m²), with a local rule-based editable concept layout. This is not a connected generative AI model.
- Browser speech-to-text where supported by the browser; recognition behavior and audio processing are controlled by the browser/provider, not by a paid API bundled with this project.
- Dimensioned rectangular room boundary with width, depth and ceiling-height controls.
- 2D furniture/object placement, selection, drag-to-move, drag-to-draw axis-aligned walls with 0.25 m snapping, delete, undo/redo, zoom and editable object dimensions.
- Room dimension changes and object resizing are bounded to valid room dimensions and participate in undo history.
- Per-object material presets.
- 3D preview presets for floor and wall finishes, warm/neutral/cool light temperature, adjustable preview intensity, and optional ceiling visibility. These are visual controls, not photometric simulation.
- 3D room preview whose floor and perimeter walls follow the room dimensions, with procedural canvas-based wood, marble, tile, fabric and concrete surface textures, layered recessed ceiling lights, and detailed bed/sofa/table/kitchen/door/window/plant geometry.
- Design direction presets (calm modern, contemporary luxury, minimal and warm natural) to influence the concept layout.
- A room-zone concept generator that separates bedroom bays with editable partition lines, then places a shared kitchen, dining and lounge zone; a second control creates an alternate mirrored arrangement.
- Arabic and Persian digit normalization in the brief parser, dimension parsing for forms such as 10 × 12, and area parsing for square-metre descriptions.
- Procedural PBR-style surface relief using generated bump maps, physically based roughness, ACES tone mapping and a secondary fill light in the Three.js preview. These remain generated procedural materials, not scanned manufacturer textures.
- Local browser save, SVG plan export, JSON project export and a simplified OBJ + MTL massing export that can be imported into Blender for further modeling. OBJ export is a blockout, not a detailed or parametric BIM model.
- Local Blender model import: users can load a GLB file (up to 50 MB) into the current 3D scene for the active browser session. The model is centered in the room and scaled down only if it exceeds the room envelope. The file is not uploaded to a server and is not persisted to localStorage.
- Optional live PBR library powered by the free Poly Haven API: 1K diffuse, OpenGL normal and roughness maps for Wood Floor, Marble 01, Fabric Leather 01, White Plaster 02 and Concrete Floor 01. Maps are loaded on demand in the 3D view and cached for the browser session. A visible Powered by Poly Haven credit is included. API access is free without an API key; the API requires a unique application referrer/user-agent. The browser sends the project origin as the referrer.
- Material reference pages: [Wood Floor](https://polyhaven.com/a/wood_floor), [Marble 01](https://polyhaven.com/a/marble_01), [Fabric Leather 01](https://polyhaven.com/a/fabric_leather_01), [White Plaster 02](https://polyhaven.com/a/white_plaster_02), [Concrete Floor 01](https://polyhaven.com/a/concrete_floor_01). Assets are CC0.
- No paid API or paid service is used.

## Limitations
This is a concept visualization tool, not CAD/BIM, structural engineering, code-compliance checking, photometric simulation or a construction-ready plan. The room is currently a single rectangular shell; doors/windows and interior partitions are simplified symbols. Procedural color and bump textures remain the fallback when the live Poly Haven API or CDN is unavailable. The live PBR button requires internet access and a browser that permits cross-origin API and texture requests. The API is best-effort and does not provide an uptime guarantee. The current generator is a deterministic rule-based concept assistant with limited layout variety, not a generative architectural AI. OBJ/MTL export provides a simple geometry handoff to Blender; it does not transfer the Three.js scene lighting, scanned texture maps or CAD/BIM metadata. Imported GLB assets are preview-only in the current session and are not yet editable as individual 2D objects or included in OBJ re-export. The alternate arrangement mirrors selected furniture placement and should be reviewed for circulation clearances. The local design rules are not equivalent to a professional human architect or a generative AI model. Speech recognition support and data handling depend on the browser. Three.js is loaded from jsDelivr, so the 3D view needs internet access. Verify dimensions, accessibility, fire egress, structure, MEP and local building requirements with qualified professionals before construction.


## Quick commands and project exchange
- Quick brief chips fill the Arabic design prompt with editable starter briefs for a 120 m² apartment, a compact 5 × 4 m small-apartment brief, and a 100 m² two-bedroom apartment.
- Import a previously exported JSON project from the utility toolbar. Imports are limited to 5 MB, validate room dimensions and supported item types, and reject malformed projects before replacing the current design.
- Keyboard shortcuts: Ctrl/Cmd + Z (undo), Ctrl/Cmd + Y (redo), Ctrl/Cmd + S (save locally), Delete/Backspace (delete selected item), Escape (clear selection/drawing state).
- 3D render requests use a generation token to avoid stale asynchronous renders replacing a newer scene.
- Local save errors are handled with a visible status message.


## Publish with GitHub Pages
1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **GitHub Actions** as the source.
3. The `.github/workflows/pages.yml` workflow deploys the repository root on pushes to `main`.
4. Expected site URL: https://aiagentabdullah.github.io/archivision-tools/

The Pages deployment has not yet been confirmed from this session. After enabling the GitHub Actions source, check the **Actions** tab for the Pages deployment run.


## Architectural schedules
- A live schedule section below the drawing reports the actual room envelope dimensions, ceiling height, perimeter, placed door/window widths, and counts of electrical/sanitary objects and water/drain routes.
- Suggested floor and wall finishes are tied to the active visual selections. Reference quantities are calculated from the current room dimensions; wall finish area is gross perimeter × ceiling height before deducting openings.
- These are concept-level material suggestions and reference quantities, not supplier take-offs, room-by-room finish schedules, or construction specifications. No room subdivisions or hidden dimensions are invented.

## Furniture, sanitary and lighting catalogue
- Furniture presets include wardrobe, bookcase, TV unit, refrigerator, cooker, bed, sofa, table and chair. Each item starts with a practical editable width, depth and height; position, rotation and material can be changed after selection.
- Sanitary and utility objects include toilet, washbasin, kitchen sink, shower, bathtub, floor drain, washing machine and water heater.
- Lighting objects include ceiling fixture, downlight, pendant, wall light and concealed LED strip. Their 3D representation uses local point-light approximations.
- Conceptual water-supply and drainage routes can be drawn by dragging from a start point to an end point. Blue indicates water supply; brown dashed lines indicate drainage.
- Text and browser speech input support common Arabic and English design terms, room counts, dimensions, furniture, sanitary fixtures, lighting and simple room types. It can create focused layouts for bedrooms, home offices, living rooms, kitchens and bathrooms, as well as apartment layouts. The local assistant applies recognized additions, style changes, and simple resize/rotate commands, then displays rule-based suggestions.

## Engineering boundaries
Plumbing lines are diagrammatic only. The tool does not calculate pipe gradients, diameters, venting, hydraulic loads, hot-water demand, electrical circuits, lux levels, glare, emergency lighting, waterproofing or code compliance. Do not use its output for construction or permitting without qualified MEP/architectural review.


## Examples of room-specific prompts
- `غرفة نوم رئيسية 5 × 4 متر مع خزانة وسرير مزدوج` creates a bedroom-focused layout.
- `مكتب منزلي 4 × 3 متر مع مكتب وكرسي ومكتبة` creates a home-office layout.
- `حمام 3 × 2 متر مع مرحاض ومغسلة ودش ومصرف` creates a bathroom concept.
- `مجلس 6 × 5 متر مع أريكة وطاولة وتلفاز` creates a living-room concept.
- `مطبخ 4 × 3 متر مع حوض وموقد وثلاجة` creates a kitchen concept.

The assistant uses local phrase and keyword rules. It does not understand arbitrary ideas with the general reasoning ability of a large language model, and ambiguous requests may need more precise wording.
