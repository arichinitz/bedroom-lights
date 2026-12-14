# Bedroom Lights

Control my bedroom's RGB LED strip from any phone or browser. A password-protected web page sets the brightness (1-10, or off) and one of 10 colors. An ESP32 checks for changes every 2 seconds and fades the strip to match.

<p align="center"><img src="website/control-page.png" alt="The Bedroom Lights control page" width="360"></p>

## How it works

```
Phone / browser ──POST /set──►  Cloudflare Worker  ◄──GET /state── ESP32 ──data──► NeoPixel strip
                                      │
                                 D1 database
                              (one row: "7,ff8800")
```

1. The **web page** (served by the Worker) sends the chosen level and color to `/set`, with a password.
2. The **Cloudflare Worker** saves it in a **D1** database as one value, `level,hex`. It only writes when something actually changed, to stay inside the free plan's limits.
3. The **ESP32** polls `/state` (protected by a device key) every 2 seconds, then fades the strip to the new color and brightness with gamma correction.

D1 is used instead of Workers KV because KV's caching could delay changes by up to about a minute.

## Hardware

- ESP32 dev board
- 5 V NeoPixel (WS2812) RGB LED strip
- 5 V power supply sized for the strip (up to ~60 mA per LED at full white)
- 1000 µF capacitor across 5 V and GND at the strip's input
- 330 Ω resistor on the data line

```
5V supply (+) ──┬──────────────► Strip 5V
                └─ 1000 µF cap (+)
5V supply (–) ──┬──────────────► Strip GND
                ├──────────────► ESP32 GND (common ground, required)
                └─ 1000 µF cap (–)
ESP32 GPIO 23 ──[ 330 Ω ]──────► Strip DIN
```

## Repository layout

| Path | What it is |
| --- | --- |
| `website/index.html` | The final control page on its own, exactly as the live site serves it (open it in a browser to see the design) |
| `website/control-page.png` | Screenshot of the control page |
| `worker/worker.js` | Cloudflare Worker: serves the same page (the `HTML` string at the top) plus the `/set`, `/get` and `/state` endpoints |
| `database/schema.sql` | Creates the D1 table and its single row |
| `esp32/bedroom_lights/bedroom_lights.ino` | Arduino sketch for the ESP32 |

## Setup

### 1. Cloudflare (no terminal needed)

1. Create a Worker named `lights` in the Cloudflare dashboard and paste in `worker/worker.js`.
2. Under **Storage & Databases → D1**, create a database (for example `lights-db`) and run `database/schema.sql` in its console.
3. In the Worker's **Settings → Bindings**, add the D1 database with the variable name `DB`.
4. In **Settings → Variables and Secrets**, add two secrets: `PASSWORD` (for the web page) and `DEVICE_KEY` (for the ESP32).
5. Deploy.

### 2. ESP32

1. In the Arduino IDE, install the **Adafruit NeoPixel** library.
2. Open `esp32/bedroom_lights/bedroom_lights.ino` and fill in your Wi-Fi name and password, and your device key. `NUM_LEDS` is set to 200, which covers any strip up to 200 LEDs.
3. Upload. The Serial Monitor (9600 baud) prints each new level and color.

## Tuning

- `NUM_LEDS`: must be at least your strip's real LED count. If it is too low, only the first LEDs light (this was the fix for that bug). A higher number is harmless.
- `MAX_SCALE`: lower it (for example to `0.5`) if the supply is too small and the ESP resets at full brightness.
- `GAMMA`: raise it if low levels look too bright.
- Colors swapped (red shows as green)? Change `NEO_GRB` to `NEO_RGB`.
- The 10 preset colors are the `SW` list in the page's script inside `worker/worker.js`.

## Tools

Arduino IDE, Cloudflare Workers, Cloudflare D1 · C++, JavaScript, HTML/CSS
