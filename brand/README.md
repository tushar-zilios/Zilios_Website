# Zilios owl

Design: Designer toy, champagne (A1), soft ears (B1), wide-eyed (C1).

**Chosen version: the smooth owl (no fur).**

## Source
`zilios_owl_rigged.blend` is the current file. The earlier `.blend` files are drafts.

- **Pose:** select `Owl_Rig`, enter Pose Mode. Bones: root, torso, wing.L, wing.R, tail, foot.L, foot.R.
- **Face:** custom properties on the `Owl_Rig` object (0 to 1): calm, focus, sleepy, blink, happy, each with `_L` and `_R`. `_L` is the eye on the viewer's left.
- **Expressions:** actions `Mood_default`, `Mood_calm`, `Mood_happy`, `Mood_wink`, `Mood_focused`, `Mood_sleepy` (Action Editor).
- **Animation:** action `Owl_Idle`, 144 frames at 24 fps.

## exports/
- `owl_<mood>.png`, `owl_three_quarter.png`, `owl_back.png`: transparent, 1500x1800.
- `owl_icon_*.png`: face crop on cream; `owl_icon_transparent_1024.png` has no background.
- `owl_idle.mp4`: 6 second loop, 600x720, on a cream background.
- `owl_web.glb`: still model, default face, no expressions or animation.

## Fur version (not chosen, kept for reference)
`zilios_owl_fur.blend` is the plush version with the same rig, expressions and idle animation.
Its renders are in `exports/fur/`: six expressions, three-quarter, back and `owl_idle.mp4`.
`owl_expressions.png` and `owl_views.png` are overview sheets on cream.
Icons and `owl_web.glb` exist only for the smooth owl.
