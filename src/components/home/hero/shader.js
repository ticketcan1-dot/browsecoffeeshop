export const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0., 1.); }`;

/**
 * Draws the whole stage: the burgundy room, then either the glass standing alone on it, or the film.
 * Lengths `w` are in widths of the picture, from its centre; the picture is 16/9 high.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DArray;
uniform sampler2D a, b, still;
uniform sampler2DArray motion;
uniform vec2 size;      // the stage, in pixels
uniform vec3 box;       // the picture on the stage: centre and width, in pixels
uniform vec3 blend;     // share of b; number of the pair a-b; its largest move
uniform vec4 glass;     // centre, radius, angle
uniform vec3 alone;     // 1 while the glass stands alone on the page; share of the still picture; turn of the glass
uniform vec3 ease;      // how far the left side melts into the page; the same below the picture; strength of the fine details
out vec4 color;
const float TALL = 16. / 9.;

mat2 turned(float t) { return mat2(cos(t), -sin(t), sin(t), cos(t)); }

// Enlarges without blur (Catmull-Rom), then brings the fine details out
vec3 crisp(sampler2D t, vec2 uv) {
    vec2 n = vec2(textureSize(t, 0)), p = uv * n, c = floor(p - .5) + .5, f = p - c;
    vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w3 = f * f * (-.5 + .5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), mid = 1. - w0 - w3;
    vec2 p0 = (c - 1.) / n, p3 = (c + 2.) / n, p1 = (c + w2 / mid) / n;
    vec4 s = vec4(textureLod(t, p1, 0.).rgb, 1.) * mid.x * mid.y
        + vec4(textureLod(t, vec2(p1.x, p0.y), 0.).rgb, 1.) * mid.x * w0.y + vec4(textureLod(t, vec2(p1.x, p3.y), 0.).rgb, 1.) * mid.x * w3.y
        + vec4(textureLod(t, vec2(p0.x, p1.y), 0.).rgb, 1.) * w0.x * mid.y + vec4(textureLod(t, vec2(p3.x, p1.y), 0.).rgb, 1.) * w3.x * mid.y;
    vec3 fine = s.rgb / s.a;
    return fine + (fine - textureLod(t, uv, 1.3).rgb) * ease.z;
}

// Between two images, things slide along their own movement instead of only fading
vec3 film(vec2 w) {
    vec2 uv = w / vec2(1., TALL) + .5;
    vec2 move = textureLod(motion, vec3(uv, blend.y), 0.).rg * blend.z / vec2(1., TALL);
    float m = blend.x;
    vec3 c = m < .999 ? crisp(a, uv - move * m) : vec3(0.);
    return m > .001 ? mix(c, crisp(b, uv + move * (1. - m)), m) : c;
}

// Below the picture, its last colours go on, more and more blurred
vec3 picture(vec2 w) {
    float far = w.y - TALL / 2., soft = smoothstep(-ease.y, .02, far);
    if (soft <= 0.) return film(w);
    vec2 uv = clamp(w / vec2(1., TALL) + .5, .012, .988);
    float lod = clamp(2.5 + far * 30., 1., 6.);
    vec3 c = mix(textureLod(a, uv, lod).rgb, textureLod(b, uv, lod).rgb, blend.x);
    return soft < 1. ? mix(film(w), c, soft) : c;
}

vec3 room(vec2 p) {
    vec2 d = (p - vec2(mix(.5, .66, step(size.y, size.x)), .42) * size) / size.y;
    return mix(vec3(.372, .014, .088), vec3(.150, .003, .036), smoothstep(.05, 1.15, length(d * vec2(.82, 1.))));
}

// The sun comes from the back left: the glass throws a long soft shadow
float shadow(vec2 d) {
    const vec2 way = vec2(.593, .805);
    float along = clamp(dot(d, way), 0., 1.9), blur = .05 + along * .17;
    return (1. - smoothstep(1. - blur, 1. + blur, length(d - way * along))) * mix(.8, .1, along / 1.9);
}

void main() {
    vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), w = (p - box.xy) / box.z;
    vec3 page = room(p), c = page;
    if (alone.x < 1.) {
        // On wide screens, the left side of the picture falls into the shadow, along a wide curve
        float melt = ease.x > 0. ? smoothstep(0., ease.x, 1. - length(vec2(w.x - .5, (p.y / size.y - .5) * 3. * ease.x))) : 1.;
        vec3 light = mix(vec3(.62, .30, .38), vec3(1.), smoothstep(0., .8, melt));
        melt *= 1. - smoothstep(.02, .55, w.y - TALL / 2.);
        c = melt > 0. ? mix(page, picture(w) * light, melt) : page;
    }
    if (alone.x > 0.) {
        vec2 d = w - glass.xy;
        float r = length(d) / glass.z;
        vec3 g = page * (1. - shadow(d / glass.z));
        float edge = 1. - smoothstep(-1.4, .2, (r - .994) * glass.z * box.z);
        if (edge > 0.) {
            d = turned(alone.z) * d;
            vec2 at = glass.xy + d, left = vec2(.5, TALL / 2.) - abs(at);
            float outside = 1. - smoothstep(0., .05, min(left.x, left.y)), whole = max(alone.y, outside);
            float lod = max(0., log2(float(textureSize(still, 0).x) * .4898 / (glass.z * box.z)) - .7);
            vec3 drink = whole > 0. ? textureLod(still, .5 + turned(glass.w) * d / glass.z * .4898, lod).rgb : vec3(0.);
            if (whole < 1.) drink = mix(film(at), drink, whole);
            g = mix(g, drink, edge);
        }
        c = mix(c, g, alone.x);
    }
    // A very fine grain: no stripes in the dark burgundy
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
    color = vec4(c + grain * 1.6 / 255., 1.);
}`;
