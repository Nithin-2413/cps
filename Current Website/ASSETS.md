# Airline Engineers site

Serve this directory as a static site over HTTP. The separate my-company-website folder is the original Vite starter and is unrelated to the public routes.

## Asset inventory

- Original project https://github.com/Nithin-2413/cps/tree/x1/Current%20Website/assets/images at 8a938d7. Existing AE and manufacturer marks, CPA, WA, xD product images and hpc.jpg retained as supplied. No independent redistribution license was included. Brand rights remain with their owners.
- shaft.webp and rotors.webp are original AI generated illustrations created for this redesign and encoded locally. They depict general equipment principles.
- assets/js/rotor.js generates an illustrative helical rotor and bearings. Dimensions and clearances are schematic. No manufacturer CAD used.
- Three.js r160 https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js (MIT, assets/js/LICENSE).
- Manrope variable Latin https://cdn.jsdelivr.net/fontsource/fonts/manrope:vf@latest/latin-wght-normal.woff2 (SIL OFL 1.1, assets/fonts/OFL.txt).
- variables.css comes from the supplied design reference.

The enquiry form builds a mailto draft after validation. Confirm the original repository contact information before deployment.

## Campaign edition

All files under assets/images/studies are AI generated, cropped from original contact sheets and encoded as local WebP. They are illustrative category views. They do not document the appearance of an exact SKU, an installed project or a customer's facility. No third party stock photography was added.

| File prefix | Subjects |
| --- | --- |
| 00–08 | Portable, stationary and two-stage piston equipment, screw and oil-free compressors |
| 10–18 | Air drying, filtration, condensate and storage |
| 20–28 | Pneumatic tools |
| 30–38 | Process control and field equipment |
| 40–48 | Drives, controls and instrumentation |
| 50–58 | Cleaning machines and accessories |
| 60–68 | Garage equipment |
| 70–78 | Tools, consumables and air treatment |
| scene00–03 | Compressed air, process measurement, drives and wheel alignment |
| scene10–13 | Cleaning, cutting, filtration and service |

The 3D scenes in assets/js/rotor.js and assets/js/studies.js use procedural geometry. They are educational illustrations and are not dimensioned engineering drawings.

## Campaign update

- The seven images in assets/images/campaign are original AI illustrations made for this site, resampled with Lanczos and encoded as local 1920 × 1080 WebP files. They illustrate equipment classes and applications. They are not manufacturer product photos.
- bch.png and trident.png come from the Airline Engineers project https://github.com/CPSaiTheja/website/tree/main/images/brands. As with the other supplied identity assets, trademarks belong to their owners. Confirm the business has permission to publish all marks.
- GSAP and ScrollTrigger use the [GSAP standard license](https://gsap.com/standard-license/). Framer Motion uses the [MIT license](https://github.com/motiondivision/motion/blob/main/LICENSE.md). The browser bundle is checked in. To rebuild, run `npm ci --prefix motion` then `npm run build --prefix motion` from Current Website.

## Scroll controls and verification

The 780svh opening uses a single Three.js renderer across six GSAP beats at 0, 15, 35, 50, 65, 85 and 100 percent. Use the chapter buttons to jump. Drag the assembly in the fifth beat to inspect it. The renderer exposes frame statistics on the canvas data-render attribute only with the verify query parameter. Reduced-motion users can opt in for the session with Enable 3D scroll and switch back with Reduce motion.

Brand and category carousels use the existing product descriptions, specifications and destinations. Choose thumbnails, swipe across the product, or use the arrow keys, Home and End. Longer introductions are shortened to the first sentence in the carousel. Full descriptions remain in the catalogue.

## Power tool sequence

The generic yellow driver, socket screw, bearing races and rolling elements in assets/js/drive.js are original procedural geometry. The coupling from chuck to bearing is a visual transition. The exploded bearing view illustrates the component layout and is not a disassembly procedure. Rotation uses an ideal concentric radial bearing with no slip and a stationary contact angle of zero. The campaign gallery uses the existing local images and the brand transition line work is original SVG.
