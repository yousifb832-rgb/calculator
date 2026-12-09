# Website ideas saved for later

Saved on 9 December 2026 from three short videos about website design. When a new site is asked for, choose from these. They are ideas to build in our own way, never copies of the sites shown in the videos.

## The style these sites aim for

Cinematic, scroll-driven pages with interactive 3D, giant bold type with 3D objects passing over it, real facts and data, and sound. Built so far in this style: `one-light-day/` and `life-support/`.

## Effects (from "EPIC website effects")

1. **Action spiral.** A glass spine covered in flowers stands in the middle of the page, and the content spirals down around it as you scroll.
   - How: three.js. The camera descends a helix as you scroll; the glass is a transmissive physical material; the flowers are instanced meshes.
   - Needs: nothing from outside. All of it can be made in code.
2. **Dynamic hand.** The whole site revolves around a 3D hand that moves, points and reacts as you scroll and move the pointer.
   - How: a rigged hand model whose finger bones turn toward the pointer; scrolling changes the gesture.
   - Needs: a rigged hand model (from Sketchfab, or generated with Meshy).
3. **Infinite gallery.** The whole page is an endless wall of pictures that you drag in any direction.
   - How: a grid of image planes whose positions wrap around, so it never ends; dragging with momentum; a slight lens bend in a shader.
   - Needs: many pictures (free photo libraries, or generated ones).
4. **Zero gravity.** Panels float around a person hovering in mid-air.
   - How: a cut-out photo in the centre; the panels are 3D planes drifting with soft physics, and the pointer pushes them away.
   - Needs: a cut-out photo of a person or product, with the background removed.
5. **3D environment.** A 3D world where the objects are the buttons (the video's example is Mecha Corporation).
   - How: a three.js scene with hover and click on its objects; clicking one flies the camera to it and opens its section.
   - Needs: a few models, built in code or taken from Sketchfab.
6. **Dust hologram.** A 3D model that blows apart like dust as you move through it, then forms again (the video's example is IGLOO).
   - How: sample thousands of points across the model's surface, draw them as GPU particles, and push them with a noise field driven by scroll and the pointer.
   - Needs: one good model. The most impressive effect for the effort.

## Libraries (from "5 websites every vibe coder should know")

- **React Bits** (reactbits.dev): 165+ free animated React components, such as text effects, backgrounds, photo galleries and tilting cards. React only, with Vue and Svelte versions.
- **Watermelon UI** (ui.watermelon.sh): free page layouts, components and dashboards built on shadcn and Tailwind.
- **KokonutUI** (kokonutui.com): open-source React and Next.js components (Tailwind v4, shadcn/ui and Motion), added with the shadcn command-line tool.
- **Apache ECharts** (echarts.apache.org): charts in plain JavaScript, including bar races, spinning 3D globes and 3D bar charts.
- **Anime.js** (animejs.com): an animation library in plain JavaScript for timelines, staggered motion and SVG line drawing.

The first three fit React projects only. For plain-JavaScript sites like ours, rebuild their effects by hand. ECharts and Anime.js drop straight in.

## Design styles (from "Design aesthetics")

1. **Liquid glass:** frosted glass panels that bend what is behind them.
2. **Neo-brutalism:** thick black outlines, hard shadows, flat loud colours and raw type.
3. **Dot matrix:** lettering and pictures made of dots, like an LED sign.
4. **Mesh gradient:** soft blends of several colours that slowly move.
5. **Mascot branding:** a character that carries the brand.
6. **Retro futurism:** the future as people imagined it decades ago, with chrome, neon and the space age.
7. **Neo-Swiss:** a strict grid, big sans-serif type and one sharp accent colour.
8. **Minimalism:** few elements and a lot of empty space.
9. **Kinetic type:** letters that move, stretch and react.
10. **Bento:** content in a grid of rounded boxes of different sizes.

## Suggestions for using them

- Open a site with a dust hologram: the subject forms out of dust, then blows apart as you scroll in.
- Use an infinite gallery for any topic with lots of pictures, such as space photos, animals, art or old maps.
- Use zero gravity for a story about one person: they hover in the middle while their story floats around them.
- In Life Support, each machine could dissolve into dust and form again as the next one.

## Topic ideas Claude suggested (9 December 2026)

1. **Did the future happen?** Predictions from the 1950s and 60s for the year 2000 (flying cars, robot maids, jetpacks, the video phone, dinner in a pill) appear as chrome retro-future objects. You guess whether each came true: if it did, it turns to dust and re-forms as today's version; if not, it blows away. Your score at the end. Retro futurism, dust hologram, kinetic type. Claude's pick.
2. **Gone to dust: the Seven Wonders.** Each wonder forms from golden dust, then is lost the way history records it (earthquake, fire). The Hanging Gardens get the flower spiral. Only the Great Pyramid stays standing.
3. **Zero G.** A day on the space station: flick the floating objects, tap them to learn how astronauts eat, sleep and wash; scrolling is one 92-minute orbit.
4. **The dig.** Brush sand away to uncover real fossils from free 3D scans (the Smithsonian publishes many); the skeleton then forms from dust and you learn what the animal was.
5. **The endless museum.** An infinite drag gallery of public-domain paintings (Art Institute of Chicago) with hidden cats to find.
