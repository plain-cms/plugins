# globe

A small globe on its stand, with a pin on one place. Visitors turn it with a finger, the mouse or
the left and right arrow keys, or press it to give it a push. It suits a contact or about page:
*this is where we are*, without a map service.

Client-only. The coastlines are inside the plugin, so it makes **no network calls**, sets no
cookies and stores nothing.

## Usage

Add `"globe"` to `plugins`, then put this in a page or a template:

```html
<div data-globe="47.37, 8.54" data-globe-label="Globe with a pin on Zurich. Press to spin it, or use the arrow keys.">
  <p>You find us in Zurich, Switzerland.</p>
</div>
```

What is inside the element is the fallback. Visitors see it when JavaScript is off or when the
browser gives no canvas, so write the place there, or put a picture of a map.

| Attribute | Meaning |
| --------- | ------- |
| `data-globe` | Latitude and longitude of the pin, in degrees. South and west are negative. |
| `data-globe-label` | What the globe is called for screen readers and in its tooltip. Defaults to the text inside the element. |
| `data-globe-sea`, `data-globe-land` | Colours for this globe only. |

## Options

| Option | Default | Meaning |
| ------ | ------- | ------- |
| `sea` | `"#1D6672"` | Colour of the sea, any CSS colour. |
| `land` | `"#EAD9A0"` | Colour of the land. |

Set the size in your theme's CSS: `[data-globe] { --globe-width: 14rem; }` (the default is `10rem`).

## Good to know

- Up and down swipes that start on the globe still scroll the page.
- With "reduce motion" switched on, the globe turns in steps and never by itself.
- The browser must be able to read a canvas back. Some privacy settings scramble that, and then the
  fallback stays.
- The coastlines come from [Natural Earth](https://www.naturalearthdata.com/) 1:110m (public
  domain), simplified. Small islands are missing.
