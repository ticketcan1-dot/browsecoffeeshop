/**
 * A ready-to-paste prompt for an image generator (Higgsfield…), in the light and colours of the
 * home film, so that every photo of the menu looks like it was taken on the same day.
 */
export function photoPrompt({ name, description, ingredients }) {
    return `Premium commercial food photograph of one single "${(name || '').trim()}" served in an upscale coffee and brunch house. ${(description || '').trim()}${ingredients ? ` Visible ingredients: ${ingredients}.` : ''}
Vertical 4:5 frame, 1200 x 1500 pixels. The product is centred and fills about 70% of the frame, seen from slightly above, with the whole glass or plate visible and a little empty space at the top.
Set: seamless deep burgundy backdrop (#5C0315) getting darker towards the edges, dark burgundy tabletop with a soft reflection.
Light: one large warm key light from the upper left, a fine rim light from behind that makes steam, condensation and glossy sauces shine, one soft natural shadow on the right.
Look: full-frame camera, 100mm macro lens, f/4, razor-sharp texture on the product, creamy blur behind it, rich and true colours, tiny imperfections that make it look freshly made.
If a picture is attached, copy only its light, its backdrop and its mood, never its food.
Nothing else in the picture: no text, no logo, no hands, no people, no cutlery, no other dish, no watermark.`;
}
