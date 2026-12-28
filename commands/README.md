# ArchiVision Tools · Command reference

## Quick design briefs
- Apartment: 120 m², three bedrooms, living room and separate kitchen.
- Compact apartment: 5 × 4 m, one bedroom, living zone and compact kitchen.
- Apartment: 100 m², two bedrooms, living room and separate kitchen.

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


## Furniture dimensions (editable starting presets)
| Item | Width × depth | Height |
|---|---:|---:|
| Double bed | 2.00 × 1.80 m | 0.48 m |
| Sofa | 2.30 × 0.90 m | 0.78 m |
| Wardrobe | 1.80 × 0.62 m | 2.20 m |
| TV unit | 1.60 × 0.38 m | 0.58 m |
| Refrigerator | 0.72 × 0.72 m | 1.85 m |
| Toilet | 0.72 × 0.72 m | 0.78 m |
| Washbasin | 0.62 × 0.50 m | 0.86 m |
| Shower | 0.95 × 0.95 m | 2.10 m |
| Bathtub | 1.70 × 0.78 m | 0.58 m |
| Washing machine | 0.65 × 0.68 m | 0.88 m |

These are editable concept defaults, not manufacturer specifications. Check actual product cut sheets and clearances before use.

## Natural-language examples
- "صمم شقة 140 متر، 3 غرف نوم، حمامين، مطبخ مفتوح، إنارة مخفية وسبوت لايت."
- "أضف مرحاض ومغسلة ودش ومصرف أرضي."
- "أضف خزانة ملابس وثلاجة وموقد."
- "دوّر السرير."
- "كبر الأريكة إلى 2.8 × 1 متر."
- "Draw a 1.5 × 1.5 m shower and add downlights."

## Plumbing route drawing
Choose **مسار صرف** or **خط تغذية**, then drag a line in the 2D plan. The route appears as a brown dashed drain line or a blue water-supply line. This is a diagrammatic placeholder only, not a hydraulic design.

## Room-specific design prompts
- Bedroom: `غرفة نوم رئيسية 5 × 4 متر مع خزانة وسرير مزدوج`.
- Home office: `مكتب منزلي 4 × 3 متر مع مكتب وكرسي ومكتبة`.
- Bathroom: `حمام 3 × 2 متر مع مرحاض ومغسلة ودش ومصرف`.
- Living room: `مجلس 6 × 5 متر مع أريكة وطاولة وتلفاز`.
- Kitchen: `مطبخ 4 × 3 متر مع حوض وموقد وثلاجة`.
- Modify an existing plan: `أضف مرحاض ومغسلة`، `دوّر السرير`، `كبر الأريكة إلى 2.8 × 1 متر`، `خل التصميم فاخر`.

The local interpreter is rule-based. For best results, state the room type, dimensions, number of rooms, key furniture and style. Speech recognition availability and processing depend on the browser.
