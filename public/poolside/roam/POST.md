My first attempt at turning a 13-second video into a walkable 3D scene failed a very simple test.

I couldn’t walk past the table. 😅

I had over two million Gaussian splats. I could move the camera a little, and from the right angle it looked surprisingly close to the original footage. But on my phone it felt like dragging a photo around.

The problem was how I filmed it. I mostly stood still and turned the camera. The clip showed me the front of the table. What should I see when I walk past it and turn around?

For the second experiment, I let the system invent that part.

I used the footage as a reference, built the deck and furniture in code, and used AI-generated textures and scenery to fill out the world. The browser renders the geometry directly. You can also export the scene as Gaussian splats.

The trade-off is obvious when you compare them. The first version looks more like the place I filmed. In the second, you can walk around the pool, cross the pond and head down to the shore. Some of what you see there is entirely imagined.

Try holding the forward arrow, then hit the U-turn button. You should see both tables behind you.

https://elcronos.github.io/camilopestana.github.io/poolside/roam/

I’ve shared both versions, the source and the build instructions so you can take them apart.
